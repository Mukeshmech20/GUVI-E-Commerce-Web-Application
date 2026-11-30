import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import Img from '../components/Img';
import QuantitySelector from '../components/QuantitySelector';
import EmptyState from '../components/EmptyState';
import PriceBreakdown from './OrderSummary';
import { PageLoader } from '../components/Skeletons';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useDebounce from '../hooks/useDebounce';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { orderApi } from '../services/api';
import { money } from '../utils/format';
import { MAX_QTY } from '../utils/constants';

export const COUPON_KEY = 'kadai.coupon';

export default function Cart() {
  useDocumentTitle('Your cart');
  const cart = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [quote, setQuote] = useState(null);
  const [quoting, setQuoting] = useState(false);
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState(() => sessionStorage.getItem(COUPON_KEY) || '');
  const [couponMsg, setCouponMsg] = useState('');
  const [busyId, setBusyId] = useState(null);

  const signature = JSON.stringify(cart.items.map((i) => [i.product._id, i.quantity]));
  const debounced = useDebounce(signature, 150);

  useEffect(() => {
    if (cart.loading) return undefined;
    if (!cart.items.length) { setQuote(null); return undefined; }
    let alive = true;
    setQuoting(true);
    orderApi.quote(cart.items, applied).then((r) => {
      if (!alive) return;
      setQuote(r.data);
      if (applied && r.data.couponError) { setCouponMsg(r.data.couponError); setApplied(''); sessionStorage.removeItem(COUPON_KEY); }
    }).catch((e) => alive && toast.error(e.message)).finally(() => alive && setQuoting(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, applied, cart.loading]);

  const run = async (id, fn) => {
    setBusyId(id);
    try { await fn(); } catch (e) { toast.error(e.message); } finally { setBusyId(null); }
  };
  const remove = async (item) => {
    if (!(await confirm({ title: 'Remove this item?', message: `${item.product.name} will be taken out of your cart.`, confirmText: 'Remove', cancelText: 'Keep it', danger: true }))) return;
    run(item.product._id, () => cart.remove(item.product._id));
  };
  const clearAll = async () => {
    if (!(await confirm({ title: 'Empty your cart?', message: 'All items will be removed.', confirmText: 'Empty cart', danger: true }))) return;
    run('all', () => cart.clear());
  };
  const applyCoupon = (e) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c) return setCouponMsg('Enter a coupon code');
    setCouponMsg(''); setApplied(c); sessionStorage.setItem(COUPON_KEY, c); setCode('');
    return undefined;
  };
  const removeCoupon = () => { setApplied(''); setCouponMsg(''); sessionStorage.removeItem(COUPON_KEY); };
  const checkout = () => { if (!user) toast.info('Log in to place your order. Your cart will be kept.'); navigate('/checkout'); };

  if (cart.loading) return <div className="container page"><PageLoader /></div>;
  if (!cart.items.length) {
    return (
      <div className="container page">
        <EmptyState icon="cart" title="Your cart is empty" actions={<><Link to="/products" className="btn btn-primary">Start shopping</Link><Link to="/products?featured=true" className="btn btn-secondary">See featured</Link></>}>
          Add something you like and it will wait for you here.
        </EmptyState>
      </div>
    );
  }
  const pricing = quote?.pricing;
  const hasIssue = quote?.issues?.length > 0;

  return (
    <div className="container page">
      <div className="page-head"><h1>Your cart <span className="muted" style={{ fontSize: '1rem', fontWeight: 400 }}>({cart.count} {cart.count === 1 ? 'item' : 'items'})</span></h1>
        <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll}><Icon name="trash" size={16} /> Empty cart</button></div>
      <div className="cart-layout">
        <section aria-label="Cart items">
          {hasIssue && quote.issues.map((i, k) => <div key={k} className="alert alert-warning" role="status">{i.message}</div>)}
          {pricing && pricing.amountToFreeShipping > 0 && (
            <div className="ship-meter card" style={{ padding: 16, marginBottom: 16 }}>
              <span className="small">Add <strong>{money(pricing.amountToFreeShipping)}</strong> more to get free shipping</span>
              <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={pricing.freeShippingThreshold} aria-valuenow={Math.max(0, pricing.freeShippingThreshold - pricing.amountToFreeShipping)}><span style={{ width: `${Math.min(100, ((pricing.freeShippingThreshold - pricing.amountToFreeShipping) / pricing.freeShippingThreshold) * 100)}%` }} /></div>
            </div>
          )}
          {pricing && pricing.shipping === 0 && <div className="alert alert-success" role="status"><Icon name="truck" size={16} style={{ display: 'inline', verticalAlign: '-3px' }} /> You get free shipping on this order.</div>}
          <ul className="cart-list">
            {cart.items.map((item) => {
              const p = item.product;
              const maxQ = Math.min(p.stock, MAX_QTY);
              const lineBusy = busyId === p._id || busyId === 'all';
              return (
                <li key={p._id} className="cart-item card">
                  <Link to={`/products/${p.slug}`} className="cart-thumb"><Img src={p.images?.[0]} alt="" /></Link>
                  <div className="cart-main">
                    <Link to={`/products/${p.slug}`} className="cart-name">{p.name}</Link>
                    <div className="small muted">{money(p.finalPrice)} each{p.discountPrice != null && <> · <s>{money(p.price)}</s></>}</div>
                    {p.stock <= 0 && <span className="badge badge-danger">Out of stock. Remove to continue.</span>}
                    {p.stock > 0 && p.stock < item.quantity && <span className="badge badge-warning">Only {p.stock} left</span>}
                    <div className="row" style={{ marginTop: 10 }}>
                      <QuantitySelector small value={item.quantity} max={maxQ} disabled={lineBusy || p.stock <= 0} label={`Quantity of ${p.name}`}
                        onChange={(v) => run(p._id, () => cart.setQty(p._id, v))} />
                      <button type="button" className="btn btn-ghost btn-sm" disabled={lineBusy} onClick={() => remove(item)}><Icon name="trash" size={16} /> Remove</button>
                    </div>
                  </div>
                  <div className="cart-line"><strong>{money(p.finalPrice * item.quantity)}</strong></div>
                </li>
              );
            })}
          </ul>
          <Link to="/products" className="btn btn-secondary" style={{ marginTop: 16 }}><Icon name="chevron-left" size={16} /> Continue shopping</Link>
        </section>

        <aside className="card summary" aria-label="Order summary">
          <h3>Order summary</h3>
          {applied ? (
            <div className="coupon-applied"><Icon name="percent" size={16} /> <strong>{applied}</strong> applied <button type="button" className="btn btn-ghost btn-sm" onClick={removeCoupon}>Remove</button></div>
          ) : (
            <form onSubmit={applyCoupon} className="coupon-form" noValidate>
              <label htmlFor="coupon" className="sr-only">Coupon code</label>
              <input id="coupon" className="input" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} maxLength={20} autoCapitalize="characters" />
              <button type="submit" className="btn btn-secondary">Apply</button>
            </form>
          )}
          {couponMsg && <p className="field-error" role="alert" style={{ margin: '6px 0 0' }}>{couponMsg}</p>}
          <hr className="divider" />
          {pricing ? <PriceBreakdown pricing={pricing} /> : <div className="skeleton" style={{ height: 160 }} />}
          <button type="button" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 16 }} onClick={checkout} disabled={quoting || !pricing || cart.items.some((i) => i.product.stock <= 0)}>
            {quoting ? <span className="spinner" /> : null} Proceed to checkout
          </button>
          <p className="small muted" style={{ margin: '10px 0 0' }}>Final prices and stock are confirmed by our server when you place the order.</p>
        </aside>
      </div>
    </div>
  );
}
