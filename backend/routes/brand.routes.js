const express = require('express');
const router = express.Router();
const brandController = require('../controllers/brand.controller');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', brandController.getBrands);
router.get('/:id', brandController.getBrandById);

router.use(authenticate, authorize('admin', 'super_admin'));
router.post('/', (req, res, next) => { req.uploadFolder = 'brands'; next(); }, upload.single('logo'), brandController.createBrand);
router.put('/:id', (req, res, next) => { req.uploadFolder = 'brands'; next(); }, upload.single('logo'), brandController.updateBrand);
router.delete('/:id', brandController.deleteBrand);
router.post('/logo', (req, res, next) => { req.uploadFolder = 'brands'; next(); }, upload.single('logo'), brandController.uploadBrandLogo);
router.put('/:id/activate', brandController.activateBrand);
router.put('/:id/deactivate', brandController.deactivateBrand);

module.exports = router;
