const express = require('express');
const router = express.Router();

// Import route handlers
const authRoutes = require('./auth');
const productRoutes = require('./products');
const orderRoutes = require('./orders');

// Mount routes
router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);

module.exports = router;
