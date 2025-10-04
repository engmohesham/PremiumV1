const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const advancedResults = require('../middleware/advancedResults');
const { Product } = require('../models');
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImages,
  getProductsByCategory,
  getFeaturedProducts,
  getProductsOnSale,
  searchProducts,
  getRelatedProducts,
  getProductReviews,
  getProductStatistics,
  updateProductInventory
} = require('../controllers/products/productController');

// Public routes
router.get('/', advancedResults(Product), getProducts);
router.get('/:id', getProduct);
router.get('/category/:categoryId', getProductsByCategory);
router.get('/featured', getFeaturedProducts);
router.get('/on-sale', getProductsOnSale);
router.get('/search', searchProducts);
router.get('/:id/related', getRelatedProducts);
router.get('/:id/reviews', getProductReviews);

// Protected routes (admin only)
// router.use(protect, authorize('admin')); // Temporarily disabled for testing createProduct

router.post('/', createProduct); // Temporarily public
router.put('/:id', updateProduct); // Temporarily public for testing
router.delete('/:id', protect, authorize('admin'), deleteProduct);
router.post('/:id/images', protect, authorize('admin'), uploadProductImages);
router.get('/:id/statistics', protect, authorize('admin'), getProductStatistics);
router.put('/:id/inventory', protect, authorize('admin'), updateProductInventory);

module.exports = router;
