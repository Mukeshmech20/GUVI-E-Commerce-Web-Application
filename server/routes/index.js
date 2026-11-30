const express = require('express');
const v = require('../middleware/validators');
const validate = require('../middleware/validate');
const { protect, optionalAuth, restrictTo } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiters');
const auth = require('../controllers/authController');
const users = require('../controllers/userController');
const products = require('../controllers/productController');
const categories = require('../controllers/categoryController');
const cart = require('../controllers/cartController');
const orders = require('../controllers/orderController');
const reviews = require('../controllers/reviewController');
const coupons = require('../controllers/couponController');
const admin = require('../controllers/adminController');

const router = express.Router();
const adminOnly = [protect, restrictTo('admin')];

// ----- Auth -----
router.post('/auth/register', authLimiter, v.register, validate, auth.register);
router.post('/auth/login', authLimiter, v.login, validate, auth.login);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', protect, auth.me);
router.put('/auth/profile', protect, v.profile, validate, auth.updateProfile);
router.put('/auth/password', protect, v.changePassword, validate, auth.changePassword);
router.post('/auth/forgot-password', authLimiter, v.forgot, validate, auth.forgotPassword);
router.post('/auth/reset-password/:token', authLimiter, v.reset, validate, auth.resetPassword);

// ----- Saved addresses & wishlist -----
router.get('/users/addresses', protect, users.listAddresses);
router.post('/users/addresses', protect, v.address, validate, users.addAddress);
router.put('/users/addresses/:id', protect, v.addressUpdate, validate, users.updateAddress);
router.delete('/users/addresses/:id', protect, v.idParam, validate, users.deleteAddress);
router.get('/wishlist', protect, users.getWishlist);
router.post('/wishlist/:productId', protect, v.productIdParam, validate, users.addToWishlist);
router.delete('/wishlist/:productId', protect, v.productIdParam, validate, users.removeFromWishlist);

// ----- Categories -----
router.get('/categories', categories.list);
router.post('/categories', adminOnly, v.category(), validate, categories.create);
router.put('/categories/:id', adminOnly, v.category(true), validate, categories.update);
router.delete('/categories/:id', adminOnly, v.idParam, validate, categories.remove);

// ----- Products (static paths before /:idOrSlug) -----
router.get('/products', v.productList, validate, products.list);
router.get('/products/suggestions', products.suggestions);
router.get('/products/by-ids', products.byIds);
router.post('/products', adminOnly, v.product(), validate, products.create);
router.get('/products/:id/related', v.idParam, validate, products.related);
router.get('/products/:productId/reviews', v.productIdParam, validate, reviews.list);
router.post('/products/:productId/reviews', protect, v.review, validate, reviews.upsert);
router.get('/products/:idOrSlug', products.getOne);
router.put('/products/:id', adminOnly, v.product(true), validate, products.update);
router.delete('/products/:id', adminOnly, v.idParam, validate, products.remove);
router.delete('/reviews/:id', protect, v.idParam, validate, reviews.remove);

// ----- Cart -----
router.get('/cart', protect, cart.getCart);
router.post('/cart/items', protect, v.cartAdd, validate, cart.addItem);
router.put('/cart/items/:productId', protect, v.cartUpdate, validate, cart.updateItem);
router.delete('/cart/items/:productId', protect, v.productIdParam, validate, cart.removeItem);
router.delete('/cart', protect, cart.clear);
router.post('/cart/merge', protect, v.cartMerge, validate, cart.merge);

// ----- Orders -----
router.post('/orders/quote', v.quote, validate, orders.quote);
router.post('/orders', protect, v.createOrder, validate, orders.create);
router.get('/orders', protect, orders.myOrders);
router.get('/orders/admin/all', adminOnly, orders.adminList);
router.put('/orders/:id/status', adminOnly, v.orderStatus, validate, orders.adminUpdateStatus);
router.put('/orders/:id/cancel', protect, v.cancelOrder, validate, orders.cancel);
router.get('/orders/:id', protect, v.idParam, validate, orders.getOne);

// ----- Admin -----
router.get('/admin/stats', adminOnly, admin.stats);
router.get('/admin/users', adminOnly, admin.listUsers);
router.put('/admin/users/:id', adminOnly, v.adminUser, validate, admin.updateUser);
router.get('/admin/coupons', adminOnly, coupons.list);
router.post('/admin/coupons', adminOnly, v.coupon(), validate, coupons.create);
router.put('/admin/coupons/:id', adminOnly, v.coupon(true), validate, coupons.update);
router.delete('/admin/coupons/:id', adminOnly, v.idParam, validate, coupons.remove);

module.exports = router;
