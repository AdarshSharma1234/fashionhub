const { body } = require('express-validator');

const registerValidation = [
  body('first_name').trim().notEmpty().withMessage('First name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('mobile').isLength({ min: 10, max: 15 }).withMessage('Valid mobile number is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

const loginValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
];

const productValidation = [
  body('product_name').trim().notEmpty().withMessage('Product name is required'),
  body('price').isFloat({ min: 0 }).withMessage('Valid price is required'),
  body('category_id').isInt().withMessage('Category is required')
];

const categoryValidation = [
  body('category_name').trim().notEmpty().withMessage('Category name is required')
];

const addressValidation = [
  body('full_name').trim().notEmpty(),
  body('mobile').notEmpty(),
  body('address_line1').trim().notEmpty(),
  body('city').trim().notEmpty(),
  body('state').trim().notEmpty(),
  body('pincode').trim().notEmpty()
];

module.exports = {
  registerValidation,
  loginValidation,
  productValidation,
  categoryValidation,
  addressValidation
};
