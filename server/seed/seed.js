/* Seeds a fresh database. Usage: npm run seed   (add -- --destroy to only wipe data) */
const mongoose = require('mongoose');
const config = require('../config/env');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const { slugify } = require('../utils/helpers');
const data = require('./data');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@kadai.test';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@12345';
const DEMO_PASSWORD = 'Shopper@123';

async function run() {
  if (config.isProd && !process.argv.includes('--force')) {
    throw new Error('Refusing to wipe a production database. Re-run with --force if you really mean it.');
  }
  await connectDB();
  await Promise.all([User, Category, Product, Coupon, Review, Order, Cart].map((m) => m.deleteMany({})));
  if (process.argv.includes('--destroy')) {
    console.log('All data removed.');
    return;
  }

  const cats = await Category.insertMany(data.categories.map((c) => ({ name: c.name, slug: slugify(c.name), description: c.description })));
  const catId = Object.fromEntries(cats.map((c) => [c.name, c._id]));

  // Product.create (not insertMany) so the finalPrice hook runs.
  const products = [];
  for (const p of data.products) {
    const slug = slugify(p.name);
    products.push(
      await Product.create({
        name: p.name, slug, description: p.description, price: p.price, discountPrice: p.discountPrice,
        category: catId[p.category], brand: p.brand, stock: p.stock, sku: p.sku, tags: p.tags, sold: p.sold,
        isFeatured: p.featured,
        images: [1, 2, 3].map((n) => `/products/${data.slugOf(p.name)}-${n}.svg`),
      })
    );
  }

  await User.create({ name: 'Store Admin', email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin', phone: '9876500000' });
  const shoppers = [];
  for (const [name, email] of [['Priya Raman', 'priya@kadai.test'], ['Arjun Mehta', 'arjun@kadai.test'], ['Sana Iqbal', 'sana@kadai.test'], ['Karthik S', 'karthik@kadai.test']]) {
    shoppers.push(await User.create({ name, email, password: DEMO_PASSWORD, phone: '9876511111' }));
  }
  await User.create({ name: 'Demo Shopper', email: 'demo@kadai.test', password: DEMO_PASSWORD, phone: '9876522222' });

  await Coupon.insertMany(data.coupons);

  // Deterministic sample reviews on the first 16 products (ratings are computed from these).
  for (let i = 0; i < 16; i += 1) {
    const count = 2 + (i % 3);
    for (let j = 0; j < count; j += 1) {
      const [rating, title, comment] = data.reviewTemplates[(i + j) % data.reviewTemplates.length];
      await Review.create({ product: products[i]._id, user: shoppers[j]._id, rating, title, comment });
    }
    await Review.recalculate(products[i]._id);
  }

  console.log(`Seeded ${cats.length} categories, ${products.length} products, ${shoppers.length + 2} users, ${data.coupons.length} coupons.`);
  console.log(`Admin login:  ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}   (demo credentials, change them for any real deployment)`);
  console.log(`Shopper login: demo@kadai.test / ${DEMO_PASSWORD}`);
}

run()
  .catch((err) => { console.error('Seed failed:', err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
