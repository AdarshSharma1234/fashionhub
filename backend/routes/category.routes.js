const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { categoryValidation } = require('../validators/auth.validator');
const upload = require('../middleware/upload');

router.get('/', categoryController.getCategories);
router.get('/search', categoryController.searchCategory);
router.get('/:id', categoryController.getCategoryById);
router.get('/:id/products', categoryController.getCategoryProducts);

router.use(authenticate, authorize('admin', 'super_admin'));
router.post('/', categoryValidation, validate, (req, res, next) => { req.uploadFolder = 'categories'; next(); }, upload.single('image'), categoryController.createCategory);
router.put('/:id', (req, res, next) => { req.uploadFolder = 'categories'; next(); }, upload.single('image'), categoryController.updateCategory);
router.delete('/:id', categoryController.deleteCategory);
router.post('/image', (req, res, next) => { req.uploadFolder = 'categories'; next(); }, upload.single('image'), categoryController.uploadCategoryImage);
router.put('/:id/activate', categoryController.activateCategory);
router.put('/:id/deactivate', categoryController.deactivateCategory);

module.exports = router;
