# Kadai REST API

Base URL: `http://localhost:5000/api` (development). All bodies are JSON.

## Conventions

**Success**

```json
{ "success": true, "data": { }, "message": "optional", "pagination": { "page": 1, "limit": 12, "total": 24, "totalPages": 2, "hasNext": true, "hasPrev": false } }
```

**Error**

```json
{ "success": false, "message": "Human readable reason", "errors": { "fieldName": "Field specific message" } }
```

| Status | Meaning |
|---|---|
| 200 / 201 | OK / created |
| 400 | Validation failed, or a business rule was broken (empty cart, bad coupon, invalid status change) |
| 401 | Not logged in, or the session expired |
| 403 | Logged in but not allowed (admin only, deactivated account, disallowed origin) |
| 404 | Not found (also returned for another user's order, so its existence is not revealed) |
| 409 | Conflict: duplicate email/SKU, item sold out during checkout, category still in use |
| 429 | Rate limit hit (auth endpoints: 20 requests / 15 min; whole API: 600 / 15 min) |
| 500 | Unexpected server error (details hidden in production) |

**Authentication.** `POST /auth/login` and `/auth/register` set an **HttpOnly** cookie named `token` (JWT, 7 days by default). Browsers send it automatically (`withCredentials: true`). For tools such as Postman you may send `Authorization: Bearer <token>` instead.

Legend: 🔓 public · 🔐 logged-in user · 🛡️ admin only

---

## Auth

| | Method & path | Body | Notes |
|---|---|---|---|
| 🔓 | `POST /auth/register` | `name, email, password, phone?` | Always creates a customer. Password: 8–72 chars, a letter and a number. 409 if the email exists. |
| 🔓 | `POST /auth/login` | `email, password` | Same 401 message for unknown email or wrong password. |
| 🔓 | `POST /auth/logout` | – | Clears the cookie. |
| 🔐 | `GET /auth/me` | – | Current user (never includes the password). |
| 🔐 | `PUT /auth/profile` | `name?, phone?` | |
| 🔐 | `PUT /auth/password` | `currentPassword, newPassword` | Invalidates older tokens. |
| 🔓 | `POST /auth/forgot-password` | `email` | Always answers 200. Emails a link if SMTP is configured; in development only, the link is returned as `devResetLink`. |
| 🔓 | `POST /auth/reset-password/:token` | `password` | Token is single-use, hashed in the database, expires in 30 minutes. |

## Products and categories

| | Method & path | Notes |
|---|---|---|
| 🔓 | `GET /products` | Query: `q`, `category` (slug), `minPrice`, `maxPrice` (on the *effective* sale price), `sort` = `newest` \| `popular` \| `rating` \| `price_asc` \| `price_desc` \| `name`, `featured=true`, `inStock=true`, `brand`, `page`, `limit` (max 60). |
| 🔓 | `GET /products/suggestions?q=` | Up to 6 name/brand matches for search-as-you-type. |
| 🔓 | `GET /products/by-ids?ids=a,b,c` | Fresh price/stock for guest-cart items. |
| 🔓 | `GET /products/:idOrSlug` | |
| 🔓 | `GET /products/:id/related` | Same category, best sellers first. |
| 🛡️ | `POST /products` | `name, description, price, discountPrice?, category, images[], stock, sku, brand?, tags?, isFeatured?`. Slug is generated and made unique. |
| 🛡️ | `PUT /products/:id` | Any subset of the fields above. `discountPrice: null` removes the discount. |
| 🛡️ | `DELETE /products/:id` | Also removes it from carts, wishlists and reviews. Past orders keep their own copy of the item. |
| 🔓 | `GET /categories` | Includes `productCount`. |
| 🛡️ | `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id` | Delete returns 409 while products use the category. |

## Reviews and wishlist

| | Method & path | Notes |
|---|---|---|
| 🔓 | `GET /products/:productId/reviews` | Paginated, newest first. |
| 🔐 | `POST /products/:productId/reviews` | `rating (1-5), comment, title?`. One review per user per product; posting again edits it (200 instead of 201). Rating and review count on the product are recalculated. |
| 🔐 | `DELETE /reviews/:id` | Author or admin. |
| 🔐 | `GET /wishlist`, `POST /wishlist/:productId`, `DELETE /wishlist/:productId` | Idempotent. |

## Saved addresses

| | Method & path | Body |
|---|---|---|
| 🔐 | `GET /users/addresses` | – |
| 🔐 | `POST /users/addresses` | `label?, fullName, phone, line1, line2?, city, state, postalCode, isDefault?` (max 8; exactly one default is kept) |
| 🔐 | `PUT /users/addresses/:id` | any subset |
| 🔐 | `DELETE /users/addresses/:id` | – |

## Cart (logged-in users; guests keep their cart in the browser and it is merged on login)

| | Method & path | Body | Notes |
|---|---|---|---|
| 🔐 | `GET /cart` | – | `{ items: [{ product, quantity }], itemCount }` |
| 🔐 | `POST /cart/items` | `productId, quantity?` | Adds to the existing quantity. 400 when stock (or the 10-per-item cap) would be exceeded. |
| 🔐 | `PUT /cart/items/:productId` | `quantity (1-10)` | Sets the quantity. |
| 🔐 | `DELETE /cart/items/:productId` | – | |
| 🔐 | `DELETE /cart` | – | Clears the cart. |
| 🔐 | `POST /cart/merge` | `items: [{ productId, quantity }]` | Combines a guest cart, clamping quantities to stock. |

## Orders

| | Method & path | Notes |
|---|---|---|
| 🔓 | `POST /orders/quote` | `{ items: [{ productId, quantity }], couponCode? }` → server-calculated `pricing`, `issues[]` and `couponError`. Used by the cart page. Client prices are ignored. |
| 🔐 | `POST /orders` | See below. |
| 🔐 | `GET /orders` | Own orders. Query: `status`, `page`, `limit`. |
| 🔐 | `GET /orders/:id` | Owner or admin; otherwise 404. |
| 🔐 | `PUT /orders/:id/cancel` | Owner only, while `pending` or `confirmed`. Restores stock and coupon use; a paid demo payment becomes `refunded`. |
| 🛡️ | `GET /orders/admin/all` | Query: `status`, `q` (order number), `page`, `limit`. |
| 🛡️ | `PUT /orders/:id/status` | `{ status, note? }`. Allowed moves: pending→confirmed/cancelled, confirmed→processing/cancelled, processing→shipped/cancelled, shipped→delivered. Delivering a COD order marks it paid. |

### `POST /orders`

```json
{
  "paymentMethod": "cod",
  "contactPhone": "9876543210",
  "addressId": "<saved address id>",
  "shippingAddress": { "fullName": "…", "phone": "…", "line1": "…", "line2": "", "city": "…", "state": "…", "postalCode": "600043" },
  "saveAddress": true,
  "couponCode": "WELCOME10",
  "idempotencyKey": "uuid generated by the client per checkout attempt"
}
```

Send **either** `addressId` **or** `shippingAddress`. `paymentMethod` is `cod` or `demo_card` (simulated: no card data is accepted or stored).

The order is built from the **server-side cart** and live product data. Then:

1. Totals are calculated by the server (`items`, `total` and similar fields sent by a client are ignored).
2. Coupon use is claimed atomically (usage limits hold under concurrency).
3. Stock is reserved with conditional updates (`stock >= quantity`), so two shoppers can never buy the same last unit. If any line fails, earlier lines are put back and the response is **409**.
4. The order is created; the cart is emptied.

Re-sending the same `idempotencyKey` returns the original order (`200`, `data.duplicate = true`) instead of creating another.

**Price calculation** (`server/services/pricingService.js`): `subtotal = Σ(sale price × qty)` → coupon discount (percent with optional cap, or fixed; never more than the subtotal) → **GST 18%** on the discounted amount → shipping **₹79**, free when the discounted amount is ₹999 or more → `total`.

## Admin

| | Method & path | Notes |
|---|---|---|
| 🛡️ | `GET /admin/stats` | Totals (products, orders, customers, revenue excluding cancelled orders, average order value), 7-day revenue, orders by status, low stock, top sellers, recent orders. |
| 🛡️ | `GET /admin/users` | Query: `q`, `role`, `page`, `limit`. |
| 🛡️ | `PUT /admin/users/:id` | `{ role?, isActive? }`. Admins cannot change themselves. Deactivated users cannot log in. |
| 🛡️ | `GET /admin/coupons`, `POST /admin/coupons`, `PUT /admin/coupons/:id`, `DELETE /admin/coupons/:id` | `code, discountType (percent\|fixed), discountValue, minOrderAmount?, maxDiscountAmount?, usageLimit?, expiresAt?, isActive?` |

## Health

`GET /health` → `{ "success": true, "data": { "status": "ok", "db": "connected", "uptime": 12 } }`
