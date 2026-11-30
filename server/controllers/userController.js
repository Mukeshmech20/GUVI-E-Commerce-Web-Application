const User = require('../models/User');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/respond');

const ADDRESS_FIELDS = ['label', 'fullName', 'phone', 'line1', 'line2', 'city', 'state', 'postalCode', 'isDefault'];
const pick = (src) => Object.fromEntries(ADDRESS_FIELDS.filter((k) => src[k] !== undefined).map((k) => [k, src[k]]));

function normaliseDefault(user, keepId) {
  const defaults = user.addresses.filter((a) => a.isDefault);
  if (defaults.length > 1) defaults.forEach((a) => { a.isDefault = String(a._id) === String(keepId); });
  if (user.addresses.length && !user.addresses.some((a) => a.isDefault)) user.addresses[0].isDefault = true;
}

exports.listAddresses = (req, res) => ok(res, { addresses: req.user.addresses });

exports.addAddress = asyncHandler(async (req, res) => {
  if (req.user.addresses.length >= 8) throw ApiError.badRequest('You can save up to 8 addresses');
  req.user.addresses.push({ ...pick(req.body), isDefault: req.body.isDefault || req.user.addresses.length === 0 });
  const added = req.user.addresses[req.user.addresses.length - 1];
  normaliseDefault(req.user, added.isDefault ? added._id : null);
  await req.user.save();
  created(res, { addresses: req.user.addresses }, { message: 'Address saved' });
});

exports.updateAddress = asyncHandler(async (req, res) => {
  const address = req.user.addresses.id(req.params.id);
  if (!address) throw ApiError.notFound('Address not found');
  address.set(pick(req.body));
  normaliseDefault(req.user, address.isDefault ? address._id : null);
  await req.user.save();
  ok(res, { addresses: req.user.addresses }, { message: 'Address updated' });
});

exports.deleteAddress = asyncHandler(async (req, res) => {
  const address = req.user.addresses.id(req.params.id);
  if (!address) throw ApiError.notFound('Address not found');
  address.deleteOne();
  normaliseDefault(req.user, null);
  await req.user.save();
  ok(res, { addresses: req.user.addresses }, { message: 'Address removed' });
});

// ----- Wishlist -----
exports.getWishlist = asyncHandler(async (req, res) => {
  const products = await Product.find({ _id: { $in: req.user.wishlist } }).populate('category', 'name slug');
  ok(res, { products, ids: products.map((p) => String(p._id)) });
});

exports.addToWishlist = asyncHandler(async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId }))) throw ApiError.notFound('Product not found');
  await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: req.params.productId } });
  const user = await User.findById(req.user._id);
  ok(res, { ids: user.wishlist.map(String) }, { message: 'Added to wishlist' });
});

exports.removeFromWishlist = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: req.params.productId } });
  const user = await User.findById(req.user._id);
  ok(res, { ids: user.wishlist.map(String) }, { message: 'Removed from wishlist' });
});
