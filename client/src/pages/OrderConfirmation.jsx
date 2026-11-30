import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import Img from '../components/Img';
import { ErrorState } from '../components/EmptyState';
import { PageLoader } from '../components/Skeletons';
import PriceBreakdown from './OrderSummary';
import useAsync from '../hooks/useAsync';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { orderApi } from '../services/api';
import { money, formatDate } from '../utils/format';
import { PAYMENT_LABEL } from '../utils/constants';

export default function OrderConfirmation() {
  useDocumentTitle('Order confirmed');
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(() => orderApi.get(id), [id]);
  if (loading) return <div className="container page"><PageLoader /></div>;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;
  const order = data.data.order;
  const a = order.shippingAddress;
  return (
    <div className="container page" style={{ maxWidth: 860 }}>
      <div className="card confirm-hero">
        <div className="confirm-check"><Icon name="check" size={34} /></div>
        <h1>Thank you, your order is placed</h1>
        <p className="muted">Order <strong>{order.orderNumber}</strong> · {formatDate(order.createdAt)}. We'll update its status as it moves along.</p>
        {order.payment.isDemo && <p className="small"><span className="badge badge-warning">Demo order</span> No real payment was taken and nothing will be shipped.</p>}
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link to={`/orders/${order._id}`} className="btn btn-primary">View order details</Link>
          <Link to="/products" className="btn btn-secondary">Continue shopping</Link>
        </div>
      </div>
      <div className="two-col" style={{ marginTop: 20 }}>
        <section className="card">
          <h3>Items</h3>
          <ul className="mini-items">
            {order.items.map((i) => (
              <li key={i.product}><Img src={i.image} alt="" className="thumb" /><div><span className="mini-name">{i.name}</span><span className="small muted">Qty {i.quantity} · {money(i.unitPrice)}</span></div><strong>{money(i.unitPrice * i.quantity)}</strong></li>
            ))}
          </ul>
          <hr className="divider" />
          <PriceBreakdown pricing={order.pricing} />
        </section>
        <section className="card">
          <h3>Delivering to</h3>
          <address style={{ fontStyle: 'normal' }}>{a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.postalCode}<br />{a.country} · {a.phone}</address>
          <hr className="divider" />
          <h3>Payment</h3>
          <p style={{ margin: 0 }}>{PAYMENT_LABEL[order.payment.method]}<br /><span className="badge" style={{ marginTop: 6 }}>{order.payment.status === 'paid' ? 'Paid (demo)' : 'Pay on delivery'}</span></p>
        </section>
      </div>
    </div>
  );
}
