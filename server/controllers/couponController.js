const Coupon = require('../models/Coupon');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/respond');

const WRITABLE = ['code', 'description', 'discountType', 'discountValue', 'minOrderAmount', 'maxDiscountAmount', 'expiresAt', 'isActive', 'usageLimit'];
const pick = (b) => Object.fromEntries(WRITABLE.filter((k) => b[k] !== undefined).map((k) => [k, b[k] === '' ? undefined : b[k]]));

exports.list = asyncHandler(async (req, res) => ok(res, { coupons: await Coupon.find().sort({ createdAt: -1 }) }));

exports.create = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(pick(req.body));
  created(res, { coupon }, { message: 'Coupon created' });
});

exports.update = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw ApiError.notFound('Coupon not found');
  coupon.set(pick(req.body));
  await coupon.save();
  ok(res, { coupon }, { message: 'Coupon updated' });
});

exports.remove = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw ApiError.notFound('Coupon not found');
  ok(res, null, { message: 'Coupon deleted' });
});
