import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Pagination from '../../components/Pagination';
import EmptyState, { ErrorState } from '../../components/EmptyState';
import { TableSkeleton } from '../../components/Skeletons';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { orderApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { NEXT_STATUS, ORDER_STATUS } from '../../utils/constants';
import { formatDate, money } from '../../utils/format';

function StatusCell({ order, onChanged }) {
  const toast = useToast();
  const confirm = useConfirm();
  const next = NEXT_STATUS[order.status];
  const [value, setValue] = useState(next[0] || '');
  const [busy, setBusy] = useState(false);
  useEffect(() => setValue(NEXT_STATUS[order.status][0] || ''), [order.status]);
  if (!next.length) return <span className="small muted">No further changes</span>;
  const apply = async () => {
    if (value === 'cancelled' && !(await confirm({ title: `Cancel ${order.orderNumber}?`, message: 'Stock will be returned and any demo payment marked refunded. The customer sees the order as cancelled.', confirmText: 'Cancel order', cancelText: 'Keep order', danger: true }))) return;
    setBusy(true);
    try { await orderApi.adminStatus(order._id, value); toast.success(`${order.orderNumber} marked ${ORDER_STATUS[value].label.toLowerCase()}`); onChanged(); } catch (e) { toast.error(e.message); onChanged(); } finally { setBusy(false); }
  };
  return (
    <div className="row" style={{ flexWrap: 'nowrap', gap: 6 }}>
      <label className="sr-only" htmlFor={`st-${order._id}`}>Next status for {order.orderNumber}</label>
      <select id={`st-${order._id}`} className="select" style={{ minHeight: 36, padding: '4px 10px', width: 'auto' }} value={value} onChange={(e) => setValue(e.target.value)}>
        {next.map((s) => <option key={s} value={s}>{ORDER_STATUS[s].label}</option>)}
      </select>
      <button type="button" className="btn btn-primary btn-sm" onClick={apply} disabled={busy}>{busy && <span className="spinner" />} Update</button>
    </div>
  );
}

export default function AdminOrders() {
  useDocumentTitle('Manage orders');
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const dq = useDebounce(q.trim(), 300);
  useEffect(() => setPage(1), [dq, status]);
  const { data, loading, error, reload } = useAsync(() => orderApi.adminList({ page, status: status || undefined, q: dq || undefined, limit: 10 }), [page, status, dq]);
  const orders = data?.data.orders || [];
  return (
    <>
      <div className="page-head"><h1>Orders</h1></div>
      <div className="card card-flush">
        <div className="toolbar">
          <div className="field" style={{ margin: 0, flex: 1, minWidth: 200 }}><label className="sr-only" htmlFor="ao-q">Search by order number</label><input id="ao-q" className="input" type="search" placeholder="Search order number, e.g. KD-2026" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="field" style={{ margin: 0 }}><label className="sr-only" htmlFor="ao-s">Status</label>
            <select id="ao-s" className="select" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
        </div>
        {loading && <TableSkeleton />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {!loading && !error && orders.length === 0 && <EmptyState icon="package" title="No orders found">Orders will appear here as customers check out.</EmptyState>}
        {!loading && orders.length > 0 && (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Payment</th><th className="num">Total</th><th>Status</th><th>Change status</th></tr></thead>
            <tbody>{orders.map((o) => (
              <tr key={o._id}>
                <td><Link to={`/orders/${o._id}`}><strong>{o.orderNumber}</strong></Link><div className="small muted">{o.items.length} {o.items.length === 1 ? 'item' : 'items'}</div></td>
                <td>{o.user?.name || 'Deleted user'}<div className="small muted">{o.user?.email}</div></td>
                <td>{formatDate(o.createdAt)}</td>
                <td><span className="badge">{o.payment.method === 'cod' ? 'COD' : 'Demo card'} · {o.payment.status}</span></td>
                <td className="num">{money(o.pricing.total)}</td>
                <td><span className={`badge ${ORDER_STATUS[o.status].badge}`}>{ORDER_STATUS[o.status].label}</span></td>
                <td><StatusCell order={o} onChanged={reload} /></td>
              </tr>))}</tbody>
          </table></div>
        )}
      </div>
      <Pagination pagination={data?.pagination} onChange={setPage} />
    </>
  );
}
