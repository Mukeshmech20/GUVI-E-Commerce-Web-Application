const { TAX_RATE, SHIPPING_FEE, FREE_SHIPPING_THRESHOLD } = require('../config/constants');
const { round2 } = require('../utils/helpers');
const ApiError = require('../utils/ApiError');

/**
 * Validates a coupon against a subtotal and returns the discount amount.
 * Throws ApiError(400) with a user-friendly reason when it cannot be applied.
 */
function couponDiscount(coupon, subtotal) {
  if (!coupon || !coupon.isActive) throw ApiError.badRequest('This coupon code is not valid');
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) throw ApiError.badRequest('This coupon has expired');
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    throw ApiError.badRequest('This coupon has reached its usage limit');
  }
  if (subtotal < coupon.minOrderAmount) {
    throw ApiError.badRequest(`Add items worth ₹${coupon.minOrderAmount} or more to use this coupon`);
  }
  let amount =
    coupon.discountType === 'percent' ? (subtotal * coupon.discountValue) / 100 : coupon.discountValue;
  if (coupon.discountType === 'percent' && coupon.maxDiscountAmount > 0) {
    amount = Math.min(amount, coupon.maxDiscountAmount);
  }
  return round2(Math.min(amount, subtotal));
}

/**
 * Pure price calculation. `lines` use the prices read from the database:
 * [{ listPrice, unitPrice, quantity }]. Nothing here ever trusts client-supplied amounts.
 */
function calculateTotals(lines, coupon = null) {
  const listTotal = round2(lines.reduce((s, l) => s + l.listPrice * l.quantity, 0));
  const subtotal = round2(lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0));
  const productDiscount = round2(listTotal - subtotal);
  const discount = coupon && subtotal > 0 ? couponDiscount(coupon, subtotal) : 0;
  const taxable = round2(subtotal - discount);
  const tax = round2(taxable * TAX_RATE);
  const shipping = subtotal === 0 || taxable >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const total = round2(taxable + tax + shipping);
  return {
    listTotal,
    productDiscount,
    subtotal,
    couponCode: coupon && discount > 0 ? coupon.code : null,
    couponDiscount: discount,
    taxRate: TAX_RATE,
    tax,
    shipping,
    total,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    amountToFreeShipping: subtotal === 0 ? 0 : Math.max(0, round2(FREE_SHIPPING_THRESHOLD - taxable)),
  };
}

module.exports = { calculateTotals, couponDiscount };
