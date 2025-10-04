const express = require('express');
const router = express.Router();
const { createGuestOrder, getGuestOrder } = require('../controllers/guestOrderController');

// Public routes for guest orders
router.post('/orders', createGuestOrder);
router.get('/orders/:orderNumber', getGuestOrder);

module.exports = router;
