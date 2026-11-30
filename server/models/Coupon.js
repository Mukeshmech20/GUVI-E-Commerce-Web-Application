const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, match: /^[A-Z0-9_-]{3,20}$/ },
    description: { type: String, trim: true, maxlength: 140, default: '' },
    discountType: { type: String, enum: ['percent', 'fixed'], required: true },
    discountValue: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator(v) { return this.discountType !== 'percent' || v <= 90; },
        message: 'Percentage discount cannot exceed 90',
      },
    },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscountAmount: { type: Number, default: 0, min: 0 }, // 0 = no cap (percent coupons)
    expiresAt: { type: Date },
    isActive: { type: Boolean, default: true },
    usageLimit: { type: Number, default: 0, min: 0 }, // 0 = unlimited
    usedCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Coupon', couponSchema);
