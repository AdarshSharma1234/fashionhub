const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { registerValidation, loginValidation } = require('../validators/auth.validator');
const upload = require('../middleware/upload');

router.post('/register', registerValidation, validate, authController.register);
router.post('/login', loginValidation, validate, authController.login);
router.post('/logout', authController.logout);
router.post('/refresh-token', authController.refreshToken);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);
router.post('/verify-otp', authController.verifyOtp);
router.post('/resend-otp', authController.resendOtp);
router.post('/verify-email', authController.verifyEmail);

router.use(authenticate);
router.put('/change-password', authController.changePassword);
router.get('/profile', authController.getProfile);
router.put('/profile', authController.updateProfile);
router.post('/profile-image', (req, res, next) => { req.uploadFolder = 'profiles'; next(); }, upload.single('image'), authController.uploadProfileImage);
router.delete('/profile-image', authController.deleteProfileImage);
router.delete('/delete-account', authController.deleteAccount);

module.exports = router;
