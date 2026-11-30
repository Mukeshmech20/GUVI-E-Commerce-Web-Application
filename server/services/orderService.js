const Product = require('../models/Product');
const Order = require('../models/Order');
const Coupon = require('../models/Coupon');
const ApiError = require('../utils/ApiError');

/**
 * Atomically reserves stock for every line. Each decrement only succeeds when enough stock
 * remains, so two shoppers can never buy the same last unit. If any line fails, the lines that
 * were already reserved are put back (compensating rollback) and a 409 is raised.
 *
 * MongoDB multi-document transactions need a replica set, which a default local install does not
 * have, so this conditional-update + rollback approach works on any deployment.
 */
async function reserveStock(lines) {
  const reserved = [];
  try {
    for (const line of lines) {
      const res = await Product.updateOne(
        { _id: line.product, stock: { $gte: line.quantity } },
        { $inc: { stock: -line.quantity, sold: line.quantity } }
      );
      if (res.modifiedCount !== 1) {
        throw ApiError.conflict(`${line.name} just sold out or has less stock than you requested. Please review your cart.`);
      }
      reserved.push(line);
    }
  } catch (err) {
    await releaseStock(reserved);
    throw err;
  }
}

async function releaseStock(lines) {
  await Promise.all(
    lines.map((l) => Product.updateOne({ _id: l.product }, { $inc: { stock: l.quantity, sold: -l.quantity } }))
  );
}

/** Claims one use of a coupon with a usage limit; returns false if the limit was just reached. */
async function claimCoupon(coupon) {
  if (!coupon) return true;
  const filter = { _id: coupon._id };
  if (coupon.usageLimit > 0) filter.usedCount = { $lt: coupon.usageLimit };
  const res = await Coupon.updateOne(filter, { $inc: { usedCount: 1 } });
  return res.modifiedCount === 1;
}

/**
 * Cancels an order exactly once (the status change is a conditional update, so concurrent
 * cancel requests cannot restore stock twice), then restores stock and coupon usage.
 */
async function cancelOrder(orderId, { allowedFrom, reason }) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: { $in: allowedFrom } },
    {
      $set: { status: 'cancelled', cancelledAt: new Date(), cancelReason: reason || '' },
      $push: { statusHistory: { status: 'cancelled', at: new Date(), note: reason || 'Order cancelled' } },
    },
    { new: true }
  );
  if (!order) return null;
  await releaseStock(order.items);
  if (order.pricing.couponCode) {
    await Coupon.updateOne({ code: order.pricing.couponCode, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
  }
  if (order.payment.status === 'paid') {
    order.payment.status = 'refunded';
    await order.save();
  }
  return order;
}

module.exports = { reserveStock, releaseStock, claimCoupon, cancelOrder };
