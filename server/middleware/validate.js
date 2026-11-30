const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

module.exports = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = {};
  result.array().forEach((e) => { if (!errors[e.path]) errors[e.path] = e.msg; });
  const first = Object.values(errors)[0];
  next(ApiError.badRequest(first, errors));
};
