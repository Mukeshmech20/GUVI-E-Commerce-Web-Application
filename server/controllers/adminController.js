const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, paginationMeta } = require('../utils/respond');
const { parsePagination, escapeRegex } = require('../utils/helpers');

exports.stats = asyncHandler(async (req, res) => {
  const since = new Date();
  since.setDate(since.getDate() - 6);
  since.setHours(0, 0, 0, 0);

  const [totalProducts, totalOrders, totalUsers, revenueAgg, byStatus, daily, lowStock, topProducts, recentOrders] = await Promise.all([
    Product.countDocuments(),
    Order.countDocuments(),
    User.countDocuments({ role: 'user' }),
    Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $group: { _id: null, revenue: { $sum: '$pricing.total' }, count: { $sum: 1 } } }]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$pricing.total' }, orders: { $sum: 1 } } },
    ]),
    Product.find({ stock: { $lte: 5 } }).select('name sku stock images').sort({ stock: 1 }).limit(6),
    Product.find({ sold: { $gt: 0 } }).select('name sold finalPrice images').sort({ sold: -1 }).limit(5),
    Order.find().populate('user', 'name').sort({ createdAt: -1 }).limit(6),
  ]);

  const revenue = revenueAgg[0] ? revenueAgg[0].revenue : 0;
  const paidOrders = revenueAgg[0] ? revenueAgg[0].count : 0;
  const dailyMap = Object.fromEntries(daily.map((d) => [d._id, d]));
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const hit = dailyMap[local] || dailyMap[key];
    return { date: local, revenue: hit ? hit.revenue : 0, orders: hit ? hit.orders : 0 };
  });

  ok(res, {
    totals: { products: totalProducts, orders: totalOrders, users: totalUsers, revenue, averageOrderValue: paidOrders ? Math.round((revenue / paidOrders) * 100) / 100 : 0 },
    ordersByStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    last7Days,
    lowStock,
    topProducts,
    recentOrders,
  });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10 });
  const filter = {};
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  if (req.query.role) filter.role = req.query.role;
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  ok(res, { users }, { pagination: paginationMeta(page, limit, total) });
});

exports.updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (String(user._id) === String(req.user._id)) throw ApiError.badRequest('You cannot change your own role or status');
  if (req.body.role !== undefined) user.role = req.body.role;
  if (req.body.isActive !== undefined) user.isActive = req.body.isActive;
  await user.save({ validateBeforeSave: false });
  ok(res, { user }, { message: 'User updated' });
});
