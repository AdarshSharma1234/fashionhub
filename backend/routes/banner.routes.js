const express = require('express');
const router = express.Router();
const bannerController = require('../controllers/banner.controller');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', bannerController.getBanners);
router.get('/:id', bannerController.getBannerById);

router.use(authenticate, authorize('admin', 'super_admin'));
router.post('/', (req, res, next) => { req.uploadFolder = 'banners'; next(); }, upload.single('image'), bannerController.createBanner);
router.put('/:id', (req, res, next) => { req.uploadFolder = 'banners'; next(); }, upload.single('image'), bannerController.updateBanner);
router.delete('/:id', bannerController.deleteBanner);
router.put('/:id/status', bannerController.updateBannerStatus);

module.exports = router;
