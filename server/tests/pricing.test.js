process.env.NODE_ENV = 'test';
const { calculateTotals, couponDiscount } = require('../services/pricingService');

const line = (listPrice, unitPrice, quantity) => ({ listPrice, unitPrice, quantity });

describe('pricingService.calculateTotals', () => {
  it('returns zeros for an empty cart (no shipping charged)', () => {
    const t = calculateTotals([]);
    expect(t).toMatchObject({ subtotal: 0, tax: 0, shipping: 0, total: 0 });
  });

  it('adds 18% tax and flat shipping below the free-shipping threshold', () => {
    const t = calculateTotals([line(500, 500, 1)]);
    expect(t.subtotal).toBe(500);
    expect(t.tax).toBe(90);
    expect(t.shipping).toBe(79);
    expect(t.total).toBe(669);
    expect(t.amountToFreeShipping).toBe(499);
  });

  it('gives free shipping at or above the threshold', () => {
    const t = calculateTotals([line(999, 999, 1)]);
    expect(t.shipping).toBe(0);
    expect(t.amountToFreeShipping).toBe(0);
  });

  it('computes product discount from list vs sale price', () => {
    const t = calculateTotals([line(1000, 800, 2)]);
    expect(t.listTotal).toBe(2000);
    expect(t.subtotal).toBe(1600);
    expect(t.productDiscount).toBe(400);
  });

  it('applies a percent coupon with a cap, before tax', () => {
    const coupon = { code: 'P10', isActive: true, discountType: 'percent', discountValue: 10, minOrderAmount: 0, maxDiscountAmount: 100, usageLimit: 0, usedCount: 0 };
    const t = calculateTotals([line(5000, 5000, 1)], coupon);
    expect(t.couponDiscount).toBe(100); // 10% would be 500, capped at 100
    expect(t.tax).toBe(882); // (5000 - 100) * 0.18
    expect(t.total).toBe(5782);
    expect(t.couponCode).toBe('P10');
  });

  it('never lets a fixed coupon exceed the subtotal', () => {
    const coupon = { code: 'BIG', isActive: true, discountType: 'fixed', discountValue: 900, minOrderAmount: 0, usageLimit: 0, usedCount: 0 };
    expect(calculateTotals([line(300, 300, 1)], coupon).couponDiscount).toBe(300);
  });

  it('rounds to two decimals', () => {
    const t = calculateTotals([line(33.33, 33.33, 3)]);
    expect(Number.isInteger(Math.round(t.total * 100))).toBe(true);
    expect(t.subtotal).toBe(99.99);
  });
});

describe('pricingService.couponDiscount rejects unusable coupons', () => {
  const base = { code: 'X', isActive: true, discountType: 'fixed', discountValue: 50, minOrderAmount: 0, usageLimit: 0, usedCount: 0 };
  it('inactive', () => expect(() => couponDiscount({ ...base, isActive: false }, 500)).toThrow(/not valid/));
  it('expired', () => expect(() => couponDiscount({ ...base, expiresAt: new Date(Date.now() - 1000) }, 500)).toThrow(/expired/));
  it('usage limit reached', () => expect(() => couponDiscount({ ...base, usageLimit: 2, usedCount: 2 }, 500)).toThrow(/usage limit/));
  it('below minimum order', () => expect(() => couponDiscount({ ...base, minOrderAmount: 1000 }, 500)).toThrow(/1000/));
});
