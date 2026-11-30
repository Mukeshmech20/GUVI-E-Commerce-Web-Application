const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { ok } = require('../utils/respond');
const { getOrCreateCart, serializeCart, assertQuantity, limitFor } = require('../services/cartService');

const findProduct = async (id) => {
  const product = await Product.findById(id).select('name stock');
  if (!product) throw ApiError.notFound('That product is no longer available');
  return product;
};

exports.getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  ok(res, await serializeCart(cart));
});

exports.addItem = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const product = await findProduct(productId);
  const cart = await getOrCreateCart(req.user._id);
  const line = cart.items.find((i) => String(i.product) === String(productId));
  const next = (line ? line.quantity : 0) + Number(quantity);
  assertQuantity(product, next);
  if (line) line.quantity = next;
  else cart.items.push({ product: productId, quantity: next });
  await cart.save();
  ok(res, await serializeCart(cart), { message: 'Added to cart' });
});

exports.updateItem = asyncHandler(async (req, res) => {
  const quantity = Number(req.body.quantity);
  const product = await findProduct(req.params.productId);
  const cart = await getOrCreateCart(req.user._id);
  const line = cart.items.find((i) => String(i.product) === String(req.params.productId));
  if (!line) throw ApiError.notFound('That item is not in your cart');
  assertQuantity(product, quantity);
  line.quantity = quantity;
  await cart.save();
  ok(res, await serializeCart(cart));
});

exports.removeItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = cart.items.filter((i) => String(i.product) !== String(req.params.productId));
  await cart.save();
  ok(res, await serializeCart(cart), { message: 'Removed from cart' });
});

exports.clear = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  await cart.save();
  ok(res, await serializeCart(cart), { message: 'Cart cleared' });
});

/** Merges a guest cart (kept in the browser) into the saved cart after login. */
exports.merge = asyncHandler(async (req, res) => {
  const incoming = req.body.items || [];
  const products = await Product.find({ _id: { $in: incoming.map((i) => i.productId) } }).select('name stock');
  const byId = Object.fromEntries(products.map((p) => [String(p._id), p]));
  const cart = await getOrCreateCart(req.user._id);
  let adjusted = false;

  incoming.forEach(({ productId, quantity }) => {
    const product = byId[String(productId)];
    if (!product || product.stock <= 0) { adjusted = true; return; }
    const line = cart.items.find((i) => String(i.product) === String(productId));
    const wanted = (line ? line.quantity : 0) + Number(quantity);
    const allowed = Math.min(wanted, limitFor(product));
    if (allowed < wanted) adjusted = true;
    if (line) line.quantity = allowed;
    else cart.items.push({ product: productId, quantity: allowed });
  });
  await cart.save();
  ok(res, await serializeCart(cart), { message: adjusted ? 'Your carts were combined. Some quantities were limited by available stock.' : 'Your carts were combined.' });
});
