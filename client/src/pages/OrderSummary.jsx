import { money, moneyExact } from '../utils/format';

/** Price breakdown. `pricing` always comes from the server (quote or order). */
export default function PriceBreakdown({ pricing, className = '' }) {
  if (!pricing) return null;
  return (
    <dl className={`breakdown ${className}`}>
      <div><dt>Items (MRP)</dt><dd>{moneyExact(pricing.listTotal)}</dd></div>
      {pricing.productDiscount > 0 && <div className="good"><dt>Product discount</dt><dd>-{moneyExact(pricing.productDiscount)}</dd></div>}
      <div><dt>Subtotal</dt><dd>{moneyExact(pricing.subtotal)}</dd></div>
      {pricing.couponDiscount > 0 && <div className="good"><dt>Coupon {pricing.couponCode}</dt><dd>-{moneyExact(pricing.couponDiscount)}</dd></div>}
      <div><dt>GST ({Math.round((pricing.taxRate ?? 0.18) * 100)}%)</dt><dd>{moneyExact(pricing.tax)}</dd></div>
      <div><dt>Shipping</dt><dd>{pricing.shipping === 0 ? 'Free' : moneyExact(pricing.shipping)}</dd></div>
      <div className="total"><dt>Total</dt><dd>{moneyExact(pricing.total)}</dd></div>
      {pricing.amountToFreeShipping > 0 && <p className="small muted" style={{ margin: '4px 0 0' }}>Add {money(pricing.amountToFreeShipping)} more for free shipping.</p>}
    </dl>
  );
}
