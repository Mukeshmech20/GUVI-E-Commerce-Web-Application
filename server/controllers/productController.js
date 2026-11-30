const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Cart = require('../models/Cart');
const User = require('../models/User');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginationMeta } = require('../utils/respond');
const { slugify, escapeRegex, parsePagination } = require('../utils/helpers');

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { finalPrice: 1, _id: 1 },
  price_desc: { finalPrice: -1, _id: 1 },
  rating: { rating: -1, numReviews: -1, _id: 1 },
  popular: { sold: -1, _id: 1 },
  name: { name: 1 },
};

async function uniqueSlug(name, ignoreId) {
  const base = slugify(name) || 'product';
  let slug = base;
  let n = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await Product.exists({ slug, ...(ignoreId && { _id: { $ne: ignoreId } }) })) {
    n += 1;
    slug = `${base}-${n}`;
  }
  return slug;
}

const WRITABLE = ['name', 'description', 'price', 'discountPrice', 'category', 'images', 'stock', 'sku', 'brand', 'tags', 'isFeatured'];

exports.list = asyncHandler(async (req, res) => {
  const { q, category, minPrice, maxPrice, sort = 'newest', featured, inStock, brand } = req.query;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};

  if (q && String(q).trim()) {
    const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { brand: rx }, { tags: rx }, { sku: rx }];
  }
  if (category) {
    const cat = await Category.findOne({ slug: String(category) }).select('_id');
    if (!cat) return ok(res, { products: [] }, { pagination: paginationMeta(page, limit, 0) });
    filter.category = cat._id;
  }
  if (brand) filter.brand = new RegExp(`^${escapeRegex(String(brand))}$`, 'i');
  const min = Number(minPrice);
  const max = Number(maxPrice);
  if ((minPrice !== undefined && minPrice !== '' && !Number.isNaN(min)) || (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(max))) {
    filter.finalPrice = {};
    if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(min)) filter.finalPrice.$gte = min;
    if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(max)) filter.finalPrice.$lte = max;
  }
  if (featured === 'true') filter.isFeatured = true;
  if (inStock === 'true') filter.stock = { $gt: 0 };

  const [products, total] = await Promise.all([
    Product.find(filter).populate('category', 'name slug').sort(SORTS[sort] || SORTS.newest).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);
  ok(res, { products }, { pagination: paginationMeta(page, limit, total) });
});

exports.suggestions = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return ok(res, { suggestions: [] });
  const rx = new RegExp(escapeRegex(q), 'i');
  const products = await Product.find({ $or: [{ name: rx }, { brand: rx }, { tags: rx }] })
    .select('name slug images finalPrice')
    .sort({ sold: -1 })
    .limit(6);
  ok(res, { suggestions: products });
});

exports.byIds = asyncHandler(async (req, res) => {
  const ids = String(req.query.ids || '').split(',').filter((id) => mongoose.isValidObjectId(id)).slice(0, 40);
  const products = await Product.find({ _id: { $in: ids } }).select('name slug images price discountPrice finalPrice stock sku brand');
  ok(res, { products });
});

exports.getOne = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.isValidObjectId(idOrSlug) ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] } : { slug: idOrSlug };
  const product = await Product.findOne(query).populate('category', 'name slug');
  if (!product) throw ApiError.notFound('Product not found');
  ok(res, { product });
});

exports.related = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).select('category');
  if (!product) throw ApiError.notFound('Product not found');
  const products = await Product.find({ category: product.category, _id: { $ne: product._id } })
    .populate('category', 'name slug')
    .sort({ sold: -1 })
    .limit(4);
  ok(res, { products });
});

exports.create = asyncHandler(async (req, res) => {
  const data = Object.fromEntries(WRITABLE.filter((k) => req.body[k] !== undefined).map((k) => [k, req.body[k]]));
  if (!(await Category.exists({ _id: data.category }))) throw ApiError.badRequest('Selected category does not exist', { category: 'Selected category does not exist' });
  if (data.discountPrice === null || data.discountPrice === '') delete data.discountPrice;
  const product = await Product.create({ ...data, slug: await uniqueSlug(data.name) });
  await product.populate('category', 'name slug');
  created(res, { product }, { message: 'Product created' });
});

exports.update = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');
  if (req.body.category && !(await Category.exists({ _id: req.body.category }))) {
    throw ApiError.badRequest('Selected category does not exist', { category: 'Selected category does not exist' });
  }
  WRITABLE.forEach((k) => {
    if (req.body[k] === undefined) return;
    if (k === 'discountPrice' && (req.body[k] === null || req.body[k] === '')) product.discountPrice = undefined;
    else product[k] = req.body[k];
  });
  if (req.body.name && req.body.name !== product.name) product.slug = await uniqueSlug(req.body.name, product._id);
  await product.save(); // save() (not findOneAndUpdate) so validators and finalPrice always run
  await product.populate('category', 'name slug');
  ok(res, { product }, { message: 'Product updated' });
});

exports.remove = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');
  await Promise.all([
    product.deleteOne(),
    Cart.updateMany({}, { $pull: { items: { product: product._id } } }),
    User.updateMany({}, { $pull: { wishlist: product._id } }),
    Review.deleteMany({ product: product._id }),
  ]);
  ok(res, null, { message: 'Product deleted' }); // past orders keep their own snapshot of the item
});
