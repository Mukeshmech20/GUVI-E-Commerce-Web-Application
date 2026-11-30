import { useState } from 'react';
import { Link } from 'react-router-dom';
import Img from '../components/Img';
import Pagination from '../components/Pagination';
import EmptyState, { ErrorState } from '../components/EmptyState';
import { TableSkeleton } from '../components/Skeletons';
import useAsync from '../hooks/useAsync';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { orderApi } from '../services/api';
import { ORDER_STATUS } from '../utils/constants';
import { formatDate, money } from '../utils/format';

export default function Orders() {
  useDocumentTitle('My orders');
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useAsync(() => orderApi.mine({ page, status: status || undefined }), [page, status]);
  const orders = data?.data.orders || [];
  return (
    <div className="container page">
      <div className="page-head">
        <h1>My orders</h1>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="status" className="sr-only">Filter by status</label>
          <select id="status" className="select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All orders</option>
            {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
      </div>
      {loading && <div className="card card-flush"><TableSkeleton rows={3} /></div>}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && orders.length === 0 && (
        <EmptyState icon="package" title={status ? 'No orders with this status' : 'No orders yet'} actions={<Link to="/products" className="btn btn-primary">Start shopping</Link>}>
          {status ? 'Try another status filter.' : 'When you place an order it will show up here.'}
        </EmptyState>
      )}
      <ul className="order-list">
        {!loading && orders.map((o) => (
          <li key={o._id} className="card order-card">
            <div className="order-card-head">
              <div><strong>{o.orderNumber}</strong><div className="small muted">Placed {formatDate(o.createdAt)}</div></div>
              <span className={`badge ${ORDER_STATUS[o.status].badge}`}>{ORDER_STATUS[o.status].label}</span>
              <div className="order-total"><span className="small muted">Total</span><strong>{money(o.pricing.total)}</strong></div>
            </div>
            <div className="order-thumbs">
              {o.items.slice(0, 4).map((i) => <Img key={i.product} src={i.image} alt={i.name} className="thumb" title={i.name} />)}
              {o.items.length > 4 && <span className="small muted">+{o.items.length - 4} more</span>}
              <span className="spacer" />
              <Link to={`/orders/${o._id}`} className="btn btn-secondary btn-sm">View details</Link>
            </div>
          </li>
        ))}
      </ul>
      {!loading && <Pagination pagination={data?.pagination} onChange={(p) => { setPage(p); window.scrollTo({ top: 0 }); }} />}
    </div>
  );
}
