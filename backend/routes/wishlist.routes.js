const express = require('express');
const router = express.Router();
const wishlistController = require('../controllers/wishlist.controller');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.post('/add', wishlistController.addToWishlist);
router.get('/', wishlistController.getWishlist);
router.delete('/remove/:id', wishlistController.removeFromWishlist);
router.delete('/clear', wishlistController.clearWishlist);
router.post('/move-to-cart', wishlistController.moveToCart);
router.get('/count', wishlistController.getWishlistCount);

module.exports = router;
