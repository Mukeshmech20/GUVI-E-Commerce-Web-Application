const rateLimit = require('express-rate-limit');
const config = require('../config/env');

const make = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.isTest,
    message: { success: false, message },
  });

exports.apiLimiter = make(15 * 60 * 1000, 600, 'Too many requests. Please slow down and try again shortly.');
exports.authLimiter = make(15 * 60 * 1000, 20, 'Too many attempts. Please wait 15 minutes and try again.');
