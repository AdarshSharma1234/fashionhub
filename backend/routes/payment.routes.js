const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.post('/create-order', paymentController.createPaymentOrder);
router.post('/verify', paymentController.verifyPayment);
router.post('/cancel', paymentController.cancelUnpaid);
router.post('/refund', authorize('admin', 'super_admin'), paymentController.refundPayment);
router.get('/history', paymentController.getPaymentHistory);
router.get('/status/:id', paymentController.getPaymentStatus);
router.get('/:id', paymentController.getPayment);

module.exports = router;
