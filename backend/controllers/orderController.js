const { Order, OrderItem, Product, User, Address, sequelize } = require('../models');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const { Op } = require('sequelize');

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
exports.createOrder = asyncHandler(async (req, res, next) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { 
      orderItems, 
      shippingAddress, 
      billingAddress,
      paymentMethod, 
      paymentResult,
      itemsPrice, 
      taxPrice, 
      shippingPrice, 
      totalPrice,
      notes,
      couponCode,
      discountAmount = 0
    } = req.body;

    // Validate order items
    if (!orderItems || orderItems.length === 0) {
      return next(new ErrorResponse('No order items', 400));
    }

    // Check product availability and calculate prices
    let calculatedItemsPrice = 0;
    const items = [];

    for (const item of orderItems) {
      const product = await Product.findByPk(item.product, {
        attributes: ['id', 'price', 'inventoryQuantity', 'name'],
        transaction
      });

      if (!product) {
        await transaction.rollback();
        return next(new ErrorResponse(`Product not found with ID: ${item.product}`, 404));
      }

      if (product.inventoryQuantity < item.quantity) {
        await transaction.rollback();
        return next(new ErrorResponse(`Not enough stock for product: ${product.name}`, 400));
      }

      const itemTotal = product.price * item.quantity;
      calculatedItemsPrice += itemTotal;

      items.push({
        name: product.name,
        quantity: item.quantity,
        price: product.price,
        productId: product.id,
        total: itemTotal
      });

      // Update product inventory
      await product.decrement('inventoryQuantity', { 
        by: item.quantity,
        transaction 
      });
    }

    // Verify calculated prices match provided prices (with tolerance for floating point)
    if (Math.abs(calculatedItemsPrice - itemsPrice) > 0.01) {
      await transaction.rollback();
      return next(new ErrorResponse('Cart items have been updated. Please review your order.', 400));
    }

    // Create shipping address record
    const createdShippingAddress = await Address.create(
      { ...shippingAddress, userId: req.user.id, isDefault: false },
      { transaction }
    );

    // Create billing address record (or use shipping address if not provided)
    const billingAddressData = billingAddress || shippingAddress;
    const createdBillingAddress = await Address.create(
      { ...billingAddressData, userId: req.user.id, isBilling: true, isDefault: false },
      { transaction }
    );

    // Create order
    const order = await Order.create({
      userId: req.user.id,
      orderNumber: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      status: 'pending',
      itemsPrice: parseFloat(itemsPrice).toFixed(2),
      taxPrice: parseFloat(taxPrice).toFixed(2),
      shippingPrice: parseFloat(shippingPrice).toFixed(2),
      discountAmount: parseFloat(discountAmount).toFixed(2),
      totalPrice: parseFloat(totalPrice).toFixed(2),
      paymentMethod,
      paymentResult: paymentResult || null,
      couponCode: couponCode || null,
      notes: notes || null,
      shippingAddressId: createdShippingAddress.id,
      billingAddressId: createdBillingAddress.id,
      paidAt: paymentMethod === 'cod' ? new Date() : null,
      paymentStatus: paymentMethod === 'cod' ? 'paid' : 'pending'
    }, { transaction });

    // Create order items
    const orderItemsData = items.map(item => ({
      ...item,
      orderId: order.id,
      productId: item.productId,
      price: parseFloat(item.price).toFixed(2),
      total: parseFloat(item.total).toFixed(2)
    }));

    await OrderItem.bulkCreate(orderItemsData, { transaction });

    // Commit transaction
    await transaction.commit();

    // Fetch the complete order with relations
    const createdOrder = await Order.findByPk(order.id, {
      include: [
        {
          model: OrderItem,
          as: 'orderItems',
          include: [
            {
              model: Product,
              as: 'product',
              attributes: ['id', 'name', 'price', 'image', 'slug']
            }
          ]
        },
        {
          model: Address,
          as: 'shippingAddress'
        },
        {
          model: Address,
          as: 'billingAddress'
        }
      ]
    });

    // TODO: Send order confirmation email
    // await sendOrderConfirmationEmail(req.user, createdOrder);

    res.status(201).json({
      success: true,
      data: createdOrder
    });

  } catch (error) {
    await transaction.rollback();
    next(error);
  }
});

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
exports.getOrderById = asyncHandler(async (req, res, next) => {
  const order = await Order.findByPk(req.params.id, {
    include: [
      {
        model: OrderItem,
        as: 'orderItems',
        include: [
          {
            model: Product,
            as: 'product',
            attributes: ['id', 'name', 'price', 'image', 'slug']
          }
        ]
      },
      {
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'email']
      },
      {
        model: Address,
        as: 'shippingAddress'
      },
      {
        model: Address,
        as: 'billingAddress'
      }
    ]
  });

  if (!order) {
    return next(
      new ErrorResponse(`Order not found with id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is order owner or admin
  if (order.userId.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(
      new ErrorResponse(`Not authorized to access this order`, 401)
    );
  }

  res.status(200).json({
    success: true,
    data: order
  });
});

// @desc    Update order to paid
// @route   PUT /api/orders/:id/pay
// @access  Private
exports.updateOrderToPaid = asyncHandler(async (req, res, next) => {
  const order = await Order.findByPk(req.params.id);

  if (!order) {
    return next(
      new ErrorResponse(`Order not found with id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is order owner or admin
  if (order.userId.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(
      new ErrorResponse(`Not authorized to update this order`, 401)
    );
  }

  // Update order
  order.paymentResult = {
    id: req.body.id,
    status: req.body.status,
    update_time: req.body.update_time || new Date(),
    email_address: req.body.email_address || req.user.email
  };

  order.paymentStatus = 'paid';
  order.paidAt = new Date();
  
  // If order was on hold, change status to processing
  if (order.status === 'on-hold') {
    order.status = 'processing';
  }

  const updatedOrder = await order.save();

  // TODO: Send payment confirmation email
  // await sendPaymentConfirmationEmail(req.user, updatedOrder);

  res.status(200).json({
    success: true,
    data: updatedOrder
  });
});

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
exports.updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { status, notes } = req.body;
  
  const validStatuses = [
    'pending', 'processing', 'on-hold', 'completed', 'cancelled', 'refunded', 'failed'
  ];
  
  if (!validStatuses.includes(status)) {
    return next(
      new ErrorResponse(`Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400)
    );
  }

  const order = await Order.findByPk(req.params.id, {
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'email']
      }
    ]
  });

  if (!order) {
    return next(
      new ErrorResponse(`Order not found with id of ${req.params.id}`, 404)
    );
  }

  // Update order status and add notes if provided
  order.status = status;
  order.notes = notes || order.notes;
  
  // Set completedAt date if status is 'completed'
  if (status === 'completed' && !order.completedAt) {
    order.completedAt = new Date();
  }
  
  // Set cancelledAt date if status is 'cancelled'
  if (status === 'cancelled' && !order.cancelledAt) {
    order.cancelledAt = new Date();
    
    // Restore product quantities if order is cancelled
    if (order.status !== 'cancelled') {
      const orderItems = await OrderItem.findAll({
        where: { orderId: order.id },
        include: [
          {
            model: Product,
            as: 'product'
          }
        ]
      });
      
      for (const item of orderItems) {
        await item.product.increment('inventoryQuantity', { by: item.quantity });
      }
    }
  }

  const updatedOrder = await order.save();

  // TODO: Send status update email
  // await sendOrderStatusUpdateEmail(order.user, updatedOrder);

  res.status(200).json({
    success: true,
    data: updatedOrder
  });
});

// @desc    Get logged in user orders
// @route   GET /api/orders/my-orders
// @access  Private
exports.getMyOrders = asyncHandler(async (req, res, next) => {
  // Pagination
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const total = await Order.count({ where: { userId: req.user.id } });

  const orders = await Order.findAll({
    where: { userId: req.user.id },
    order: [['createdAt', 'DESC']],
    offset: startIndex,
    limit: limit,
    include: [
      {
        model: OrderItem,
        as: 'orderItems',
        attributes: ['id', 'name', 'quantity', 'price', 'total', 'image']
      }
    ]
  });

  // Pagination result
  const pagination = {};

  if (endIndex < total) {
    pagination.next = {
      page: page + 1,
      limit
    };
  }

  if (startIndex > 0) {
    pagination.prev = {
      page: page - 1,
      limit
    };
  }

  res.status(200).json({
    success: true,
    count: orders.length,
    pagination,
    data: orders
  });
});

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private/Admin
exports.getOrders = asyncHandler(async (req, res, next) => {
  // Build where clause based on query params
  const { status, paymentStatus, dateFrom, dateTo, search } = req.query;
  const where = {};
  
  if (status) {
    where.status = status;
  }
  
  if (paymentStatus) {
    where.paymentStatus = paymentStatus;
  }
  
  // Date range filter
  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) where.createdAt[Op.gte] = new Date(dateFrom);
    if (dateTo) {
      const endOfDay = new Date(dateTo);
      endOfDay.setHours(23, 59, 59, 999);
      where.createdAt[Op.lte] = endOfDay;
    }
  }
  
  // Search by order number, customer name, or email
  let include = [
    {
      model: User,
      as: 'user',
      attributes: ['id', 'name', 'email'],
      required: false
    }
  ];
  
  if (search) {
    include = [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'email'],
        where: {
          [Op.or]: [
            { name: { [Op.like]: `%${search}%` } },
            { email: { [Op.like]: `%${search}%` } }
          ]
        },
        required: true
      }
    ];
    
    // Also search by order number
    where[Op.or] = [
      { orderNumber: { [Op.like]: `%${search}%` } }
    ];
  }
  
  // Pagination
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const startIndex = (page - 1) * limit;
  const total = await Order.count({ where, include });
  
  // Sorting
  const sortBy = req.query.sortBy || 'createdAt';
  const orderBy = req.query.orderBy || 'DESC';
  
  const orders = await Order.findAll({
    where,
    include,
    order: [[sortBy, orderBy.toUpperCase()]],
    offset: startIndex,
    limit: limit
  });
  
  // Calculate total sales for the filtered results
  const salesReport = await Order.findAll({
    where,
    attributes: [
      [sequelize.fn('SUM', sequelize.col('totalPrice')), 'totalSales'],
      [sequelize.fn('COUNT', sequelize.col('id')), 'totalOrders']
    ],
    raw: true
  });
  
  const { totalSales, totalOrders } = salesReport[0] || { totalSales: 0, totalOrders: 0 };
  
  // Pagination result
  const pagination = {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit)
  };
  
  if (endIndex < total) {
    pagination.next = {
      page: page + 1,
      limit
    };
  }
  
  if (startIndex > 0) {
    pagination.prev = {
      page: page - 1,
      limit
    };
  }
  
  res.status(200).json({
    success: true,
    count: orders.length,
    pagination,
    summary: {
      totalSales: parseFloat(totalSales || 0).toFixed(2),
      totalOrders: parseInt(totalOrders || 0, 10)
    },
    data: orders
  });
});

// @desc    Get order statistics
// @route   GET /api/orders/statistics
// @access  Private/Admin
exports.getOrderStatistics = asyncHandler(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  
  // Set default date range to last 30 days if not provided
  const defaultEndDate = new Date();
  const defaultStartDate = new Date();
  defaultStartDate.setDate(defaultStartDate.getDate() - 30);
  
  const start = startDate ? new Date(startDate) : defaultStartDate;
  const end = endDate ? new Date(endDate) : defaultEndDate;
  
  // Set end date to end of day
  end.setHours(23, 59, 59, 999);
  
  // Total orders count
  const totalOrders = await Order.count();
  
  // Total sales
  const totalSalesResult = await Order.sum('totalPrice', {
    where: {
      status: {
        [Op.notIn]: ['cancelled', 'refunded', 'failed']
      }
    }
  });
  
  const totalSales = parseFloat(totalSalesResult || 0).toFixed(2);
  
  // Orders by status
  const ordersByStatus = await Order.findAll({
    attributes: [
      'status',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count']
    ],
    group: ['status'],
    raw: true
  });
  
  // Monthly sales data for chart
  const monthlySales = await Order.findAll({
    attributes: [
      [sequelize.fn('DATE_TRUNC', 'month', sequelize.col('createdAt')), 'month'],
      [sequelize.fn('SUM', sequelize.col('totalPrice')), 'totalSales'],
      [sequelize.fn('COUNT', sequelize.col('id')), 'orderCount']
    ],
    where: {
      createdAt: {
        [Op.between]: [start, end]
      },
      status: {
        [Op.notIn]: ['cancelled', 'refunded', 'failed']
      }
    },
    group: [sequelize.fn('DATE_TRUNC', 'month', sequelize.col('createdAt'))],
    order: [[sequelize.fn('DATE_TRUNC', 'month', sequelize.col('createdAt')), 'ASC']],
    raw: true
  });
  
  // Recent orders
  const recentOrders = await Order.findAll({
    limit: 5,
    order: [['createdAt', 'DESC']],
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'email']
      }
    ]
  });
  
  // Top selling products
  const topSellingProducts = await OrderItem.findAll({
    attributes: [
      'productId',
      [sequelize.fn('SUM', sequelize.col('quantity')), 'totalQuantity'],
      [sequelize.fn('SUM', sequelize.col('price')), 'totalRevenue'],
      [sequelize.col('product.name'), 'productName']
    ],
    include: [
      {
        model: Product,
        as: 'product',
        attributes: []
      },
      {
        model: Order,
        as: 'order',
        where: {
          status: {
            [Op.notIn]: ['cancelled', 'refunded', 'failed']
          },
          createdAt: {
            [Op.between]: [start, end]
          }
        },
        required: true
      }
    ],
    group: ['productId', 'product.name'],
    order: [[sequelize.literal('totalQuantity'), 'DESC']],
    limit: 5,
    raw: true
  });
  
  res.status(200).json({
    success: true,
    data: {
      totalOrders,
      totalSales,
      ordersByStatus,
      monthlySales,
      recentOrders,
      topSellingProducts,
      dateRange: {
        start: start.toISOString(),
        end: end.toISOString()
      }
    }
  });
});

// @desc    Get sales report
// @route   GET /api/orders/sales-report
// @access  Private/Admin
exports.getSalesReport = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, groupBy = 'day' } = req.query;
  
  // Set default date range to last 30 days if not provided
  const defaultEndDate = new Date();
  const defaultStartDate = new Date();
  defaultStartDate.setDate(defaultStartDate.getDate() - 30);
  
  const start = startDate ? new Date(startDate) : defaultStartDate;
  const end = endDate ? new Date(endDate) : defaultEndDate;
  
  // Set end date to end of day
  end.setHours(23, 59, 59, 999);
  
  // Validate groupBy parameter
  const validGroupBy = ['day', 'week', 'month', 'year'];
  if (!validGroupBy.includes(groupBy)) {
    return next(
      new ErrorResponse(`Invalid groupBy parameter. Must be one of: ${validGroupBy.join(', ')}`, 400)
    );
  }
  
  // Group by the specified time period
  let groupByClause;
  switch (groupBy) {
    case 'day':
      groupByClause = [sequelize.fn('DATE', sequelize.col('createdAt'))];
      break;
    case 'week':
      groupByClause = [sequelize.fn('WEEK', sequelize.col('createdAt'))];
      break;
    case 'month':
      groupByClause = [sequelize.fn('MONTH', sequelize.col('createdAt'))];
      break;
    case 'year':
      groupByClause = [sequelize.fn('YEAR', sequelize.col('createdAt'))];
      break;
  }
  
  // Get sales data grouped by the specified time period
  const salesData = await Order.findAll({
    attributes: [
      ...groupByClause,
      [sequelize.fn('COUNT', sequelize.col('id')), 'orderCount'],
      [sequelize.fn('SUM', sequelize.col('totalPrice')), 'totalSales'],
      [sequelize.fn('AVG', sequelize.col('totalPrice')), 'averageOrderValue'],
      [sequelize.fn('SUM', sequelize.col('shippingPrice')), 'totalShipping'],
      [sequelize.fn('SUM', sequelize.col('taxPrice')), 'totalTax'],
      [sequelize.fn('COUNT', sequelize.fn('DISTINCT', sequelize.col('userId'))), 'uniqueCustomers']
    ],
    where: {
      status: {
        [Op.notIn]: ['cancelled', 'refunded', 'failed']
      },
      createdAt: {
        [Op.between]: [start, end]
      }
    },
    group: groupByClause,
    order: [groupByClause[0]],
    raw: true
  });
  
  // Get order status distribution
  const statusDistribution = await Order.findAll({
    attributes: [
      'status',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count']
    ],
    where: {
      createdAt: {
        [Op.between]: [start, end]
      }
    },
    group: ['status'],
    raw: true
  });
  
  // Get payment method distribution
  const paymentMethodDistribution = await Order.findAll({
    attributes: [
      'paymentMethod',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      [sequelize.fn('SUM', sequelize.col('totalPrice')), 'totalSales']
    ],
    where: {
      createdAt: {
        [Op.between]: [start, end]
      },
      status: {
        [Op.notIn]: ['cancelled', 'refunded', 'failed']
      }
    },
    group: ['paymentMethod'],
    raw: true
  });
  
  // Get top products by quantity sold
  const topProducts = await OrderItem.findAll({
    attributes: [
      'productId',
      [sequelize.col('product.name'), 'productName'],
      [sequelize.fn('SUM', sequelize.col('OrderItem.quantity')), 'quantitySold'],
      [sequelize.fn('SUM', sequelize.literal('OrderItem.quantity * OrderItem.price')), 'revenue']
    ],
    include: [
      {
        model: Product,
        as: 'product',
        attributes: []
      },
      {
        model: Order,
        as: 'order',
        where: {
          status: {
            [Op.notIn]: ['cancelled', 'refunded', 'failed']
          },
          createdAt: {
            [Op.between]: [start, end]
          }
        },
        required: true
      }
    ],
    group: ['productId', 'product.name'],
    order: [[sequelize.literal('quantitySold'), 'DESC']],
    limit: 10,
    raw: true
  });
  
  res.status(200).json({
    success: true,
    data: {
      dateRange: {
        start: start.toISOString(),
        end: end.toISOString()
      },
      groupBy,
      summary: {
        totalOrders: salesData.reduce((sum, item) => sum + parseInt(item.orderCount, 10), 0),
        totalSales: parseFloat(salesData.reduce((sum, item) => sum + parseFloat(item.totalSales || 0), 0).toFixed(2)),
        averageOrderValue: salesData.length > 0 
          ? parseFloat((salesData.reduce((sum, item) => sum + parseFloat(item.totalSales || 0), 0) / salesData.length).toFixed(2))
          : 0,
        totalShipping: parseFloat(salesData.reduce((sum, item) => sum + parseFloat(item.totalShipping || 0), 0).toFixed(2)),
        totalTax: parseFloat(salesData.reduce((sum, item) => sum + parseFloat(item.totalTax || 0), 0).toFixed(2)),
        uniqueCustomers: salesData.length > 0 
          ? parseInt(salesData[0].uniqueCustomers || 0, 10)
          : 0
      },
      salesData,
      statusDistribution,
      paymentMethodDistribution,
      topProducts
    }
  });
});
