/**
 * End-to-end API tests against a REAL MongoDB (no mocks).
 * Uses TEST_MONGODB_URI or mongodb://127.0.0.1:27017/ecommerce_test and DROPS that database first.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-test-secret';

const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');

const URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce_test';
const address = { fullName: 'Test Buyer', phone: '9876543210', line1: '12 Lake View Road', city: 'Chennai', state: 'Tamil Nadu', postalCode: '600043' };

let cat; let cheap; let pricey; let lastOne; let admin;
const loginAs = async (email, password) => {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  return agent;
};
const signup = async (email) => {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ name: 'Test User', email, password: 'Passw0rdX' });
  expect(res.status).toBe(201);
  return agent;
};

beforeAll(async () => {
  await mongoose.connect(URI, { serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.dropDatabase();
  await Promise.all([User, Category, Product, Coupon].map((m) => m.syncIndexes()));
  cat = await Category.create({ name: 'Gadgets', slug: 'gadgets' });
  const other = await Category.create({ name: 'Books', slug: 'books' });
  cheap = await Product.create({ name: 'Cheap Cable', slug: 'cheap-cable', description: 'A cheap USB cable for tests', price: 300, category: cat._id, images: ['/a.svg'], stock: 20, sku: 'T-001', rating: 3 });
  pricey = await Product.create({ name: 'Pricey Gizmo', slug: 'pricey-gizmo', description: 'A pricey gadget for tests', price: 2000, discountPrice: 1500, category: cat._id, images: ['/b.svg'], stock: 5, sku: 'T-002', rating: 5, brand: 'Acme' });
  lastOne = await Product.create({ name: 'Last Unit Lamp', slug: 'last-unit-lamp', description: 'Only one remains in stock', price: 1200, category: other._id, images: ['/c.svg'], stock: 1, sku: 'T-003' });
  await Coupon.create({ code: 'SAVE10', discountType: 'percent', discountValue: 10, minOrderAmount: 500 });
  await Coupon.create({ code: 'ONCE', discountType: 'fixed', discountValue: 100, usageLimit: 1 });
  admin = await User.create({ name: 'Admin', email: 'admin@test.dev', password: 'AdminPass1', role: 'admin' });
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

describe('health & errors', () => {
  it('reports DB status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body.data).toMatchObject({ status: 'ok', db: 'connected' });
  });
  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
  it('returns 400 for malformed JSON', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });
});

describe('authentication', () => {
  it('rejects invalid registration input with field errors', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'nope', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('email');
    expect(res.body.errors).toHaveProperty('password');
  });
  it('registers, sets an HttpOnly cookie, hides the password and ignores role injection', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Eve Hacker', email: 'eve@test.dev', password: 'Passw0rdX', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('user');
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.headers['set-cookie'][0]).toMatch(/token=.*HttpOnly/i);
    const stored = await User.findOne({ email: 'eve@test.dev' }).select('+password');
    expect(stored.password).not.toBe('Passw0rdX');
    expect(stored.password).toMatch(/^\$2[aby]\$/);
  });
  it('rejects duplicate emails with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Eve Again', email: 'EVE@test.dev', password: 'Passw0rdX' });
    expect(res.status).toBe(409);
  });
  it('rejects wrong password and NoSQL-injection payloads', async () => {
    expect((await request(app).post('/api/auth/login').send({ email: 'eve@test.dev', password: 'wrongpass1' })).status).toBe(401);
    expect((await request(app).post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } })).status).toBe(400);
  });
  it('serves /me only to logged-in users and logout clears access', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    const agent = await loginAs('eve@test.dev', 'Passw0rdX');
    expect((await agent.get('/api/auth/me')).body.data.user.email).toBe('eve@test.dev');
    await agent.post('/api/auth/logout');
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
  it('updates the profile', async () => {
    const agent = await loginAs('eve@test.dev', 'Passw0rdX');
    const res = await agent.put('/api/auth/profile').send({ name: 'Eve Updated', phone: '9876500001' });
    expect(res.body.data.user).toMatchObject({ name: 'Eve Updated', phone: '9876500001' });
    expect((await agent.put('/api/auth/profile').send({ phone: '123' })).status).toBe(400);
  });
  it('runs the forgot/reset password flow with a hashed single-use token', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'eve@test.dev' });
    expect(res.status).toBe(200);
    const token = res.body.devResetLink.split('/').pop();
    const stored = await User.findOne({ email: 'eve@test.dev' }).select('+passwordResetToken');
    expect(stored.passwordResetToken).not.toBe(token);
    expect((await request(app).post(`/api/auth/reset-password/${token}`).send({ password: 'NewPassw0rd' })).status).toBe(200);
    expect((await request(app).post(`/api/auth/reset-password/${token}`).send({ password: 'Another1Pass' })).status).toBe(400);
    expect((await request(app).post('/api/auth/login').send({ email: 'eve@test.dev', password: 'NewPassw0rd' })).status).toBe(200);
  });
  it('does not reveal whether an email is registered', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'ghost@test.dev' });
    expect(res.status).toBe(200);
    expect(res.body.devResetLink).toBeUndefined();
  });
});

describe('products: search, filter, sort, pagination (server side)', () => {
  it('lists with pagination metadata', async () => {
    const res = await request(app).get('/api/products?limit=2&page=1');
    expect(res.body.data.products).toHaveLength(2);
    expect(res.body.pagination).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2, hasNext: true });
  });
  it('searches by text', async () => {
    const res = await request(app).get('/api/products?q=gizmo');
    expect(res.body.data.products.map((p) => p.slug)).toEqual(['pricey-gizmo']);
  });
  it('treats regex characters in search literally', async () => {
    const res = await request(app).get('/api/products?q=.*');
    expect(res.status).toBe(200);
    expect(res.body.data.products).toHaveLength(0);
  });
  it('filters by category and by effective price (discount aware)', async () => {
    expect((await request(app).get('/api/products?category=books')).body.data.products).toHaveLength(1);
    const res = await request(app).get('/api/products?minPrice=1400&maxPrice=1600');
    expect(res.body.data.products.map((p) => p.slug)).toEqual(['pricey-gizmo']); // 1500 sale price, not 2000
  });
  it('sorts by price and rating', async () => {
    const asc = await request(app).get('/api/products?sort=price_asc');
    expect(asc.body.data.products.map((p) => p.finalPrice)).toEqual([300, 1200, 1500]);
    const desc = await request(app).get('/api/products?sort=price_desc');
    expect(desc.body.data.products[0].slug).toBe('pricey-gizmo');
    const rated = await request(app).get('/api/products?sort=rating');
    expect(rated.body.data.products[0].slug).toBe('pricey-gizmo');
  });
  it('gets by slug and id, 404s unknown, suggests, and finds related', async () => {
    expect((await request(app).get('/api/products/pricey-gizmo')).body.data.product.discountPercent).toBe(25);
    expect((await request(app).get(`/api/products/${cheap._id}`)).body.data.product.name).toBe('Cheap Cable');
    expect((await request(app).get('/api/products/does-not-exist')).status).toBe(404);
    expect((await request(app).get('/api/products/suggestions?q=gi')).body.data.suggestions).toHaveLength(1);
    expect((await request(app).get(`/api/products/${cheap._id}/related`)).body.data.products.map((p) => p.slug)).toEqual(['pricey-gizmo']);
  });
});

describe('cart', () => {
  it('requires login', async () => expect((await request(app).get('/api/cart')).status).toBe(401));
  it('adds, increments, updates, enforces stock, removes and clears', async () => {
    const a = await signup('cart@test.dev');
    expect((await a.post('/api/cart/items').send({ productId: cheap._id, quantity: 2 })).body.data.itemCount).toBe(2);
    expect((await a.post('/api/cart/items').send({ productId: cheap._id })).body.data.itemCount).toBe(3);
    expect((await a.put(`/api/cart/items/${cheap._id}`).send({ quantity: 5 })).body.data.items[0].quantity).toBe(5);
    const over = await a.put(`/api/cart/items/${pricey._id}`).send({ quantity: 2 });
    expect(over.status).toBe(404); // not in cart yet
    await a.post('/api/cart/items').send({ productId: pricey._id, quantity: 5 });
    const tooMany = await a.post('/api/cart/items').send({ productId: pricey._id, quantity: 1 });
    expect(tooMany.status).toBe(400);
    expect(tooMany.body.message).toMatch(/Only 5/);
    expect((await a.put(`/api/cart/items/${cheap._id}`).send({ quantity: 0 })).status).toBe(400);
    expect((await a.delete(`/api/cart/items/${cheap._id}`)).body.data.items).toHaveLength(1);
    expect((await a.delete('/api/cart')).body.data.itemCount).toBe(0);
  });
  it('persists across sessions and merges a guest cart without exceeding stock', async () => {
    const a = await signup('merge@test.dev');
    await a.post('/api/cart/items').send({ productId: pricey._id, quantity: 4 });
    const res = await a.post('/api/cart/merge').send({ items: [{ productId: pricey._id, quantity: 3 }, { productId: cheap._id, quantity: 1 }] });
    const byId = Object.fromEntries(res.body.data.items.map((i) => [i.product.slug, i.quantity]));
    expect(byId).toEqual({ 'pricey-gizmo': 5, 'cheap-cable': 1 });
    const again = await loginAs('merge@test.dev', 'Passw0rdX');
    expect((await again.get('/api/cart')).body.data.itemCount).toBe(6);
  });
});

describe('quote (server-calculated prices)', () => {
  it('ignores client-supplied prices and applies a valid coupon', async () => {
    const res = await request(app).post('/api/orders/quote').send({ items: [{ productId: pricey._id, quantity: 1, price: 1, unitPrice: 1 }], couponCode: 'save10' });
    const p = res.body.data.pricing;
    expect(p.subtotal).toBe(1500);
    expect(p.couponDiscount).toBe(150);
    expect(p.tax).toBe(243); // (1500-150)*0.18
    expect(p.shipping).toBe(0);
    expect(p.total).toBe(1593);
  });
  it('reports a bad coupon without failing the quote', async () => {
    const res = await request(app).post('/api/orders/quote').send({ items: [{ productId: cheap._id, quantity: 1 }], couponCode: 'SAVE10' });
    expect(res.status).toBe(200);
    expect(res.body.data.couponError).toMatch(/500/);
    expect(res.body.data.pricing.couponDiscount).toBe(0);
    const fake = await request(app).post('/api/orders/quote').send({ items: [{ productId: cheap._id, quantity: 1 }], couponCode: 'NOPE' });
    expect(fake.body.data.couponError).toMatch(/not valid/);
  });
  it('clamps quantity to available stock', async () => {
    const res = await request(app).post('/api/orders/quote').send({ items: [{ productId: pricey._id, quantity: 9 }] });
    expect(res.body.data.pricing.subtotal).toBe(7500);
    expect(res.body.data.issues[0].message).toMatch(/reduced to 5/);
  });
});

describe('checkout and orders', () => {
  let buyer; let order;
  it('rejects empty carts and invalid addresses', async () => {
    buyer = await signup('buyer@test.dev');
    const base = { paymentMethod: 'cod', contactPhone: '9876543210', shippingAddress: address, idempotencyKey: 'key-empty-0001' };
    expect((await buyer.post('/api/orders').send(base)).body.message).toMatch(/empty/i);
    await buyer.post('/api/cart/items').send({ productId: cheap._id, quantity: 2 });
    const bad = await buyer.post('/api/orders').send({ ...base, shippingAddress: { ...address, postalCode: '12' } });
    expect(bad.status).toBe(400);
    expect(bad.body.errors['shippingAddress.postalCode']).toMatch(/PIN/);
    expect((await buyer.post('/api/orders').send({ ...base, paymentMethod: 'bitcoin' })).status).toBe(400);
  });
  it('places an order using server prices, reduces stock, clears the cart', async () => {
    await buyer.post('/api/cart/items').send({ productId: pricey._id, quantity: 1 });
    const res = await buyer.post('/api/orders').send({
      paymentMethod: 'demo_card', contactPhone: '9876543210', shippingAddress: address, couponCode: 'SAVE10', idempotencyKey: 'key-journey-0001',
      items: [{ productId: pricey._id, quantity: 1, price: 1 }], total: 1, // tampering attempt: ignored
    });
    expect(res.status).toBe(201);
    order = res.body.data.order;
    expect(order.pricing.subtotal).toBe(2100); // 2*300 + 1500
    expect(order.pricing.couponDiscount).toBe(210);
    expect(order.pricing.total).toBe(Math.round((1890 + 1890 * 0.18) * 100) / 100);
    expect(order.payment).toMatchObject({ method: 'demo_card', status: 'paid', isDemo: true });
    expect(order.orderNumber).toMatch(/^KD-\d{8}-[A-F0-9]{6}$/);
    expect((await Product.findById(cheap._id)).stock).toBe(18);
    expect((await Product.findById(pricey._id)).stock).toBe(4);
    expect((await buyer.get('/api/cart')).body.data.itemCount).toBe(0);
  });
  it('does not create a duplicate order for a repeated submission', async () => {
    await buyer.post('/api/cart/items').send({ productId: cheap._id, quantity: 1 });
    const body = { paymentMethod: 'cod', contactPhone: '9876543210', shippingAddress: address, idempotencyKey: 'key-journey-0001' };
    const again = await buyer.post('/api/orders').send(body);
    expect(again.status).toBe(200);
    expect(again.body.data.duplicate).toBe(true);
    expect(again.body.data.order._id).toBe(order._id);
    expect((await Product.findById(cheap._id)).stock).toBe(18);
    await buyer.delete('/api/cart');
  });
  it('lists and shows orders, and hides them from other users', async () => {
    expect((await buyer.get('/api/orders')).body.pagination.total).toBe(1);
    expect((await buyer.get(`/api/orders/${order._id}`)).body.data.order.items).toHaveLength(2);
    const stranger = await signup('stranger@test.dev');
    expect((await stranger.get(`/api/orders/${order._id}`)).status).toBe(404);
    expect((await stranger.put(`/api/orders/${order._id}/cancel`).send({})).status).toBe(404);
    expect((await request(app).get(`/api/orders/${order._id}`)).status).toBe(401);
  });
  it('cancels once, restores stock, coupon use and marks payment refunded', async () => {
    const res = await buyer.put(`/api/orders/${order._id}/cancel`).send({ reason: 'Changed my mind' });
    expect(res.status).toBe(200);
    expect(res.body.data.order).toMatchObject({ status: 'cancelled' });
    expect(res.body.data.order.payment.status).toBe('refunded');
    expect((await Product.findById(cheap._id)).stock).toBe(20);
    expect((await Product.findById(pricey._id)).stock).toBe(5);
    expect((await buyer.put(`/api/orders/${order._id}/cancel`).send({})).status).toBe(400);
    expect((await Product.findById(cheap._id)).stock).toBe(20); // not restored twice
  });
  it('never oversells the last unit when two shoppers check out at once', async () => {
    const [u1, u2] = await Promise.all([signup('race1@test.dev'), signup('race2@test.dev')]);
    await Promise.all([u1, u2].map((u) => u.post('/api/cart/items').send({ productId: lastOne._id, quantity: 1 })));
    const body = (k) => ({ paymentMethod: 'cod', contactPhone: '9876543210', shippingAddress: address, idempotencyKey: k });
    const [r1, r2] = await Promise.all([u1.post('/api/orders').send(body('race-key-0001')), u2.post('/api/orders').send(body('race-key-0002'))]);
    expect([r1.status, r2.status].sort()).toEqual([201, 409]);
    expect((await Product.findById(lastOne._id)).stock).toBe(0);
  });
  it('enforces a coupon usage limit', async () => {
    const [u1, u2] = await Promise.all([signup('c1@test.dev'), signup('c2@test.dev')]);
    await Promise.all([u1, u2].map((u) => u.post('/api/cart/items').send({ productId: cheap._id, quantity: 1 })));
    const body = (k) => ({ paymentMethod: 'cod', contactPhone: '9876543210', shippingAddress: address, couponCode: 'ONCE', idempotencyKey: k });
    expect((await u1.post('/api/orders').send(body('coupon-key-0001'))).status).toBe(201);
    const second = await u2.post('/api/orders').send(body('coupon-key-0002'));
    expect(second.status).toBe(400);
    expect(second.body.message).toMatch(/usage limit/);
    expect((await Product.findById(cheap._id)).stock).toBe(19); // second attempt reserved nothing
  });
});

describe('wishlist, addresses and reviews', () => {
  it('manages the wishlist', async () => {
    const u = await signup('wish@test.dev');
    expect((await u.post(`/api/wishlist/${cheap._id}`)).body.data.ids).toEqual([String(cheap._id)]);
    await u.post(`/api/wishlist/${cheap._id}`);
    expect((await u.get('/api/wishlist')).body.data.products).toHaveLength(1);
    expect((await u.delete(`/api/wishlist/${cheap._id}`)).body.data.ids).toEqual([]);
  });
  it('manages saved addresses and keeps exactly one default', async () => {
    const u = await signup('addr@test.dev');
    await u.post('/api/users/addresses').send(address);
    const second = await u.post('/api/users/addresses').send({ ...address, line1: '9 Second St', isDefault: true });
    const list = second.body.data.addresses;
    expect(list.filter((a) => a.isDefault)).toHaveLength(1);
    expect(list.find((a) => a.line1 === '9 Second St').isDefault).toBe(true);
    const del = await u.delete(`/api/users/addresses/${list[1]._id}`);
    expect(del.body.data.addresses).toHaveLength(1);
    expect(del.body.data.addresses[0].isDefault).toBe(true);
    expect((await u.post('/api/users/addresses').send({ ...address, phone: '1' })).status).toBe(400);
  });
  it('lets a shopper review once (edits on repeat) and recalculates the rating', async () => {
    const u = await signup('rev@test.dev');
    expect((await u.post(`/api/products/${cheap._id}/reviews`).send({ rating: 6, comment: 'bad rating' })).status).toBe(400);
    expect((await u.post(`/api/products/${cheap._id}/reviews`).send({ rating: 5, comment: 'Great cable' })).status).toBe(201);
    expect((await u.post(`/api/products/${cheap._id}/reviews`).send({ rating: 3, comment: 'Okay on reflection' })).status).toBe(200);
    const p = (await request(app).get(`/api/products/${cheap._id}`)).body.data.product;
    expect(p).toMatchObject({ rating: 3, numReviews: 1 });
    expect((await request(app).get(`/api/products/${cheap._id}/reviews`)).body.data.reviews).toHaveLength(1);
  });
});

describe('admin authorization and management', () => {
  let adminAgent; let userAgent; let created; let orderId;
  beforeAll(async () => {
    adminAgent = await loginAs('admin@test.dev', 'AdminPass1');
    userAgent = await signup('plain@test.dev');
  });
  it('blocks guests (401) and normal users (403) from every admin route', async () => {
    const routes = [['get', '/api/admin/stats'], ['get', '/api/admin/users'], ['get', '/api/orders/admin/all'], ['post', '/api/products'], ['post', '/api/categories'], ['get', '/api/admin/coupons']];
    for (const [m, url] of routes) {
      expect((await request(app)[m](url)).status).toBe(401);
      expect((await userAgent[m](url).send({})).status).toBe(403);
    }
    expect((await userAgent.delete(`/api/products/${cheap._id}`)).status).toBe(403);
  });
  it('validates and creates a product, then edits and deletes it', async () => {
    const bad = await adminAgent.post('/api/products').send({ name: 'x', price: -5 });
    expect(bad.status).toBe(400);
    const payload = { name: 'Admin Widget', description: 'Created from the admin API test', price: 999, discountPrice: 799, category: String(cat._id), images: ['https://example.com/w.jpg'], stock: 10, sku: 'adm-001', brand: 'Acme', tags: ['widget'], isFeatured: true };
    const res = await adminAgent.post('/api/products').send(payload);
    expect(res.status).toBe(201);
    created = res.body.data.product;
    expect(created).toMatchObject({ slug: 'admin-widget', sku: 'ADM-001', finalPrice: 799 });
    expect((await adminAgent.post('/api/products').send(payload)).status).toBe(409); // duplicate SKU
    const upd = await adminAgent.put(`/api/products/${created._id}`).send({ price: 1200, discountPrice: null, stock: 3 });
    expect(upd.body.data.product).toMatchObject({ price: 1200, finalPrice: 1200, stock: 3 });
    expect((await adminAgent.put(`/api/products/${created._id}`).send({ discountPrice: 5000 })).status).toBe(400);
    expect((await adminAgent.delete(`/api/products/${created._id}`)).status).toBe(200);
    expect((await request(app).get(`/api/products/${created._id}`)).status).toBe(404);
  });
  it('manages categories and blocks deleting one that is in use', async () => {
    const c = await adminAgent.post('/api/categories').send({ name: 'Temp Cat' });
    expect(c.status).toBe(201);
    expect((await adminAgent.delete(`/api/categories/${cat._id}`)).status).toBe(409);
    expect((await adminAgent.delete(`/api/categories/${c.body.data.category._id}`)).status).toBe(200);
  });
  it('lists orders and enforces valid status transitions', async () => {
    const buyer = await signup('statusbuyer@test.dev');
    await buyer.post('/api/cart/items').send({ productId: cheap._id, quantity: 1 });
    const placed = await buyer.post('/api/orders').send({ paymentMethod: 'cod', contactPhone: '9876543210', shippingAddress: address, idempotencyKey: 'status-key-0001' });
    orderId = placed.body.data.order._id;
    expect((await adminAgent.get('/api/orders/admin/all?status=pending')).body.data.orders.length).toBeGreaterThan(0);
    expect((await adminAgent.put(`/api/orders/${orderId}/status`).send({ status: 'delivered' })).status).toBe(400); // cannot skip steps
    for (const s of ['confirmed', 'processing', 'shipped']) {
      expect((await adminAgent.put(`/api/orders/${orderId}/status`).send({ status: s })).body.data.order.status).toBe(s);
    }
    expect((await adminAgent.put(`/api/orders/${orderId}/cancel`).send({})).status).toBe(404); // admin cancels via status, not customer route
    expect((await buyer.put(`/api/orders/${orderId}/cancel`).send({})).status).toBe(400); // shipped orders cannot be cancelled by customer
    const delivered = await adminAgent.put(`/api/orders/${orderId}/status`).send({ status: 'delivered' });
    expect(delivered.body.data.order.payment.status).toBe('paid'); // COD is settled on delivery
    expect(delivered.body.data.order.statusHistory.map((h) => h.status)).toEqual(['pending', 'confirmed', 'processing', 'shipped', 'delivered']);
    expect((await adminAgent.put(`/api/orders/${orderId}/status`).send({ status: 'cancelled' })).status).toBe(400);
    expect((await userAgent.get(`/api/orders/${orderId}`)).status).toBe(404);
    expect((await adminAgent.get(`/api/orders/${orderId}`)).status).toBe(200);
  });
  it('admin cancellation restores stock', async () => {
    const buyer = await signup('admincancel@test.dev');
    const before = (await Product.findById(cheap._id)).stock;
    await buyer.post('/api/cart/items').send({ productId: cheap._id, quantity: 2 });
    const placed = await buyer.post('/api/orders').send({ paymentMethod: 'cod', contactPhone: '9876543210', shippingAddress: address, idempotencyKey: 'admincancel-0001' });
    expect((await Product.findById(cheap._id)).stock).toBe(before - 2);
    await adminAgent.put(`/api/orders/${placed.body.data.order._id}/status`).send({ status: 'cancelled', note: 'Out of delivery area' });
    expect((await Product.findById(cheap._id)).stock).toBe(before);
  });
  it('returns dashboard stats and manages users (not yourself)', async () => {
    const s = (await adminAgent.get('/api/admin/stats')).body.data;
    expect(s.totals.products).toBe(3);
    expect(s.totals.orders).toBeGreaterThan(0);
    expect(s.totals.revenue).toBeGreaterThan(0);
    expect(s.last7Days).toHaveLength(7);
    const users = (await adminAgent.get('/api/admin/users?q=plain')).body.data.users;
    expect(users).toHaveLength(1);
    const off = await adminAgent.put(`/api/admin/users/${users[0]._id}`).send({ isActive: false });
    expect(off.body.data.user.isActive).toBe(false);
    expect((await request(app).post('/api/auth/login').send({ email: 'plain@test.dev', password: 'Passw0rdX' })).status).toBe(403);
    const me = (await adminAgent.get('/api/auth/me')).body.data.user;
    expect((await adminAgent.put(`/api/admin/users/${me._id}`).send({ role: 'user' })).status).toBe(400);
  });
  it('manages coupons', async () => {
    const c = await adminAgent.post('/api/admin/coupons').send({ code: 'summer5', discountType: 'percent', discountValue: 5 });
    expect(c.status).toBe(201);
    expect(c.body.data.coupon.code).toBe('SUMMER5');
    expect((await adminAgent.put(`/api/admin/coupons/${c.body.data.coupon._id}`).send({ isActive: false })).body.data.coupon.isActive).toBe(false);
    expect((await adminAgent.post('/api/admin/coupons').send({ code: 'bad', discountType: 'percent', discountValue: 99 })).status).toBe(400);
    expect((await adminAgent.delete(`/api/admin/coupons/${c.body.data.coupon._id}`)).status).toBe(200);
  });
});
