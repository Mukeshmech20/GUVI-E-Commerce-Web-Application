const Product = require('../models/Product');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Coupon = require('../models/Coupon');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginationMeta } = require('../utils/respond');
const { generateOrderNumber, parsePagination, escapeRegex } = require('../utils/helpers');
const { calculateTotals } = require('../services/pricingService');
const { limitFor } = require('../services/cartService');
const { reserveStock, releaseStock, claimCoupon, cancelOrder } = require('../services/orderService');
const { CUSTOMER_CANCELLABLE, STATUS_TRANSITIONS, MAX_QTY_PER_ITEM } = require('../config/constants');

const lineFrom = (product, quantity) => ({
  product: product._id,
  name: product.name,
  slug: product.slug,
  image: product.images[0],
  sku: product.sku,
  listPrice: product.price,
  unitPrice: product.finalPrice,
  quantity,
});

/**
 * Public price quote used by the cart page (guests and shoppers alike). Prices come from the
 * database; quantities are clamped to stock and anything unavailable is reported, not trusted.
 */
exports.quote = asyncHandler(async (req, res) => {
  const { items = [], couponCode } = req.body;
  const products = await Product.find({ _id: { $in: items.map((i) => i.productId) } });
  const byId = Object.fromEntries(products.map((p) => [String(p._id), p]));
  const lines = [];
  const issues = [];
  items.forEach(({ productId, quantity }) => {
    const p = byId[String(productId)];
    if (!p) return issues.push({ productId, message: 'This product is no longer available' });
    if (p.stock <= 0) return issues.push({ productId, message: `${p.name} is out of stock` });
    const allowed = Math.min(Number(quantity), limitFor(p));
    if (allowed < quantity) issues.push({ productId, message: `Quantity of ${p.name} reduced to ${allowed}` });
    lines.push({ ...lineFrom(p, allowed) });
  });

  let coupon = null;
  let couponError = null;
  if (couponCode) {
    coupon = await Coupon.findOne({ code: String(couponCode).toUpperCase().trim() });
    try { calculateTotals(lines, coupon || undefined); if (!coupon) throw ApiError.badRequest('This coupon code is not valid'); }
    catch (err) { if (!err.isOperational) throw err; couponError = err.message; coupon = null; }
  }
  ok(res, { pricing: calculateTotals(lines, coupon), issues, couponError, maxQtyPerItem: MAX_QTY_PER_ITEM });
});

exports.create = asyncHandler(async (req, res) => {
  const { paymentMethod, couponCode, idempotencyKey, addressId, saveAddress } = req.body;

  // 1. Repeated submission (double click, retry, refresh): hand back the order that already exists.
  if (idempotencyKey) {
    const existing = await Order.findOne({ user: req.user._id, idempotencyKey });
    if (existing) return ok(res, { order: existing, duplicate: true }, { message: 'This order was already placed' });
  }

  // 2. Shipping address: a saved one or a new one.
  let shipping = req.body.shippingAddress;
  if (addressId) {
    const saved = req.user.addresses.id(addressId);
    if (!saved) throw ApiError.badRequest('Selected address was not found');
    const { fullName, phone, line1, line2, city, state, postalCode, country } = saved;
    shipping = { fullName, phone, line1, line2, city, state, postalCode, country };
  }
  if (!shipping) throw ApiError.badRequest('A shipping address is required');

  // 3. Build lines from the SERVER-side cart and live product data. Client prices are never used.
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) throw ApiError.badRequest('Your cart is empty');
  const products = await Product.find({ _id: { $in: cart.items.map((i) => i.product) } });
  const byId = Object.fromEntries(products.map((p) => [String(p._id), p]));
  const lines = cart.items.map((i) => {
    const p = byId[String(i.product)];
    if (!p) throw ApiError.conflict('An item in your cart is no longer available. Please review your cart.');
    if (p.stock < i.quantity) throw ApiError.conflict(`${p.name}: only ${p.stock} left in stock. Please update your cart.`);
    return lineFrom(p, i.quantity);
  });

  // 4. Totals (and coupon validity) computed on the server.
  let coupon = null;
  if (couponCode) {
    coupon = await Coupon.findOne({ code: String(couponCode).toUpperCase().trim() });
    if (!coupon) throw ApiError.badRequest('This coupon code is not valid');
  }
  const pricing = calculateTotals(lines, coupon);

  // 5. Claim coupon use, reserve stock, create the order; undo anything already done on failure.
  if (coupon && !(await claimCoupon(coupon))) throw ApiError.badRequest('This coupon has reached its usage limit');
  const undoCoupon = () => (coupon ? Coupon.updateOne({ _id: coupon._id, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }) : null);
  try {
    await reserveStock(lines);
  } catch (err) {
    await undoCoupon();
    throw err;
  }

  const isPaid = paymentMethod === 'demo_card'; // simulated payment: no card data is ever collected
  let order;
  try {
    order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      items: lines,
      shippingAddress: shipping,
      contact: { email: req.user.email, phone: req.body.contactPhone },
      pricing,
      payment: { method: paymentMethod, status: isPaid ? 'paid' : 'pending', isDemo: true, paidAt: isPaid ? new Date() : undefined },
      status: 'pending',
      statusHistory: [{ status: 'pending', note: 'Order placed' }],
      idempotencyKey: idempotencyKey || undefined,
    });
  } catch (err) {
    await Promise.all([releaseStock(lines), undoCoupon()]);
    if (err.code === 11000 && idempotencyKey) {
      const existing = await Order.findOne({ user: req.user._id, idempotencyKey });
      if (existing) return ok(res, { order: existing, duplicate: true }, { message: 'This order was already placed' });
    }
    throw err;
  }

  cart.items = [];
  await cart.save();

  if (saveAddress && !addressId && req.user.addresses.length < 8) {
    req.user.addresses.push({ ...shipping, label: 'Saved at checkout', isDefault: req.user.addresses.length === 0 });
    await req.user.save().catch(() => {}); // a failed address save must not fail a placed order
  }
  created(res, { order }, { message: 'Order placed' });
});

exports.myOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 8 });
  const filter = { user: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  ok(res, { orders }, { pagination: paginationMeta(page, limit, total) });
});

exports.getOne = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role !== 'admin') filter.user = req.user._id; // others get 404, which also hides that the order exists
  const order = await Order.findOne(filter).populate('user', 'name email');
  if (!order) throw ApiError.notFound('Order not found');
  ok(res, { order });
});

exports.cancel = asyncHandler(async (req, res) => {
  const owned = await Order.findOne({ _id: req.params.id, user: req.user._id }).select('status');
  if (!owned) throw ApiError.notFound('Order not found');
  if (!CUSTOMER_CANCELLABLE.includes(owned.status)) {
    throw ApiError.badRequest(`An order that is ${owned.status} can no longer be cancelled`);
  }
  const order = await cancelOrder(owned._id, { allowedFrom: CUSTOMER_CANCELLABLE, reason: req.body.reason || 'Cancelled by customer' });
  if (!order) throw ApiError.conflict('This order was just updated and can no longer be cancelled');
  ok(res, { order }, { message: 'Order cancelled' });
});

// ----- Admin -----
exports.adminList = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) filter.orderNumber = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
  const [orders, total] = await Promise.all([
    Order.find(filter).populate('user', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  ok(res, { orders }, { pagination: paginationMeta(page, limit, total) });
});

exports.adminUpdateStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const current = await Order.findById(req.params.id).select('status payment');
  if (!current) throw ApiError.notFound('Order not found');
  if (!STATUS_TRANSITIONS[current.status].includes(status)) {
    throw ApiError.badRequest(
      STATUS_TRANSITIONS[current.status].length
        ? `An order that is ${current.status} can only move to: ${STATUS_TRANSITIONS[current.status].join(', ')}`
        : `An order that is ${current.status} cannot be changed`
    );
  }

  let order;
  if (status === 'cancelled') {
    order = await cancelOrder(current._id, { allowedFrom: [current.status], reason: note || 'Cancelled by admin' });
  } else {
    const set = { status };
    if (status === 'delivered' && current.payment.status === 'pending') {
      set['payment.status'] = 'paid';
      set['payment.paidAt'] = new Date();
    }
    order = await Order.findOneAndUpdate(
      { _id: current._id, status: current.status },
      { $set: set, $push: { statusHistory: { status, at: new Date(), note: note || '' } } },
      { new: true }
    );
  }
  if (!order) throw ApiError.conflict('This order was changed by someone else. Refresh and try again.');
  await order.populate('user', 'name email');
  ok(res, { order }, { message: `Order marked ${status}` });
});
