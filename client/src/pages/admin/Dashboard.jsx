import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import Img from '../../components/Img';
import { ErrorState } from '../../components/EmptyState';
import { TableSkeleton } from '../../components/Skeletons';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { adminApi } from '../../services/api';
import { ORDER_STATUS } from '../../utils/constants';
import { formatDate, money } from '../../utils/format';

function Stat({ icon, label, value, note }) {
  return (
    <div className="card stat">
      <span className="stat-icon"><Icon name={icon} size={20} /></span>
      <div><span className="muted small">{label}</span><strong>{value}</strong>{note && <span className="small muted">{note}</span>}</div>
    </div>
  );
}

export default function Dashboard() {
  useDocumentTitle('Admin overview');
  const { data, loading, error, reload } = useAsync(() => adminApi.stats(), []);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const s = data?.data;
  const maxRev = s ? Math.max(1, ...s.last7Days.map((d) => d.revenue)) : 1;
  return (
    <>
      <div className="page-head"><h1>Overview</h1><button type="button" className="btn btn-secondary btn-sm" onClick={reload}><Icon name="chart" size={16} /> Refresh</button></div>
      {loading || !s ? <div className="card card-flush"><TableSkeleton rows={6} /></div> : (
        <>
          <div className="stats-grid">
            <Stat icon="box" label="Total products" value={s.totals.products} />
            <Stat icon="package" label="Total orders" value={s.totals.orders} />
            <Stat icon="users" label="Customers" value={s.totals.users} />
            <Stat icon="rupee" label="Revenue" value={money(s.totals.revenue)} note={`Avg order ${money(s.totals.averageOrderValue)} · excludes cancelled`} />
          </div>
          <div className="admin-two">
            <section className="card">
              <h3>Revenue, last 7 days</h3>
              <div className="bars" role="img" aria-label={`Daily revenue: ${s.last7Days.map((d) => `${d.date} ${money(d.revenue)}`).join(', ')}`}>
                {s.last7Days.map((d) => (
                  <div key={d.date} className="bar-col" title={`${formatDate(d.date)}: ${money(d.revenue)} from ${d.orders} orders`}>
                    <span className="bar-val small">{d.revenue ? money(d.revenue) : ''}</span>
                    <span className="bar" style={{ height: `${Math.max(3, (d.revenue / maxRev) * 100)}%` }} />
                    <span className="small muted">{new Date(`${d.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' })}</span>
                  </div>
                ))}
              </div>
              {maxRev === 1 && s.last7Days.every((d) => d.revenue === 0) && <p className="small muted" style={{ margin: '12px 0 0' }}>No revenue in the last 7 days yet. Cancelled orders are not counted.</p>}
            </section>
            <section className="card">
              <h3>Orders by status</h3>
              <ul className="status-list">
                {Object.entries(ORDER_STATUS).map(([k, v]) => <li key={k}><span className={`badge ${v.badge}`}>{v.label}</span><strong>{s.ordersByStatus[k] || 0}</strong></li>)}
              </ul>
            </section>
          </div>
          <div className="admin-two">
            <section className="card card-flush">
              <div className="card-title row"><h3 style={{ margin: 0 }}>Recent orders</h3><span className="spacer" /><Link to="/admin/orders" className="btn btn-ghost btn-sm">All orders</Link></div>
              <div className="table-wrap"><table className="table"><thead><tr><th>Order</th><th>Customer</th><th>Status</th><th className="num">Total</th></tr></thead>
                <tbody>{s.recentOrders.length === 0 && <tr><td colSpan="4" className="muted">No orders yet.</td></tr>}
                  {s.recentOrders.map((o) => <tr key={o._id}><td><Link to={`/orders/${o._id}`}>{o.orderNumber}</Link></td><td>{o.user?.name || 'Deleted user'}</td><td><span className={`badge ${ORDER_STATUS[o.status].badge}`}>{ORDER_STATUS[o.status].label}</span></td><td className="num">{money(o.pricing.total)}</td></tr>)}
                </tbody></table></div>
            </section>
            <section className="card card-flush">
              <div className="card-title"><h3 style={{ margin: 0 }}>Low stock (5 or fewer)</h3></div>
              <ul className="mini-items" style={{ padding: '0 20px 12px' }}>
                {s.lowStock.length === 0 && <li className="muted">Everything is well stocked.</li>}
                {s.lowStock.map((p) => <li key={p._id}><Img src={p.images[0]} alt="" className="thumb" /><div><span className="mini-name">{p.name}</span><span className="small muted">{p.sku}</span></div><span className={`badge ${p.stock === 0 ? 'badge-danger' : 'badge-warning'}`}>{p.stock === 0 ? 'Out' : `${p.stock} left`}</span></li>)}
              </ul>
              <div className="card-title" style={{ borderTop: '1px solid var(--line)' }}><h3 style={{ margin: 0 }}>Top sellers</h3></div>
              <ul className="mini-items" style={{ padding: '0 20px 16px' }}>
                {s.topProducts.map((p) => <li key={p._id}><Img src={p.images[0]} alt="" className="thumb" /><div><span className="mini-name">{p.name}</span><span className="small muted">{money(p.finalPrice)}</span></div><strong>{p.sold} sold</strong></li>)}
              </ul>
            </section>
          </div>
        </>
      )}
    </>
  );
}
