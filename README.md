# Kadai: Full-Stack E-Commerce Web Application

A complete MERN-stack online store built for the **GUVI Full Stack Engineering** course.
Shoppers can browse and search products, keep a cart, register and log in, check out and track orders.
Admins get a protected dashboard to manage products, categories, orders, users and coupons.
The React frontend and the Node/Express backend talk only through a REST API, and all data lives in MongoDB.

> **Demo store.** Payments are simulated. No card details are ever collected or stored, and nothing is shipped.

![Home page](docs/screenshots/01-home.png)

## Contents

1. [Objectives](#objectives) · 2. [Features](#features) · 3. [Tech stack](#tech-stack) · 4. [Architecture](#architecture) · 5. [Folder structure](#folder-structure)
6. [Setup](#setup-from-zero-to-running) · 7. [Environment variables](#environment-variables) · 8. [Admin setup](#admin-setup) · 9. [Authentication](#how-authentication-works)
10. [API](#api-overview) · 11. [Testing](#testing) · 12. [Screenshots](#screenshots) · 13. [Deployment](#deployment) · 14. [Known limitations](#known-limitations)

## Objectives

Deliver the official brief: *"a full-stack application with product listing, cart functionality, authentication, and order management, connecting frontend and backend using REST APIs"*, using React, Node.js, HTML, CSS and MongoDB, to a production-style standard (validation, security, tests, documentation).

## Features

**Shopping**
- Home page with hero, categories, featured products, best sellers and new arrivals
- Product listing with **server-side** search, category filter, price range, in-stock filter, sorting (price, rating, popularity, newest) and pagination
- Search suggestions as you type (keyboard accessible)
- Product page with image gallery, discount, stock status, quantity selector, related products, recently viewed, reviews and ratings
- Wishlist, product reviews (one per shopper, with *verified purchase* badge), loading skeletons, empty and error states, toast notifications, confirmation dialogs, image fallback, back-to-top button, error boundary

**Cart and checkout**
- Guest cart (saved in the browser) that is **merged into the account cart on login**; logged-in carts are stored in MongoDB and survive refreshes and devices
- Stock-aware quantity limits, coupons, shipping (free over ₹999, otherwise ₹79) and 18% GST
- Checkout with saved addresses, validation, demo payment, **duplicate-submission protection** and a confirmation page

**Orders**
- My Orders (filter and pagination), order details, status timeline, customer cancellation while *pending/confirmed* (stock is restored)
- Admin status workflow: Pending → Confirmed → Processing → Shipped → Delivered (or Cancelled)

**Account**
- Register, login, logout, forgot/reset password (single-use hashed token), change password, edit profile, manage shipping addresses, order history

**Admin dashboard** (role protected)
- Overview: products, orders, customers, revenue, 7-day revenue chart, orders by status, low stock, top sellers
- Products: add, edit, delete, search, filter · Categories · Orders (update status) · Users (role, activate/deactivate) · Coupons

**Quality**
- Responsive from phones to desktops, accessible forms (labels, errors announced, focus handling, skip link, keyboard-friendly menus), design tokens in CSS variables, reduced-motion support

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Axios, Context API, plain CSS (design tokens) |
| Backend | Node.js, Express 4, REST |
| Database | MongoDB with Mongoose |
| Security | bcryptjs, JWT in an HttpOnly cookie, Helmet, CORS allow-list, express-rate-limit, express-mongo-sanitize, express-validator |
| Testing | Jest + Supertest (backend, real MongoDB), Vitest + Testing Library (frontend) |

## Architecture

```
┌──────────────┐   HTTPS / JSON    ┌──────────────────────────┐        ┌───────────┐
│ React (Vite) │ ───────────────▶  │ Express REST API         │ ─────▶ │ MongoDB   │
│ client/      │ ◀───────────────  │ routes → validators →    │ ◀───── │ (Mongoose)│
└──────────────┘  cookie session   │ controllers → services   │        └───────────┘
                                   └──────────────────────────┘
```

- **routes** declare endpoints and attach validators and auth middleware; **controllers** handle one request each; **services** hold business rules (pricing, stock reservation, cancellation) so they are testable on their own; **models** define schemas, indexes and validation.
- **Security decisions you may be asked about**
  - The browser never holds the JWT in JavaScript-readable storage. It lives in an `HttpOnly` cookie (`Secure` in production, `SameSite` configurable).
  - Prices and totals are **always recomputed on the server** from the database; orders are built from the server-side cart.
  - Stock is reserved with conditional atomic updates. MongoDB transactions need a replica set, so this approach works on any deployment. See [Known limitations](#known-limitations).
  - Customers cannot read other customers' orders (they receive 404), cannot set their own role at sign-up, and cannot reach `/api/admin/*`.

## Folder structure

```
ecommerce-web-application/
├── client/                     React app (Vite)
│   ├── public/                 favicon, placeholder, generated product images (SVG)
│   └── src/
│       ├── components/         ProductCard, SearchBox, Pagination, Rating, OrderTimeline, route guards…
│       ├── context/            Auth, Cart, Wishlist, Toast, Confirm providers
│       ├── hooks/ layouts/ pages/ (pages/admin/) services/ (API client) styles/ utils/
│       └── __tests__/          Vitest tests
├── server/
│   ├── config/                 env, database, constants (tax, shipping, statuses)
│   ├── controllers/ middleware/ models/ routes/ services/ utils/
│   ├── seed/                   sample data, seed script, create-admin, image generator
│   ├── tests/                  Jest tests (pricing unit tests + full API integration tests)
│   ├── app.js                  Express app (used by tests)
│   └── server.js               starts the HTTP server
├── docs/                       API.md and screenshots
├── .env.example                all environment variables, documented
├── .gitignore
├── package.json                root scripts (install:all, dev, seed, test, build)
└── README.md
```

## Setup: from zero to running

**Prerequisites:** Node.js 18+ (developed on 22) and MongoDB, either installed locally or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
# 1. Install everything (root, server and client)
npm run install:all

# 2. Create your environment file
cp .env.example .env          # Windows: copy .env.example .env
#    then edit .env: set MONGODB_URI and a long random JWT_SECRET (see below)

# 3. Load sample data (8 categories, 24 products, coupons, demo users, reviews)
npm run seed

# 4. Start API (http://localhost:5000) and web app (http://localhost:5173) together
npm run dev
```

Open **http://localhost:5173**.

Or start them separately: `npm run dev:server` and `npm run dev:client`.

**MongoDB options**
- *Local:* install MongoDB Community Server and keep `MONGODB_URI=mongodb://127.0.0.1:27017/ecommerce`.
- *Atlas:* create a free cluster, add a database user, allow your IP under *Network Access*, copy the connection string into `MONGODB_URI` (replace `<password>`), and keep `/ecommerce` as the database name.

**Seed accounts** (printed by `npm run seed`; demo credentials only)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@kadai.test` | `Admin@12345` |
| Customer | `demo@kadai.test` | `Shopper@123` |

`npm run seed` **wipes** the collections it fills. It refuses to run when `NODE_ENV=production` unless you pass `--force`.

## Environment variables

Everything is documented in [`.env.example`](.env.example). The server reads `server/.env` first, then the project-root `.env`.

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes in production | 32+ random characters. Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `PORT` | no (5000) | API port |
| `NODE_ENV` | no | `development`, `test` or `production` |
| `CLIENT_URL` | yes in production | Allowed CORS origin(s), comma separated; also used in password-reset links |
| `COOKIE_SAMESITE` | no | `lax` (default in dev) or `none` (default in production, needed when client and API are on different domains) |
| `JWT_EXPIRES_IN`, `COOKIE_DAYS` | no | Session length (default 7 days) |
| `SMTP_HOST/PORT/USER/PASS`, `EMAIL_FROM` | optional | Sends password-reset emails. Without them, the reset link is shown on screen **in development only** |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | optional | Credentials used by the seed script and `create-admin` |
| `SERVE_CLIENT` | optional | `true` lets the API also serve the built React app |
| `VITE_API_URL` (in `client/.env`) | production | Full API URL when the client is hosted separately, e.g. `https://my-api.onrender.com/api` |

**Never commit `.env`**: it is listed in `.gitignore`.

## Admin setup

- For development, `npm run seed` creates the admin shown above.
- For a real deployment, create your own admin and do not use the demo password:

```bash
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='A-Strong#Pass1' npm run create-admin --prefix server
```

It creates the user, or promotes and re-passwords an existing one. Public sign-up can only ever create customers. Admins can promote other users in **Admin → Users**.

## How authentication works

1. `POST /api/auth/login` verifies the password (bcrypt, cost 12) and sets a signed JWT in an **HttpOnly** cookie.
2. Every request goes through `protect` middleware, which verifies the token, loads the user, rejects deactivated accounts and tokens issued before the last password change.
3. `restrictTo('admin')` guards all admin routes. The React app also hides admin screens from non-admins, but the **server is the real gate**.
4. Logout clears the cookie. Login, register and password-reset endpoints are rate limited.

## API overview

Full reference with request bodies, rules and status codes: **[docs/API.md](docs/API.md)**.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register` · `/auth/login` · `/auth/logout` · `GET /auth/me` · `PUT /auth/profile` · `PUT /auth/password` · `POST /auth/forgot-password` · `/auth/reset-password/:token` |
| Products | `GET /products` (search, filter, sort, paginate) · `GET /products/:idOrSlug` · `/products/:id/related` · `/products/suggestions` · `POST/PUT/DELETE /products` (admin) |
| Categories | `GET /categories` · `POST/PUT/DELETE` (admin) |
| Cart | `GET /cart` · `POST /cart/items` · `PUT/DELETE /cart/items/:productId` · `DELETE /cart` · `POST /cart/merge` |
| Orders | `POST /orders/quote` · `POST /orders` · `GET /orders` · `GET /orders/:id` · `PUT /orders/:id/cancel` · admin: `GET /orders/admin/all` · `PUT /orders/:id/status` |
| Reviews / wishlist / addresses | `GET/POST /products/:id/reviews` · `/wishlist` · `/users/addresses` |
| Admin | `GET /admin/stats` · `/admin/users` · `/admin/coupons` |

## Testing

```bash
npm test               # server + client
npm run test:server    # Jest + Supertest
npm run test:client    # Vitest
```

- **Backend:** `server/tests/pricing.test.js` (pure unit tests) and `api.integration.test.js` (full journeys against a **real MongoDB**, no mocks). It uses `TEST_MONGODB_URI` or `mongodb://127.0.0.1:27017/ecommerce_test`, and **drops that database**. MongoDB must be running. For unit tests only: `npm run test:unit --prefix server`.
- **Frontend:** utilities, shared components, guest-cart logic (stock limits, persistence), login form validation, product card states and route guards.

The integration suite covers registration and login (including NoSQL-injection payloads and role injection), search/filter/sort/pagination, cart rules, price tampering, coupon limits, order placement, duplicate submissions, cancellation and stock restoration, concurrent checkout of the last unit, authorization (401/403/404) and admin product/order/user/coupon management.

## Screenshots

| | |
|---|---|
| ![Products](docs/screenshots/02-products.png) **Product listing** (server-side filters) | ![Product](docs/screenshots/03-product-details.png) **Product details** |
| ![Cart](docs/screenshots/04-cart.png) **Cart with coupon** | ![Checkout](docs/screenshots/05-checkout.png) **Checkout** |
| ![Orders](docs/screenshots/06-my-orders.png) **My orders** | ![Order](docs/screenshots/07-order-details.png) **Order tracking timeline** |
| ![Dashboard](docs/screenshots/08-admin-dashboard.png) **Admin dashboard** | ![Admin products](docs/screenshots/09-admin-products.png) **Admin products** |
| ![Admin orders](docs/screenshots/10-admin-orders.png) **Admin orders** | ![Mobile](docs/screenshots/11-mobile-home.png) **Mobile** |

## Deployment

Pick one. None of this has been deployed from this repository yet, so verify each step with your own accounts.

**Option A: one service (simplest).** Build the client and let the API serve it.
1. Create a MongoDB Atlas cluster.
2. On a Node host (e.g. Render): build command `npm run install:all && npm run build`, start command `npm start`.
3. Set env vars: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `SERVE_CLIENT=true`, `CLIENT_URL=https://<your-service-url>`, `COOKIE_SAMESITE=lax`.
4. Seed once from your computer by pointing `MONGODB_URI` at Atlas and running `npm run seed -- --force --prefix server`, then create your own admin with `create-admin`.

**Option B: separate hosts.** API on Render/Railway, client on Vercel/Netlify.
- API env: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=https://<client-domain>` (exact origin, no trailing slash), `COOKIE_SAMESITE=none`.
- Client env: `VITE_API_URL=https://<api-domain>/api`. Build `npm run build` in `client/`, publish `client/dist`, and add a rewrite of all paths to `/index.html` for React Router.
- Cross-domain cookies depend on browser third-party-cookie policy. Option A avoids that entirely.

## Known limitations

- **Payments are simulated** by design (no gateway). Orders show "Demo" labels.
- **No MongoDB transactions.** Stock reservation uses conditional atomic updates with a compensating rollback, which is safe for concurrent shoppers but is not a single atomic multi-document commit. If the process crashed in the middle of an order, stock could remain reserved. On a replica set/Atlas you could wrap `services/orderService.js` in a transaction.
- **Password-reset email** needs SMTP credentials; without them the link is only shown in development.
- **Product images** in the seed data are generated SVG illustrations (`npm run images --prefix server` regenerates them). Admins can use any image URL. There is no file-upload feature.
- Shipping is a flat rule (₹79, free over ₹999) and tax is a flat 18% GST; there is no per-region logic.
- No automated browser (end-to-end) test suite is included in the repo; the browser journey was exercised manually with Playwright during development.
