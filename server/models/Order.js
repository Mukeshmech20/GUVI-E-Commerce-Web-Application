const mongoose = require('mongoose');
const { ORDER_STATUSES, PAYMENT_METHODS } = require('../config/constants');

const orderItemSchema = new mongoose.Schema(
  {
    _id: false,
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    // Snapshot so history stays correct even if the product changes or is deleted.
    name: { type: String, required: true },
    slug: String,
    image: String,
    sku: String,
    listPrice: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
  }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], validate: (v) => v.length > 0 },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      line1: { type: String, required: true },
      line2: { type: String, default: '' },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, default: 'India' },
    },
    contact: { email: { type: String, required: true }, phone: { type: String, required: true } },
    pricing: {
      listTotal: Number,
      productDiscount: Number,
      subtotal: Number,
      couponCode: { type: String, default: null },
      couponDiscount: { type: Number, default: 0 },
      taxRate: Number,
      tax: Number,
      shipping: Number,
      total: Number,
    },
    payment: {
      method: { type: String, enum: PAYMENT_METHODS, required: true },
      status: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
      isDemo: { type: Boolean, default: true },
      paidAt: Date,
    },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending', index: true },
    statusHistory: [{ _id: false, status: String, at: { type: Date, default: Date.now }, note: String }],
    idempotencyKey: { type: String },
    cancelledAt: Date,
    cancelReason: String,
  },
  { timestamps: true }
);

// A repeated submission with the same key returns the original order instead of creating a duplicate.
orderSchema.index(
  { user: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);
orderSchema.index({ createdAt: -1 });

orderSchema.set('toJSON', { versionKey: false });

module.exports = mongoose.model('Order', orderSchema);
