const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/review.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', reviewController.getReviews);
router.get('/:id', reviewController.getReviewById);

router.use(authenticate);
router.post('/', reviewController.createReview);
router.put('/:id', reviewController.updateReview);
router.delete('/:id', reviewController.deleteReview);
router.post('/report', reviewController.reportReview);
router.put('/approve/:id', authorize('admin', 'super_admin'), reviewController.approveReview);

module.exports = router;
