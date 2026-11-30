module.exports = {
  CURRENCY: 'INR',
  TAX_RATE: 0.18, // GST, applied to the discounted subtotal (prices are tax-exclusive)
  SHIPPING_FEE: 79,
  FREE_SHIPPING_THRESHOLD: 999, // free shipping when the taxable amount reaches this value
  MAX_QTY_PER_ITEM: 10,
  ORDER_STATUSES: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
  // Which status an order may move to next (admin). Customers can only cancel.
  STATUS_TRANSITIONS: {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['processing', 'cancelled'],
    processing: ['shipped', 'cancelled'],
    shipped: ['delivered'],
    delivered: [],
    cancelled: [],
  },
  CUSTOMER_CANCELLABLE: ['pending', 'confirmed'],
  PAYMENT_METHODS: ['cod', 'demo_card'],
};
