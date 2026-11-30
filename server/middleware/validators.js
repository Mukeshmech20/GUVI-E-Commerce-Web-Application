const { body, param, query } = require('express-validator');
const { ORDER_STATUSES, PAYMENT_METHODS } = require('../config/constants');

const objectId = (field, where = param) => where(field).isMongoId().withMessage('Invalid id');
const str = (f, label, min = 1, max = 120) => body(f).isString().withMessage(`${label} is required`).bail().trim().isLength({ min, max }).withMessage(`${label} must be ${min}-${max} characters`);
const optStr = (f, label, max = 120) => body(f).optional({ values: 'falsy' }).isString().trim().isLength({ max }).withMessage(`${label} must be at most ${max} characters`);
const phone = (f = 'phone', required = true) =>
  (required ? body(f).isString().withMessage('Phone number is required').bail() : body(f).optional({ values: 'falsy' }))
    .trim().matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit mobile number');

const strongPassword = (f) =>
  body(f)
    .isString().withMessage('Password is required').bail()
    .isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters')
    .matches(/[A-Za-z]/).withMessage('Password must include a letter')
    .matches(/\d/).withMessage('Password must include a number');

exports.register = [
  str('name', 'Name', 2, 60),
  body('email').isString().bail().trim().isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  strongPassword('password'),
  phone('phone', false),
];
exports.login = [
  body('email').isString().withMessage('Email is required').bail().trim().isEmail().withMessage('Enter a valid email address'),
  body('password').isString().withMessage('Password is required').bail().notEmpty().withMessage('Password is required'),
];
exports.forgot = [body('email').isString().bail().trim().isEmail().withMessage('Enter a valid email address')];
exports.reset = [param('token').isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('This reset link is invalid'), strongPassword('password')];
exports.profile = [
  body('name').optional().isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  phone('phone', false),
];
exports.changePassword = [body('currentPassword').isString().notEmpty().withMessage('Current password is required'), strongPassword('newPassword')];

const addressRules = (required) => {
  const f = (name, label, max) => (required ? str(name, label, 1, max) : body(name).optional().isString().trim().isLength({ min: 1, max }).withMessage(`${label} is invalid`));
  return [
    f('fullName', 'Full name', 80), f('line1', 'Address line 1', 120), f('city', 'City', 60), f('state', 'State', 60),
    required ? phone('phone') : phone('phone', false),
    (required ? body('postalCode').isString().withMessage('PIN code is required').bail() : body('postalCode').optional()).trim().matches(/^\d{6}$/).withMessage('Enter a valid 6-digit PIN code'),
    optStr('line2', 'Address line 2'), optStr('label', 'Label', 30),
    body('isDefault').optional().isBoolean().toBoolean(),
  ];
};
exports.address = addressRules(true);
exports.addressUpdate = [objectId('id'), ...addressRules(false)];
exports.idParam = [objectId('id')];
exports.productIdParam = [objectId('productId')];

exports.productList = [
  query('page').optional().isInt({ min: 1 }).withMessage('Invalid page'),
  query('limit').optional().isInt({ min: 1, max: 60 }).withMessage('Invalid limit'),
  query('minPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Invalid minimum price'),
  query('maxPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Invalid maximum price'),
];
exports.product = (isUpdate = false) => {
  const opt = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    ...(isUpdate ? [objectId('id')] : []),
    opt(body('name').isString().withMessage('Name is required').bail().trim().isLength({ min: 2, max: 140 }).withMessage('Name must be 2-140 characters')),
    opt(body('description').isString().withMessage('Description is required').bail().trim().isLength({ min: 10, max: 4000 }).withMessage('Description must be at least 10 characters')),
    opt(body('price').isFloat({ min: 1, max: 10000000 }).withMessage('Price must be a positive number').toFloat()),
    body('discountPrice').optional({ values: 'null' }).if((v) => v !== '').isFloat({ min: 1 }).withMessage('Discount price must be a positive number').toFloat(),
    opt(body('category').isMongoId().withMessage('Choose a category')),
    opt(body('images').isArray({ min: 1, max: 8 }).withMessage('Add between 1 and 8 images')),
    body('images.*').optional().isString().trim().matches(/^(https?:\/\/|\/)[^\s]+$/).withMessage('Image must be an http(s) URL or a site path'),
    opt(body('stock').isInt({ min: 0, max: 100000 }).withMessage('Stock must be a whole number, 0 or more').toInt()),
    opt(body('sku').isString().withMessage('SKU is required').bail().trim().matches(/^[A-Za-z0-9_-]{3,30}$/).withMessage('SKU must be 3-30 letters, numbers, - or _')),
    optStr('brand', 'Brand', 60),
    body('tags').optional().isArray({ max: 12 }).withMessage('Up to 12 tags'),
    body('isFeatured').optional().isBoolean().withMessage('Invalid featured flag').toBoolean(),
  ];
};
exports.category = (isUpdate = false) => [
  ...(isUpdate ? [objectId('id')] : []),
  (isUpdate ? body('name').optional() : body('name')).isString().withMessage('Name is required').bail().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  optStr('description', 'Description', 300),
  optStr('image', 'Image', 300),
];

exports.cartAdd = [objectId('productId', body), body('quantity').optional().isInt({ min: 1, max: 10 }).withMessage('Quantity must be 1-10').toInt()];
exports.cartUpdate = [objectId('productId'), body('quantity').isInt({ min: 1, max: 10 }).withMessage('Quantity must be 1-10').toInt()];
exports.cartMerge = [
  body('items').isArray({ max: 40 }).withMessage('Items must be a list'),
  body('items.*.productId').isMongoId().withMessage('Invalid product'),
  body('items.*.quantity').isInt({ min: 1, max: 10 }).withMessage('Quantity must be 1-10').toInt(),
];
exports.quote = [
  body('items').isArray({ max: 40 }).withMessage('Items must be a list'),
  body('items.*.productId').isMongoId().withMessage('Invalid product'),
  body('items.*.quantity').isInt({ min: 1, max: 100 }).withMessage('Invalid quantity').toInt(),
  body('couponCode').optional({ values: 'falsy' }).isString().trim().isLength({ max: 20 }),
];
exports.createOrder = [
  body('paymentMethod').isIn(PAYMENT_METHODS).withMessage('Choose a payment method'),
  phone('contactPhone'),
  body('addressId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid address'),
  body('shippingAddress').if((v, { req }) => !req.body.addressId).isObject().withMessage('A shipping address is required'),
  ...['fullName', 'line1', 'city', 'state'].map((f) => body(`shippingAddress.${f}`).if((v, { req }) => !req.body.addressId).isString().withMessage(`${f} is required`).bail().trim().isLength({ min: 1, max: 120 }).withMessage(`${f} is required`)),
  body('shippingAddress.phone').if((v, { req }) => !req.body.addressId).isString().bail().trim().matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit mobile number'),
  body('shippingAddress.postalCode').if((v, { req }) => !req.body.addressId).isString().bail().trim().matches(/^\d{6}$/).withMessage('Enter a valid 6-digit PIN code'),
  body('shippingAddress.line2').optional({ values: 'falsy' }).isString().trim().isLength({ max: 120 }),
  body('couponCode').optional({ values: 'falsy' }).isString().trim().isLength({ max: 20 }),
  body('idempotencyKey').optional({ values: 'falsy' }).isString().trim().isLength({ min: 8, max: 80 }).withMessage('Invalid request key'),
  body('saveAddress').optional().isBoolean().toBoolean(),
];
exports.cancelOrder = [objectId('id'), body('reason').optional({ values: 'falsy' }).isString().trim().isLength({ max: 200 })];
exports.orderStatus = [objectId('id'), body('status').isIn(ORDER_STATUSES).withMessage('Invalid status'), body('note').optional({ values: 'falsy' }).isString().trim().isLength({ max: 200 })];
exports.review = [
  objectId('productId'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1-5').toInt(),
  optStr('title', 'Title', 80),
  body('comment').isString().withMessage('Write a short review').bail().trim().isLength({ min: 3, max: 1000 }).withMessage('Review must be 3-1000 characters'),
];
exports.coupon = (isUpdate = false) => {
  const opt = (c) => (isUpdate ? c.optional() : c);
  return [
    ...(isUpdate ? [objectId('id')] : []),
    opt(body('code').isString().withMessage('Code is required').bail().trim().toUpperCase().matches(/^[A-Z0-9_-]{3,20}$/).withMessage('Code must be 3-20 letters, numbers, - or _')),
    opt(body('discountType').isIn(['percent', 'fixed']).withMessage('Choose percent or fixed')),
    opt(body('discountValue').isFloat({ min: 1 }).withMessage('Discount value must be at least 1').toFloat()),
    body('minOrderAmount').optional({ values: 'falsy' }).isFloat({ min: 0 }).toFloat(),
    body('maxDiscountAmount').optional({ values: 'falsy' }).isFloat({ min: 0 }).toFloat(),
    body('usageLimit').optional({ values: 'falsy' }).isInt({ min: 0 }).toInt(),
    body('expiresAt').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid expiry date'),
    body('isActive').optional().isBoolean().toBoolean(),
  ];
};
exports.adminUser = [objectId('id'), body('role').optional().isIn(['user', 'admin']).withMessage('Invalid role'), body('isActive').optional().isBoolean().toBoolean()];
