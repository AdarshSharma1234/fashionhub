const express = require('express');
const router = express.Router();
const couponController = require('../controllers/coupon.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/active', couponController.getActiveCoupons);
router.post('/validate', couponController.validateCoupon);
router.post('/apply', couponController.applyCoupon);

router.use(authenticate, authorize('admin', 'super_admin'));
router.get('/', couponController.getCoupons);
router.get('/:id', couponController.getCouponById);
router.post('/', couponController.createCoupon);
router.put('/:id', couponController.updateCoupon);
router.delete('/:id', couponController.deleteCoupon);
router.put('/:id/activate', couponController.activateCoupon);
router.put('/:id/deactivate', couponController.deactivateCoupon);

module.exports = router;
