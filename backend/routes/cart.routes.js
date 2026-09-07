const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cart.controller');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.post('/add', cartController.addToCart);
router.get('/', cartController.getCart);
router.put('/update', cartController.updateCart);
router.delete('/remove/:id', cartController.removeFromCart);
router.delete('/clear', cartController.clearCart);
router.get('/count', cartController.getCartCount);
router.get('/summary', cartController.getCartSummary);
router.post('/apply-coupon', cartController.applyCoupon);
router.delete('/remove-coupon', cartController.removeCoupon);
router.get('/shipping-cost', cartController.getShippingCost);

module.exports = router;
