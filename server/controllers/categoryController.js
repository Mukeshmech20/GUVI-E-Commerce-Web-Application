const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/respond');
const { slugify } = require('../utils/helpers');

exports.list = asyncHandler(async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  ok(res, { categories: categories.map((c) => ({ ...c, productCount: map[String(c._id)] || 0 })) });
});

exports.create = asyncHandler(async (req, res) => {
  const { name, description, image } = req.body;
  const category = await Category.create({ name, slug: slugify(name), description, image });
  created(res, { category }, { message: 'Category created' });
});

exports.update = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound('Category not found');
  const { name, description, image } = req.body;
  if (name !== undefined) { category.name = name; category.slug = slugify(name); }
  if (description !== undefined) category.description = description;
  if (image !== undefined) category.image = image;
  await category.save();
  ok(res, { category }, { message: 'Category updated' });
});

exports.remove = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound('Category not found');
  const inUse = await Product.countDocuments({ category: category._id });
  if (inUse > 0) throw ApiError.conflict(`${inUse} product(s) still use this category. Move or delete them first.`);
  await category.deleteOne();
  ok(res, null, { message: 'Category deleted' });
});
