const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const { authenticate } = require('../middleware/auth');

router.post('/webhook', paymentController.webhook);
router.use(authenticate);
router.post('/create-order', paymentController.createPaymentOrder);
router.post('/verify', paymentController.verifyPayment);
router.post('/refund', paymentController.refundPayment);
router.get('/history', paymentController.getPaymentHistory);
router.get('/status/:id', paymentController.getPaymentStatus);
router.post('/cod', paymentController.codPayment);
router.post('/razorpay', paymentController.razorpayPayment);
router.post('/stripe', paymentController.stripePayment);
router.get('/:id', paymentController.getPayment);

module.exports = router;
