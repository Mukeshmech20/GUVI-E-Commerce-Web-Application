const path = require('path');

// Looks for server/.env first, then the project-root .env (first value found wins).
require('dotenv').config({ path: [path.join(__dirname, '..', '.env'), path.join(__dirname, '..', '..', '.env')], quiet: true });

const env = process.env.NODE_ENV || 'development';
const isProd = env === 'production';

if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET must be set to a random string of at least 32 characters in production.');
}
if (isProd && !process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI must be set in production.');
}

module.exports = {
  env,
  isProd,
  isTest: env === 'test',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce',
  // The fallback secret is only usable outside production.
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me-dev-only-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieMaxAgeMs: (Number(process.env.COOKIE_DAYS) || 7) * 24 * 60 * 60 * 1000,
  // 'none' is required when the client and API are on different sites (e.g. Vercel + Render).
  cookieSameSite: process.env.COOKIE_SAMESITE || (isProd ? 'none' : 'lax'),
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.EMAIL_FROM || 'Kadai <no-reply@kadai.example>',
  },
};
