const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 4000 },
    price: { type: Number, required: [true, 'Price is required'], min: [1, 'Price must be at least 1'] },
    discountPrice: {
      type: Number,
      min: [1, 'Discount price must be at least 1'],
      validate: {
        validator(v) { return v == null || v < this.price; },
        message: 'Discount price must be lower than the regular price',
      },
    },
    // Denormalised effective price so the database can filter and sort on it.
    finalPrice: { type: Number, index: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    images: {
      type: [String],
      validate: { validator: (v) => v.length >= 1 && v.length <= 8, message: 'Add between 1 and 8 images' },
    },
    stock: { type: Number, required: true, min: [0, 'Stock cannot be negative'], default: 0, validate: Number.isInteger },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    brand: { type: String, trim: true, default: '' },
    tags: [{ type: String, trim: true, lowercase: true }],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0, min: 0 },
    sold: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

productSchema.pre('validate', function setFinalPrice(next) {
  this.finalPrice = this.discountPrice != null ? this.discountPrice : this.price;
  next();
});

productSchema.virtual('discountPercent').get(function discountPercent() {
  if (this.discountPrice == null || !this.price) return 0;
  return Math.round(((this.price - this.discountPrice) / this.price) * 100);
});

productSchema.index({ createdAt: -1 });
productSchema.index({ sold: -1 });
productSchema.index({ rating: -1, numReviews: -1 });
productSchema.index({ name: 1 });

productSchema.set('toJSON', { virtuals: true, versionKey: false, transform: (d, ret) => { delete ret.id; return ret; } });

module.exports = mongoose.model('Product', productSchema);
