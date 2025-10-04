const Product = require('../models/Product');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');

// @desc    Get all products
// @route   GET /api/v1/products
// @access  Public
exports.getProducts = asyncHandler(async (req, res, next) => {
  // Copy req.query
  const reqQuery = { ...req.query };

  // Fields to exclude
  const removeFields = ['select', 'sort', 'page', 'limit'];

  // Loop over removeFields and delete them from reqQuery
  removeFields.forEach(param => delete reqQuery[param]);

  // Create query object
  let queryOptions = {
    where: {},
    attributes: { exclude: ['createdAt', 'updatedAt'] }
  };

  // Filtering
  if (reqQuery) {
    const queryStr = JSON.stringify(reqQuery).replace(
      /\b(gt|gte|lt|lte|in)\b/g,
      match => `$${match}`
    );
    
    // Handle search query
    if (reqQuery.q) {
      queryOptions.where[Op.or] = [
        { name: { [Op.like]: `%${reqQuery.q}%` } },
        { description: { [Op.like]: `%${reqQuery.q}%` } }
      ];
      delete reqQuery.q;
    }

    // Handle category filter
    if (reqQuery.category) {
      queryOptions.include = [{
        model: Category,
        as: 'categories',
        where: { id: reqQuery.category },
        through: { attributes: [] } // Exclude junction table attributes
      }];
      delete reqQuery.category;
    }

    // Handle price range
    if (reqQuery.price_lt || reqQuery.price_gt) {
      queryOptions.where.price = {};
      if (reqQuery.price_lt) {
        queryOptions.where.price[Op.lt] = reqQuery.price_lt;
        delete reqQuery.price_lt;
      }
      if (reqQuery.price_gt) {
        queryOptions.where.price[Op.gt] = reqQuery.price_gt;
        delete reqQuery.price_gt;
      }
    }

    // Handle inStock filter
    if (reqQuery.inStock === 'true') {
      queryOptions.where.inventoryQuantity = { [Op.gt]: 0 };
      delete reqQuery.inStock;
    } else if (reqQuery.inStock === 'false') {
      queryOptions.where.inventoryQuantity = { [Op.eq]: 0 };
      delete reqQuery.inStock;
    }

    // Handle isOnSale filter
    if (reqQuery.onSale === 'true') {
      const now = new Date();
      queryOptions.where.isOnSale = true;
      queryOptions.where[Op.and] = [
        {
          [Op.or]: [
            { saleStartsAt: { [Op.lte]: now } },
            { saleStartsAt: null }
          ]
        },
        {
          [Op.or]: [
            { saleEndsAt: { [Op.gte]: now } },
            { saleEndsAt: null }
          ]
        }
      ];
      delete reqQuery.onSale;
    }
  }

  // Select fields
  if (req.query.select) {
    const fields = req.query.select.split(',').map(field => field.trim());
    queryOptions.attributes = fields;
  }

  // Sort
  if (req.query.sort) {
    const sortBy = req.query.sort.split(',').map(field => {
      const order = field.startsWith('-') ? 'DESC' : 'ASC';
      const fieldName = order === 'DESC' ? field.substring(1) : field;
      return [fieldName, order];
    });
    queryOptions.order = sortBy;
  } else {
    queryOptions.order = [['createdAt', 'DESC']];
  }

  // Pagination
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 25;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const total = await Product.count(queryOptions);

  queryOptions.offset = startIndex;
  queryOptions.limit = limit;

  // Execute query
  const products = await Product.findAll(queryOptions);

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
    count: products.length,
    pagination,
    data: products
  });
});

// @desc    Get single product
// @route   GET /api/v1/products/:id
// @access  Public
exports.getProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findByPk(req.params.id, {
    include: [
      { model: Category, as: 'categories' },
      { model: Review, as: 'reviews' },
      { model: ProductImage, as: 'images' }
    ]
  });

  if (!product) {
    return next(
      new ErrorResponse(`Product not found with id of ${req.params.id}`, 404)
    );
  }

  // Increment view count
  await product.increment('viewCount', { by: 1 });

  res.status(200).json({
    success: true,
    data: product
  });
});

// @desc    Create new product
// @route   POST /api/v1/products
// @access  Private/Admin
exports.createProduct = asyncHandler(async (req, res, next) => {
  // Add user to req.body
  req.body.userId = req.user.id;

  // Handle categories
  if (req.body.categories) {
    if (!Array.isArray(req.body.categories)) {
      return next(new ErrorResponse('Categories must be an array', 400));
    }
    // We'll handle the categories after product creation
    const categories = [...req.body.categories];
    delete req.body.categories;
  }

  const product = await Product.create(req.body);

  // Handle categories if provided
  if (categories && categories.length > 0) {
    await product.setCategories(categories);
  }

  // If there are images to upload, handle them
  if (req.files && req.files.length > 0) {
    await handleProductImages(product.id, req.files);
  }

  res.status(201).json({
    success: true,
    data: product
  });
});

// @desc    Update product
// @route   PUT /api/v1/products/:id
// @access  Private/Admin
exports.updateProduct = asyncHandler(async (req, res, next) => {
  let product = await Product.findByPk(req.params.id);

  if (!product) {
    return next(
      new ErrorResponse(`Product not found with id of ${req.params.id}`, 404)
    );
  }

  // Handle categories if provided
  if (req.body.categories) {
    if (!Array.isArray(req.body.categories)) {
      return next(new ErrorResponse('Categories must be an array', 400));
    }
    await product.setCategories(req.body.categories);
    delete req.body.categories;
  }

  // Handle images if provided
  if (req.files && req.files.length > 0) {
    await handleProductImages(product.id, req.files);
  }

  // Update product
  product = await product.update(req.body);

  res.status(200).json({
    success: true,
    data: product
  });
});

// @desc    Delete product
// @route   DELETE /api/v1/products/:id
// @access  Private/Admin
exports.deleteProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findByPk(req.params.id);

  if (!product) {
    return next(
      new ErrorResponse(`Product not found with id of ${req.params.id}`, 404)
    );
  }

  // Delete associated images from storage
  await deleteProductImages(product.id);

  // Delete the product
  await product.destroy();

  res.status(200).json({
    success: true,
    data: {}
  });
});

// @desc    Upload photo for product
// @route   PUT /api/v1/products/:id/photo
// @access  Private/Admin
exports.productPhotoUpload = asyncHandler(async (req, res, next) => {
  const product = await Product.findByPk(req.params.id);

  if (!product) {
    return next(
      new ErrorResponse(`Product not found with id of ${req.params.id}`, 404)
    );
  }

  if (!req.files) {
    return next(new ErrorResponse(`Please upload a file`, 400));
  }

  const file = req.files.file;

  // Make sure the image is a photo
  if (!file.mimetype.startsWith('image')) {
    return next(new ErrorResponse(`Please upload an image file`, 400));
  }

  // Check filesize
  const maxSize = process.env.MAX_FILE_UPLOAD || 1000000;
  if (file.size > maxSize) {
    return next(
      new ErrorResponse(
        `Please upload an image less than ${maxSize / 1000}KB`,
        400
      )
    );
  }

  // Create custom filename
  file.name = `photo_${product.id}${path.parse(file.name).ext}`;

  // Upload file to storage
  file.mv(
    `${process.env.FILE_UPLOAD_PATH}/products/${file.name}`,
    async err => {
      if (err) {
        console.error(err);
        return next(new ErrorResponse(`Problem with file upload`, 500));
      }

      // Update product with new image
      await product.update({ image: file.name });

      res.status(200).json({
        success: true,
        data: file.name
      });
    }
  );
});

// @desc    Get featured products
// @route   GET /api/v1/products/featured
// @access  Public
exports.getFeaturedProducts = asyncHandler(async (req, res, next) => {
  const products = await Product.findAll({
    where: { isFeatured: true, isPublished: true },
    limit: 8,
    order: [['createdAt', 'DESC']]
  });

  res.status(200).json({
    success: true,
    count: products.length,
    data: products
  });
});

// @desc    Get products on sale
// @route   GET /api/v1/products/on-sale
// @access  Public
exports.getProductsOnSale = asyncHandler(async (req, res, next) => {
  const now = new Date();
  
  const products = await Product.findAll({
    where: {
      isOnSale: true,
      isPublished: true,
      [Op.and]: [
        { [Op.or]: [ { saleStartsAt: { [Op.lte]: now } }, { saleStartsAt: null } ] },
        { [Op.or]: [ { saleEndsAt: { [Op.gte]: now } }, { saleEndsAt: null } ] }
      ]
    },
    limit: 8,
    order: [['saleEndsAt', 'ASC']]
  });

  res.status(200).json({
    success: true,
    count: products.length,
    data: products
  });
});

// @desc    Get related products
// @route   GET /api/v1/products/:id/related
// @access  Public
exports.getRelatedProducts = asyncHandler(async (req, res, next) => {
  const product = await Product.findByPk(req.params.id, {
    include: [{ model: Category, as: 'categories' }]
  });

  if (!product) {
    return next(
      new ErrorResponse(`Product not found with id of ${req.params.id}`, 404)
    );
  }

  // Get category IDs from the product
  const categoryIds = product.categories.map(cat => cat.id);

  // Find related products in the same categories (excluding the current product)
  const relatedProducts = await Product.findAll({
    include: [
      {
        model: Category,
        as: 'categories',
        where: { id: { [Op.in]: categoryIds } },
        through: { attributes: [] },
        required: true
      }
    ],
    where: {
      id: { [Op.ne]: product.id },
      isPublished: true
    },
    limit: 4,
    order: [['createdAt', 'DESC']]
  });

  res.status(200).json({
    success: true,
    count: relatedProducts.length,
    data: relatedProducts
  });
});

// @desc    Update product inventory
// @route   PUT /api/v1/products/:id/inventory
// @access  Private/Admin
exports.updateProductInventory = asyncHandler(async (req, res, next) => {
  const { quantity, operation = 'add' } = req.body;
  
  if (!quantity || isNaN(quantity)) {
    return next(new ErrorResponse('Please provide a valid quantity', 400));
  }

  const product = await Product.findByPk(req.params.id);
  
  if (!product) {
    return next(
      new ErrorResponse(`Product not found with id of ${req.params.id}`, 404)
    );
  }

  // Update inventory based on operation
  let newQuantity;
  if (operation === 'set') {
    newQuantity = parseInt(quantity, 10);
  } else if (operation === 'add') {
    newQuantity = product.inventoryQuantity + parseInt(quantity, 10);
  } else if (operation === 'subtract') {
    newQuantity = product.inventoryQuantity - parseInt(quantity, 10);
    if (newQuantity < 0) newQuantity = 0;
  } else {
    return next(new ErrorResponse('Invalid operation. Use add, subtract, or set', 400));
  }

  // Update product inventory
  await product.update({ inventoryQuantity: newQuantity });

  res.status(200).json({
    success: true,
    data: {
      id: product.id,
      name: product.name,
      previousQuantity: product.inventoryQuantity,
      newQuantity,
      operation
    }
  });
});

// Helper function to handle product images
const handleProductImages = async (productId, files) => {
  // Delete existing images
  await deleteProductImages(productId);

  // Process new images
  const uploadPromises = files.map(async (file, index) => {
    // Create custom filename
    const fileName = `product_${productId}_${Date.now()}_${index}${path.parse(file.name).ext}`;
    const filePath = `${process.env.FILE_UPLOAD_PATH}/products/${fileName}`;

    // Move file to uploads folder
    await file.mv(filePath);

    // Create image record in database
    return ProductImage.create({
      productId,
      imageUrl: fileName,
      altText: `Product image ${index + 1}`,
      position: index,
      isMain: index === 0 // First image is main by default
    });
  });

  return Promise.all(uploadPromises);
};

// Helper function to delete product images
const deleteProductImages = async (productId) => {
  try {
    // Get all images for the product
    const images = await ProductImage.findAll({ where: { productId } });
    
    // Delete files from storage
    const deletePromises = images.map(image => {
      const filePath = `${process.env.FILE_UPLOAD_PATH}/products/${image.imageUrl}`;
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      return image.destroy();
    });

    await Promise.all(deletePromises);
  } catch (error) {
    console.error('Error deleting product images:', error);
    throw error;
  }
};

// @desc    Get product reviews
// @route   GET /api/v1/products/:id/reviews
// @access  Public
exports.getProductReviews = asyncHandler(async (req, res, next) => {
  const product = await Product.findByPk(req.params.id);
  
  if (!product) {
    return next(
      new ErrorResponse(`Product not found with id of ${req.params.id}`, 404)
    );
  }

  const reviews = await Review.findAll({
    where: { productId: product.id },
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'avatar']
      }
    ],
    order: [['createdAt', 'DESC']]
  });

  // Calculate average rating
  const totalRatings = reviews.reduce((sum, review) => sum + review.rating, 0);
  const averageRating = reviews.length > 0 ? (totalRatings / reviews.length).toFixed(1) : 0;

  res.status(200).json({
    success: true,
    count: reviews.length,
    averageRating: parseFloat(averageRating),
    data: reviews
  });
});

// @desc    Get product statistics
// @route   GET /api/v1/products/statistics
// @access  Private/Admin
exports.getProductStatistics = asyncHandler(async (req, res, next) => {
  // Get total number of products
  const totalProducts = await Product.count();
  
  // Get number of products in stock
  const inStockProducts = await Product.count({
    where: { inventoryQuantity: { [Op.gt]: 0 } }
  });
  
  // Get number of out of stock products
  const outOfStockProducts = await Product.count({
    where: { inventoryQuantity: { [Op.eq]: 0 } }
  });
  
  // Get number of products on sale
  const now = new Date();
  const onSaleProducts = await Product.count({
    where: {
      isOnSale: true,
      [Op.and]: [
        { [Op.or]: [ { saleStartsAt: { [Op.lte]: now } }, { saleStartsAt: null } ] },
        { [Op.or]: [ { saleEndsAt: { [Op.gte]: now } }, { saleEndsAt: null } ] }
      ]
    }
  });
  
  // Get most viewed products
  const mostViewedProducts = await Product.findAll({
    order: [['viewCount', 'DESC']],
    limit: 5,
    attributes: ['id', 'name', 'viewCount', 'inventoryQuantity']
  });
  
  // Get top selling products (you'll need to implement this based on your orders)
  const topSellingProducts = await Product.findAll({
    order: [['soldCount', 'DESC']],
    limit: 5,
    attributes: ['id', 'name', 'soldCount', 'inventoryQuantity']
  });
  
  res.status(200).json({
    success: true,
    data: {
      totalProducts,
      inStockProducts,
      outOfStockProducts,
      onSaleProducts,
      mostViewedProducts,
      topSellingProducts
    }
  });
});
