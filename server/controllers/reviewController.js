const Review = require('../models/Review');
const Order = require('../models/Order');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginationMeta } = require('../utils/respond');
const { parsePagination } = require('../utils/helpers');

exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 6, maxLimit: 30 });
  const filter = { product: req.params.productId };
  const [reviews, total] = await Promise.all([
    Review.find(filter).populate('user', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments(filter),
  ]);
  ok(res, { reviews }, { pagination: paginationMeta(page, limit, total) });
});

// One review per shopper per product: posting again edits the existing review.
exports.upsert = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  if (!(await Product.exists({ _id: productId }))) throw ApiError.notFound('Product not found');
  const verifiedPurchase = Boolean(
    await Order.exists({ user: req.user._id, 'items.product': productId, status: { $ne: 'cancelled' } })
  );
  const { rating, title, comment } = req.body;
  const existing = await Review.findOne({ product: productId, user: req.user._id });
  const review = existing || new Review({ product: productId, user: req.user._id });
  Object.assign(review, { rating, title: title || '', comment, verifiedPurchase });
  await review.save();
  await Review.recalculate(productId);
  await review.populate('user', 'name');
  (existing ? ok : created)(res, { review }, { message: existing ? 'Review updated' : 'Thanks for your review' });
});

exports.remove = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw ApiError.notFound('Review not found');
  if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin') throw ApiError.forbidden();
  await review.deleteOne();
  await Review.recalculate(review.product);
  ok(res, null, { message: 'Review deleted' });
});
