const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const advancedResults = require('../middleware/advancedResults');
const Order = require('../models/Order');
const {
  getOrders,
  getOrder,
  createOrder,
  updateOrder,
  deleteOrder,
  getMyOrders
} = require('../controllers/orders/orderController');

// Include other resource routers
// const orderItemRouter = require('./orderItems');

// Re-route into other resource routers
// router.use('/:orderId/items', orderItemRouter);

// Public routes (if any)
// router.get('/public', getPublicOrders);

// Protected routes
router.use(protect);

router.get('/myorders', getMyOrders);
router.post('/', createOrder);

// Admin routes
router.use(authorize('admin'));

router
  .route('/')
  .get(advancedResults(Order, 'user'), getOrders);

router
  .route('/:id')
  .get(getOrder)
  .put(updateOrder)
  .delete(deleteOrder);

module.exports = router;
