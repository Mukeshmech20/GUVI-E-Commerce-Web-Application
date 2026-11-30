import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import Img from '../components/Img';
import EmptyState from '../components/EmptyState';
import { PageLoader } from '../components/Skeletons';
import { FormField, TextField } from '../components/FormField';
import PriceBreakdown from './OrderSummary';
import { COUPON_KEY } from './Cart';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { authApi, orderApi } from '../services/api';
import { INDIAN_STATES } from '../utils/constants';
import { money } from '../utils/format';
import { isPhone, isPin } from '../utils/validation';

const newKey = () => (window.crypto?.randomUUID ? window.crypto.randomUUID() : `k-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const blank = (user) => ({ fullName: user?.name || '', phone: user?.phone || '', line1: '', line2: '', city: '', state: 'Tamil Nadu', postalCode: '' });

export default function Checkout() {
  useDocumentTitle('Checkout');
  const { user, setUser } = useAuth();
  const cart = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const addresses = user.addresses || [];
  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
  const [addressId, setAddressId] = useState(defaultAddr?._id || 'new');
  const [form, setForm] = useState(blank(user));
  const [contactPhone, setContactPhone] = useState(user.phone || defaultAddr?.phone || '');
  const [saveAddress, setSaveAddress] = useState(true);
  const [payment, setPayment] = useState('cod');
  const [quote, setQuote] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [paying, setPaying] = useState(false);
  const idemKey = useRef(newKey());
  const coupon = sessionStorage.getItem(COUPON_KEY) || '';
  const done = useRef(false);

  const signature = JSON.stringify(cart.items.map((i) => [i.product._id, i.quantity]));
  useEffect(() => {
    if (cart.loading || !cart.items.length) return undefined;
    let alive = true;
    orderApi.quote(cart.items, coupon).then((r) => alive && setQuote(r.data)).catch((e) => alive && toast.error(e.message));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, cart.loading]);

  if (cart.loading) return <div className="container page"><PageLoader /></div>;
  if (!cart.items.length && !done.current) {
    return <div className="container page"><EmptyState icon="cart" title="Nothing to check out yet" actions={<Link to="/products" className="btn btn-primary">Browse products</Link>}>Add items to your cart first, then come back here.</EmptyState></div>;
  }

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((er) => ({ ...er, [k]: undefined })); };
  const usingNew = addressId === 'new';

  const validate = () => {
    const e = {};
    if (!isPhone(contactPhone)) e.contactPhone = 'Enter a valid 10-digit mobile number';
    if (usingNew) {
      if (form.fullName.trim().length < 2) e.fullName = 'Enter the recipient’s name';
      if (!isPhone(form.phone)) e.phone = 'Enter a valid 10-digit mobile number';
      if (form.line1.trim().length < 3) e.line1 = 'Enter the street address';
      if (!form.city.trim()) e.city = 'Enter the city';
      if (!form.state) e.state = 'Choose a state';
      if (!isPin(form.postalCode)) e.postalCode = 'Enter a valid 6-digit PIN code';
    }
    return e;
  };

  const placeOrder = async () => {
    if (placing) return;
    const e = validate();
    setErrors(e); setFormError('');
    if (Object.keys(e).length) { toast.error('Please fix the highlighted fields'); document.querySelector('[aria-invalid="true"]')?.focus(); return; }
    setPlacing(true);
    try {
      if (payment === 'demo_card') { setPaying(true); await new Promise((r) => setTimeout(r, 1400)); setPaying(false); } // simulated gateway delay
      const body = { paymentMethod: payment, contactPhone, couponCode: coupon || undefined, idempotencyKey: idemKey.current };
      if (usingNew) { body.shippingAddress = { ...form, fullName: form.fullName.trim(), line1: form.line1.trim(), city: form.city.trim() }; body.saveAddress = saveAddress; } else body.addressId = addressId;
      const res = await orderApi.create(body);
      done.current = true;
      sessionStorage.removeItem(COUPON_KEY);
      cart.resetLocal();
      authApi.me().then((r) => setUser(r.data.user)).catch(() => {});
      navigate(`/order-confirmation/${res.data.order._id}`, { replace: true });
    } catch (ex) {
      setPaying(false); setPlacing(false);
      const fe = ex.fieldErrors || {};
      const mapped = {};
      Object.entries(fe).forEach(([k, v]) => { mapped[k.replace('shippingAddress.', '')] = v; });
      setErrors(mapped); setFormError(ex.message);
      if (ex.status === 409 || /cart|stock/i.test(ex.message)) cart.reload();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="container page">
      <div className="page-head"><h1>Checkout</h1><Link to="/cart" className="btn btn-ghost btn-sm"><Icon name="chevron-left" size={16} /> Back to cart</Link></div>
      {formError && <div className="alert alert-error" role="alert">{formError}</div>}
      <div className="cart-layout">
        <div className="stack">
          <section className="card" aria-labelledby="ship-h">
            <h3 id="ship-h">1. Shipping address</h3>
            {addresses.length > 0 && (
              <div className="addr-pick" role="radiogroup" aria-label="Saved addresses">
                {addresses.map((a) => (
                  <label key={a._id} className={`addr-option ${addressId === a._id ? 'on' : ''}`}>
                    <input type="radio" name="addr" checked={addressId === a._id} onChange={() => setAddressId(a._id)} />
                    <span><strong>{a.fullName}</strong> {a.isDefault && <span className="badge badge-brand">Default</span>}<br /><span className="small muted">{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.postalCode} · {a.phone}</span></span>
                  </label>
                ))}
                <label className={`addr-option ${usingNew ? 'on' : ''}`}><input type="radio" name="addr" checked={usingNew} onChange={() => setAddressId('new')} /><span><strong>Use a new address</strong></span></label>
              </div>
            )}
            {usingNew && (
              <div className="form-grid" style={{ marginTop: addresses.length ? 16 : 0 }}>
                <TextField label="Full name" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
                <TextField label="Mobile number" type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" value={form.phone} onChange={set('phone')} error={errors.phone} />
                <TextField label="Address line 1" full autoComplete="address-line1" value={form.line1} onChange={set('line1')} error={errors.line1} />
                <TextField label="Address line 2 (optional)" full autoComplete="address-line2" value={form.line2} onChange={set('line2')} />
                <TextField label="City" autoComplete="address-level2" value={form.city} onChange={set('city')} error={errors.city} />
                <FormField label="State" error={errors.state}>{(a) => <select className="select" autoComplete="address-level1" value={form.state} onChange={set('state')} {...a}>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select>}</FormField>
                <TextField label="PIN code" inputMode="numeric" maxLength={6} autoComplete="postal-code" value={form.postalCode} onChange={set('postalCode')} error={errors.postalCode} />
                <div className="field" style={{ alignSelf: 'end' }}><label className="check"><input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /> Save this address for next time</label></div>
              </div>
            )}
          </section>

          <section className="card" aria-labelledby="contact-h">
            <h3 id="contact-h">2. Contact</h3>
            <div className="form-grid">
              <div className="field"><label>Email</label><input className="input" value={user.email} readOnly aria-readonly="true" /><span className="field-hint">Order updates are tied to your account email.</span></div>
              <TextField label="Phone for delivery updates" type="tel" inputMode="numeric" maxLength={10} value={contactPhone} onChange={(e) => { setContactPhone(e.target.value); setErrors((er) => ({ ...er, contactPhone: undefined })); }} error={errors.contactPhone} />
            </div>
          </section>

          <section className="card" aria-labelledby="pay-h">
            <h3 id="pay-h">3. Payment</h3>
            <div className="alert alert-info"><strong>Demo store.</strong> No real payment is taken and no card details are collected or stored.</div>
            <div className="addr-pick" role="radiogroup" aria-label="Payment method">
              <label className={`addr-option ${payment === 'cod' ? 'on' : ''}`}><input type="radio" name="pay" checked={payment === 'cod'} onChange={() => setPayment('cod')} /><span><strong>Cash on delivery</strong><br /><span className="small muted">Pay when your order arrives. Marked as paid on delivery.</span></span></label>
              <label className={`addr-option ${payment === 'demo_card' ? 'on' : ''}`}><input type="radio" name="pay" checked={payment === 'demo_card'} onChange={() => setPayment('demo_card')} /><span><strong>Demo card payment</strong> <span className="badge badge-warning">Simulated</span><br /><span className="small muted">Pretend-pays instantly so you can see a paid order. Nothing is charged.</span></span></label>
            </div>
          </section>
        </div>

        <aside className="card summary" aria-label="Order summary">
          <h3>Order summary</h3>
          <ul className="mini-items">
            {cart.items.map((i) => (
              <li key={i.product._id}><Img src={i.product.images?.[0]} alt="" className="thumb" /><div><span className="mini-name">{i.product.name}</span><span className="small muted">Qty {i.quantity} · {money(i.product.finalPrice)}</span></div><strong>{money(i.product.finalPrice * i.quantity)}</strong></li>
            ))}
          </ul>
          <hr className="divider" />
          {quote ? <PriceBreakdown pricing={quote.pricing} /> : <div className="skeleton" style={{ height: 150 }} />}
          {quote?.issues?.map((i, k) => <div key={k} className="alert alert-warning" style={{ marginTop: 10 }}>{i.message}</div>)}
          <button type="button" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 16 }} onClick={placeOrder} disabled={placing || !quote}>
            {placing && <span className="spinner" />} {paying ? 'Processing demo payment…' : placing ? 'Placing order…' : `Place order${quote ? ` · ${money(quote.pricing.total)}` : ''}`}
          </button>
          <p className="small muted" style={{ margin: '10px 0 0' }}>By placing this order you agree this is a demo store. The final total is calculated again on our server.</p>
        </aside>
      </div>
    </div>
  );
}
