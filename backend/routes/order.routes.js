const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.post('/', orderController.createOrder);
router.get('/', orderController.getOrders);
router.get('/history', orderController.getOrderHistory);
router.get('/tracking/:id', orderController.getOrderTracking);
router.get('/invoice/:id', orderController.getInvoice);
router.get('/status/:status', authorize('admin', 'super_admin'), orderController.getOrdersByStatus);
router.get('/customer/:id', authorize('admin', 'super_admin'), orderController.getCustomerOrders);
router.get('/:id', orderController.getOrderById);
router.put('/:id/cancel', orderController.cancelOrder);
router.put('/:id/return', orderController.returnOrder);
router.post('/reorder/:id', orderController.reorder);

router.put('/:id/confirm', authorize('admin', 'super_admin'), orderController.confirmOrder);
router.put('/:id/process', authorize('admin', 'super_admin'), orderController.processOrder);
router.put('/:id/ship', authorize('admin', 'super_admin'), orderController.shipOrder);
router.put('/:id/deliver', authorize('admin', 'super_admin'), orderController.deliverOrder);
router.put('/:id/refund', authorize('admin', 'super_admin'), orderController.refundOrder);

module.exports = router;
