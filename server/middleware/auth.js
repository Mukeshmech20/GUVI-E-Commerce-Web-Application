const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const COOKIE_NAME = 'token';

const cookieOptions = () => ({
  httpOnly: true, // not readable from JavaScript, which blunts XSS token theft
  secure: config.isProd, // HTTPS only in production
  sameSite: config.cookieSameSite,
  maxAge: config.cookieMaxAgeMs,
  path: '/',
});

const signToken = (userId) => jwt.sign({ id: userId }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

const sendToken = (res, user) => {
  res.cookie(COOKIE_NAME, signToken(user._id), cookieOptions());
};

const clearToken = (res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE_NAME, opts);
};

function extractToken(req) {
  if (req.cookies && req.cookies[COOKIE_NAME]) return req.cookies[COOKIE_NAME];
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.slice(7);
  return null;
}

async function resolveUser(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw ApiError.unauthorized('Your session has expired. Please log in again.');
  }
  const user = await User.findById(payload.id).select('+passwordChangedAt');
  if (!user) throw ApiError.unauthorized('Your account could not be found. Please log in again.');
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');
  if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime()) {
    throw ApiError.unauthorized('Your password was changed. Please log in again.');
  }
  return user;
}

/** Requires a valid login. */
const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) throw ApiError.unauthorized();
  req.user = await resolveUser(token);
  next();
});

/** Attaches req.user when a valid session exists, but never rejects. */
const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (token) {
    try { req.user = await resolveUser(token); } catch { /* treat as guest */ }
  }
  next();
});

const restrictTo = (...roles) => (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roles.includes(req.user.role)) return next(ApiError.forbidden('Admin access is required'));
  next();
};

module.exports = { protect, optionalAuth, restrictTo, sendToken, clearToken, signToken, COOKIE_NAME };
