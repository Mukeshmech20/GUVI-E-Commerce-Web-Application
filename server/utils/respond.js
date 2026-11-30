// Consistent API envelope: { success, message?, data?, pagination? }
exports.ok = (res, data, extra = {}, status = 200) =>
  res.status(status).json({ success: true, data, ...extra });
exports.created = (res, data, extra = {}) => exports.ok(res, data, extra, 201);
exports.paginationMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
  hasNext: page * limit < total,
  hasPrev: page > 1,
});
