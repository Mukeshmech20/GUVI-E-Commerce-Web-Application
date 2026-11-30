const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const mongoose = require('mongoose');
const config = require('./config/env');
const ApiError = require('./utils/ApiError');
const routes = require('./routes');
const { apiLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.disable('x-powered-by');
if (config.isProd) app.set('trust proxy', 1); // behind Render/Heroku-style proxies

app.use(
  helmet({
    // Applies when the API also serves the React app. Product images may come from any https URL an admin enters.
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", 'https:', "'unsafe-inline'"],
        fontSrc: ["'self'", 'https:', 'data:'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'self'"],
        upgradeInsecureRequests: config.isProd && process.env.FORCE_HTTPS === 'true' ? [] : null,
      },
    },
  })
);
const allowedOrigins = config.clientUrl.split(',').map((s) => s.trim().replace(/\/$/, ''));
const isLocalDevOrigin = (o) => !config.isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
app.use(
  cors({
    origin: (origin, cb) => {
      // No Origin header: same-origin navigation, curl, server-to-server. Otherwise it must be allow-listed.
      if (!origin || allowedOrigins.includes(origin) || isLocalDevOrigin(origin)) return cb(null, true);
      return cb(ApiError.forbidden('This origin is not allowed to call the API'));
    },
    credentials: true,
  })
);
if (!config.isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(mongoSanitize()); // strips $ and . operators from body/query/params (NoSQL injection)

app.get('/api/health', (req, res) =>
  res.json({ success: true, data: { status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', uptime: Math.round(process.uptime()) } })
);
app.use('/api', apiLimiter, routes);

// Optional single-host deployment: serve the built React app from this server (SERVE_CLIENT=true).
// The session cookie is then first-party, so no cross-site cookie settings are needed.
if (process.env.SERVE_CLIENT === 'true') {
  const dist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(dist, { maxAge: config.isProd ? '1h' : 0 }));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
