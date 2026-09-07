const express = require('express');
const router = express.Router();
const addressController = require('../controllers/address.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { addressValidation } = require('../validators/auth.validator');

router.use(authenticate);
router.get('/', addressController.getAddresses);
router.get('/default', addressController.getDefaultAddress);
router.get('/pincode/:code', addressController.checkPincode);
router.get('/:id', addressController.getAddressById);
router.post('/', addressValidation, validate, addressController.createAddress);
router.put('/:id', addressController.updateAddress);
router.delete('/:id', addressController.deleteAddress);
router.put('/default/:id', addressController.setDefaultAddress);

module.exports = router;
