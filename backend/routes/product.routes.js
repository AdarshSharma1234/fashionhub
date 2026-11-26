const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { productValidation } = require('../validators/auth.validator');
const upload = require('../middleware/upload');

router.get('/search', productController.searchProducts);
router.get('/filter', productController.filterProducts);
router.get('/recently-viewed', authenticate, productController.getRecentlyViewed);
router.post('/:id/view', optionalAuth, productController.recordView);
router.get('/featured', productController.getFeaturedProducts);
router.get('/latest', productController.getLatestProducts);
router.get('/bestsellers', productController.getBestSellers);
router.get('/trending', productController.getTrendingProducts);
router.get('/discounts', productController.getDiscountProducts);
router.get('/', productController.getProducts);
router.get('/:id/related', productController.getRelatedProducts);
router.get('/:id/images', productController.getProductImages);
router.get('/:id/variants', productController.getVariants);
router.get('/:id/inventory', productController.getInventory);
router.get('/:id/ratings', productController.getProductRatings);
router.get('/:id/analytics', productController.getProductAnalytics);
router.get('/:id/reviews', require('../controllers/review.controller').getProductReviews);
router.get('/:id', productController.getProductById);

router.use(authenticate, authorize('admin', 'super_admin'));


router.post(
  '/',
  (req, res, next) => {
    req.uploadFolder = 'products';
    next();
  },
  upload.single('thumbnail'),
  productValidation,
  validate,
  productController.createProduct
);


router.put('/:id', (req, res, next) => { req.uploadFolder = 'products'; next(); }, upload.single('thumbnail'), productController.updateProduct);
router.delete('/:id', productController.deleteProduct);
router.post('/:id/images', (req, res, next) => { req.uploadFolder = 'products'; next(); }, upload.single('image'), productController.addProductImage);
router.delete('/images/:id', productController.deleteProductImage);
router.post('/:id/variants', productController.addVariant);
router.put('/variants/:id', productController.updateVariant);
router.delete('/variants/:id', productController.deleteVariant);
router.put('/:id/inventory', productController.updateInventory);
router.put('/:id/activate', productController.activateProduct);
router.put('/:id/deactivate', productController.deactivateProduct);

module.exports = router;
