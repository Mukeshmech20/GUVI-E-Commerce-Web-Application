import Icon from './Icon';
import { TIMELINE_STEPS, ORDER_STATUS } from '../utils/constants';
import { formatDateTime } from '../utils/format';

export default function OrderTimeline({ order }) {
  const history = Object.fromEntries((order.statusHistory || []).map((h) => [h.status, h]));
  if (order.status === 'cancelled') {
    return (
      <ol className="timeline" aria-label="Order progress">
        <li className="done"><span className="dot"><Icon name="check" size={14} /></span><div><strong>Order placed</strong><div className="small muted">{formatDateTime(order.createdAt)}</div></div></li>
        <li className="cancelled"><span className="dot"><Icon name="x" size={14} /></span><div><strong>Cancelled</strong><div className="small muted">{order.cancelledAt ? formatDateTime(order.cancelledAt) : ''}{order.cancelReason ? ` · ${order.cancelReason}` : ''}</div></div></li>
      </ol>
    );
  }
  const current = TIMELINE_STEPS.indexOf(order.status);
  return (
    <ol className="timeline" aria-label="Order progress">
      {TIMELINE_STEPS.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        return (
          <li key={s} className={state} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="dot">{i <= current && <Icon name="check" size={14} />}</span>
            <div>
              <strong>{s === 'pending' ? 'Order placed' : ORDER_STATUS[s].label}</strong>
              <div className="small muted">{history[s] ? formatDateTime(history[s].at) : 'Waiting'}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
