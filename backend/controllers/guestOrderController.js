const db = require('../models');
const { v4: uuidv4 } = require('uuid');

// @desc    إنشاء طلب ضيفي جديد
// @route   POST /api/guest/orders
// @access  Public
exports.createGuestOrder = async (req, res, next) => {
  const transaction = await db.sequelize.transaction();
  
  try {
    const {
      fullName,
      email,
      phone,
      phone2,
      address,
      city,
      area,
      notes,
      items,
      totalAmount
    } = req.body;

    // 1. إنشاء المستخدم الضيف
    const user = await db.User.create({
      name: fullName,
      email: email || `guest-${Date.now()}@premium.com`,
      password: uuidv4(), // كلمة مرور عشوائية
      role: 'user',
      isGuest: true
    }, { transaction });

    // 2. إنشاء عنوان الشحن
    const shippingAddress = await db.Address.create({
      userId: user.id,
      title: 'عنوان الشحن',
      recipientName: fullName,
      phone: phone,
      country: 'مصر',
      city: city,
      area: area,
      street: address,
      isDefault: true
    }, { transaction });

    // 3. إنشاء الطلب
    const order = await db.Order.create({
      userId: user.id,
      customerName: fullName,
      customerEmail: email,
      phone1: phone,
      phone2: phone2,
      shippingAddressId: shippingAddress.id,
      billingAddressId: shippingAddress.id,
      orderNumber: `ORD-${Date.now()}`,
      totalAmount: totalAmount,
      shippingCost: 50, // يمكن تعديلها حسب منطق الشحن الخاص بك
      status: 'pending',
      paymentMethod: 'cash',
      paymentStatus: 'pending',
      notes: notes
    }, { transaction });

    // 4. إضافة عناصر الطلب
    const orderItems = items.map(item => ({
      orderId: order.id,
      productId: item.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity || 1,
      size: item.size,
      color: item.color,
      style: item.style,
      frontImage: item.frontImage,
      backImage: item.backImage,
      isCustom: item.isCustom || false
    }));

    await db.OrderItem.bulkCreate(orderItems, { transaction });

    // 5. خصم الكميات من المخزون
    for (const item of items) {
      if (item.id) { // تأكد أن العنصر ليس مخصصاً
        await db.Product.decrement('stock', {
          by: item.quantity || 1,
          where: { id: item.id },
          transaction
        });
      }
    }

    await transaction.commit();

    res.status(201).json({
      success: true,
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerName: user.name,
        totalAmount: order.totalAmount
      }
    });

  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

// @desc    الحصول على تفاصيل طلب ضيفي
// @route   GET /api/guest/orders/:orderNumber
// @access  Public
exports.getGuestOrder = async (req, res, next) => {
  try {
    const { orderNumber } = req.params;
    
    const order = await db.Order.findOne({
      where: { orderNumber },
      include: [
        {
          model: db.User,
          as: 'user',
          attributes: ['id', 'name', 'email']
        },
        {
          model: db.Address,
          as: 'shippingAddress',
          attributes: ['city', 'area', 'street', 'buildingNumber', 'floor', 'apartment', 'phone']
        },
        {
          model: db.OrderItem,
          as: 'orderItems',
          attributes: ['name', 'price', 'quantity', 'size', 'color', 'frontImage']
        }
      ]
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'لم يتم العثور على الطلب'
      });
    }

    // إخفاء البيانات الحساسة
    const orderData = order.get({ plain: true });
    delete orderData.userId;
    delete orderData.shippingAddressId;
    delete orderData.billingAddressId;

    res.status(200).json({
      success: true,
      data: orderData
    });

  } catch (error) {
    next(error);
  }
};
