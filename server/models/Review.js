const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 80, default: '' },
    comment: { type: String, required: true, trim: true, minlength: 3, maxlength: 1000 },
    verifiedPurchase: { type: Boolean, default: false },
  },
  { timestamps: true }
);

reviewSchema.index({ product: 1, user: 1 }, { unique: true });

/** Recomputes the cached rating and review count on the product. */
reviewSchema.statics.recalculate = async function recalculate(productId) {
  const Product = mongoose.model('Product');
  const [stats] = await this.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId) } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: productId },
    { rating: stats ? Math.round(stats.avg * 10) / 10 : 0, numReviews: stats ? stats.count : 0 }
  );
};

module.exports = mongoose.model('Review', reviewSchema);
