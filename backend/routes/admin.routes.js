const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('admin', 'super_admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.getUsers);
router.get('/orders', adminController.getAdminOrders);
router.get('/products', adminController.getAdminProducts);
router.get('/revenue', adminController.getRevenue);
router.get('/sales-report', adminController.getSalesReport);
router.get('/customer-report', adminController.getCustomerReport);
router.get('/product-report', adminController.getProductReport);
router.get('/top-products', adminController.getTopProducts);
router.get('/top-customers', adminController.getTopCustomers);
router.get('/monthly-sales', adminController.getMonthlySales);
router.get('/inventory-report', adminController.getInventoryReport);

module.exports = router;
