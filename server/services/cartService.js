const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { MAX_QTY_PER_ITEM } = require('../config/constants');

const PRODUCT_FIELDS = 'name slug images price discountPrice finalPrice stock sku brand';

/** Max quantity a single line may reach for this product. */
const limitFor = (product) => Math.min(product.stock, MAX_QTY_PER_ITEM);

function assertQuantity(product, quantity) {
  if (product.stock <= 0) throw ApiError.badRequest(`${product.name} is out of stock`);
  if (quantity > limitFor(product)) {
    throw ApiError.badRequest(
      product.stock < MAX_QTY_PER_ITEM
        ? `Only ${product.stock} of ${product.name} left in stock`
        : `You can buy at most ${MAX_QTY_PER_ITEM} of ${product.name} per order`
    );
  }
}

async function getOrCreateCart(userId) {
  return (await Cart.findOne({ user: userId })) || Cart.create({ user: userId, items: [] });
}

/** Cart in API shape. Drops lines whose product no longer exists. */
async function serializeCart(cart) {
  await cart.populate('items.product', PRODUCT_FIELDS);
  const items = cart.items
    .filter((i) => i.product)
    .map((i) => ({ product: i.product.toJSON(), quantity: i.quantity }));
  return { items, itemCount: items.reduce((s, i) => s + i.quantity, 0) };
}

module.exports = { PRODUCT_FIELDS, limitFor, assertQuantity, getOrCreateCart, serializeCart, Product };
