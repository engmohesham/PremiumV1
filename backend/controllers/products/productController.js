const { Product } = require('../../models');
const { Op } = require('sequelize');
const ErrorResponse = require('../../utils/errorResponse');
const asyncHandler = require('../../middleware/asyncHandler');

// @desc    Get all products
// @route   GET /api/products
// @access  Public
exports.getProducts = asyncHandler(async (req, res, next) => {
  res.status(200).json(res.advancedResults);
});

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
exports.getProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findByPk(req.params.id);

  if (!product) {
    return next(
      new ErrorResponse(`Product not found with id of ${req.params.id}`, 404)
    );
  }

  res.status(200).json({
    success: true,
    data: product
  });
});

// @desc    Create new product
// @route   POST /api/products
// @access  Private/Admin
exports.createProduct = asyncHandler(async (req, res, next) => {
  // Log the received data for debugging
  console.log('Received Body:', req.body);
  console.log('Received Files:', req.files);

  // For now, we only save the text fields. Image handling will be added later.
  const product = await Product.create(req.body);

  res.status(201).json({
    success: true,
    data: product
  });
});

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private/Admin
exports.updateProduct = asyncHandler(async (req, res, next) => {
  let product = await Product.findByPk(req.params.id);

  if (!product) {
    return next(
      new ErrorResponse(`Product not found with id of ${req.params.id}`, 404)
    );
  }

  product = await product.update(req.body);

  res.status(200).json({
    success: true,
    data: product
  });
});

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private/Admin
exports.deleteProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findByPk(req.params.id);

  if (!product) {
    return next(
      new ErrorResponse(`Product not found with id of ${req.params.id}`, 404)
    );
  }

  await product.destroy();

  res.status(200).json({
    success: true,
    data: {}
  });
});

// @desc    Get products by category
// @route   GET /api/products/category/:categoryId
// @access  Public
exports.getProductsByCategory = asyncHandler(async (req, res, next) => {
  const products = await Product.findAll({
    where: { categoryId: req.params.categoryId }
  });

  res.status(200).json({
    success: true,
    count: products.length,
    data: products
  });
});

// @desc    Get featured products
// @route   GET /api/products/featured
// @access  Public
exports.getFeaturedProducts = asyncHandler(async (req, res, next) => {
  const products = await Product.scope('featured').findAll();

  res.status(200).json({
    success: true,
    count: products.length,
    data: products
  });
});

// @desc    Get products on sale
// @route   GET /api/products/on-sale
// @access  Public
exports.getProductsOnSale = asyncHandler(async (req, res, next) => {
  const products = await Product.scope('onSale').findAll();

  res.status(200).json({
    success: true,
    count: products.length,
    data: products
  });
});

// @desc    Search products
// @route   GET /api/products/search
// @access  Public
exports.searchProducts = asyncHandler(async (req, res, next) => {
  const { q } = req.query;
  
  if (!q) {
    return next(new ErrorResponse('Please provide a search term', 400));
  }

  const products = await Product.findAll({
    where: {
      [Op.or]: [
        { name: { [Op.like]: `%${q}%` } },
        { description: { [Op.like]: `%${q}%` } }
      ]
    }
  });

  res.status(200).json({
    success: true,
    count: products.length,
    data: products
  });
});

// @desc    Get related products
// @route   GET /api/products/:id/related
// @access  Public
exports.getRelatedProducts = asyncHandler(async (req, res, next) => {
  const product = await Product.findByPk(req.params.id);
  
  if (!product) {
    return next(
      new ErrorResponse(`Product not found with id of ${req.params.id}`, 404)
    );
  }

  const relatedProducts = await Product.findAll({
    where: {
      categoryId: product.categoryId,
      id: { [Op.ne]: product.id }
    },
    limit: 4
  });

  res.status(200).json({
    success: true,
    count: relatedProducts.length,
    data: relatedProducts
  });
});

// @desc    Get product reviews
// @route   GET /api/products/:id/reviews
// @access  Public
exports.getProductReviews = asyncHandler(async (req, res, next) => {
  // TODO: Implement when Review model is available
  res.status(200).json({
    success: true,
    count: 0,
    data: []
  });
});

// @desc    Get product statistics
// @route   GET /api/products/:id/statistics
// @access  Private/Admin
exports.getProductStatistics = asyncHandler(async (req, res, next) => {
  // TODO: Implement product statistics
  res.status(200).json({
    success: true,
    data: {}
  });
});

// @desc    Update product inventory
// @route   PUT /api/products/:id/inventory
// @access  Private/Admin
exports.updateProductInventory = asyncHandler(async (req, res, next) => {
  const { quantity } = req.body;
  
  if (!quantity && quantity !== 0) {
    return next(new ErrorResponse('Please provide quantity', 400));
  }

  const product = await Product.findByPk(req.params.id);
  
  if (!product) {
    return next(
      new ErrorResponse(`Product not found with id of ${req.params.id}`, 404)
    );
  }

  product.quantity = quantity;
  await product.save();

  res.status(200).json({
    success: true,
    data: product
  });
});

// @desc    Upload product images
// @route   POST /api/products/:id/images
// @access  Private/Admin
exports.uploadProductImages = asyncHandler(async (req, res, next) => {
  // TODO: Implement image upload functionality
  res.status(200).json({
    success: true,
    data: []
  });
});
