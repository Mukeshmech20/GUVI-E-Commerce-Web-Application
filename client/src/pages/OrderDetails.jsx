import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import Img from '../components/Img';
import OrderTimeline from '../components/OrderTimeline';
import EmptyState, { ErrorState } from '../components/EmptyState';
import { PageLoader } from '../components/Skeletons';
import PriceBreakdown from './OrderSummary';
import useAsync from '../hooks/useAsync';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { orderApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { CUSTOMER_CANCELLABLE } from '../utils/orderRules';
import { ORDER_STATUS, PAYMENT_LABEL } from '../utils/constants';
import { formatDate, formatDateTime, money } from '../utils/format';

export default function OrderDetails() {
  const { id } = useParams();
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useAsync(() => orderApi.get(id), [id]);
  const order = data?.data.order;
  useDocumentTitle(order ? `Order ${order.orderNumber}` : 'Order');

  if (loading) return <div className="container page"><PageLoader /></div>;
  if (error?.status === 404) return <div className="container page"><EmptyState icon="package" title="Order not found" actions={<Link to="/orders" className="btn btn-primary">My orders</Link>}>This order doesn't exist or belongs to another account.</EmptyState></div>;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;

  const a = order.shippingAddress;
  const cancel = async () => {
    if (!(await confirm({ title: 'Cancel this order?', message: 'Items go back into stock and, if you paid in the demo, the payment is marked refunded. This cannot be undone.', confirmText: 'Cancel order', cancelText: 'Keep order', danger: true }))) return;
    setBusy(true);
    try { await orderApi.cancel(order._id, 'Cancelled by customer'); toast.success('Order cancelled'); await reload(); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="container page">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/orders">My orders</Link><span>/</span><span aria-current="page">{order.orderNumber}</span></nav>
      <div className="page-head">
        <div><h1>Order {order.orderNumber}</h1><p className="muted" style={{ margin: '6px 0 0' }}>Placed {formatDateTime(order.createdAt)}</p></div>
        <div className="row"><span className={`badge ${ORDER_STATUS[order.status].badge}`} style={{ fontSize: '0.9rem', padding: '6px 14px' }}>{ORDER_STATUS[order.status].label}</span>
          {CUSTOMER_CANCELLABLE.includes(order.status) && <button type="button" className="btn btn-outline-danger btn-sm" onClick={cancel} disabled={busy}>{busy && <span className="spinner" />} Cancel order</button>}</div>
      </div>
      <div className="cart-layout">
        <div className="stack">
          <section className="card"><h3>Order progress</h3><OrderTimeline order={order} /></section>
          <section className="card">
            <h3>Items ({order.items.reduce((s, i) => s + i.quantity, 0)})</h3>
            <ul className="mini-items">
              {order.items.map((i) => (
                <li key={i.product}>
                  <Img src={i.image} alt="" className="thumb" />
                  <div><Link to={`/products/${i.slug}`} className="mini-name">{i.name}</Link><span className="small muted">SKU {i.sku} · Qty {i.quantity} × {money(i.unitPrice)}</span></div>
                  <strong>{money(i.unitPrice * i.quantity)}</strong>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <aside className="stack">
          <section className="card"><h3>Payment summary</h3><PriceBreakdown pricing={order.pricing} /></section>
          <section className="card">
            <h3><Icon name="pin" size={18} style={{ display: 'inline', verticalAlign: '-3px' }} /> Shipping address</h3>
            <address style={{ fontStyle: 'normal' }}>{a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.postalCode}<br />{a.country}<br />Phone {a.phone}</address>
            <hr className="divider" />
            <p className="small" style={{ margin: 0 }}><strong>Payment:</strong> {PAYMENT_LABEL[order.payment.method]}<br /><strong>Status:</strong> {order.payment.status === 'paid' ? `Paid${order.payment.paidAt ? ` on ${formatDate(order.payment.paidAt)}` : ''} (demo)` : order.payment.status === 'refunded' ? 'Refunded (demo)' : 'Pay on delivery'}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
