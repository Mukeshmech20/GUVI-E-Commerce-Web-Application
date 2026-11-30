import Icon from './Icon';

export default function EmptyState({ icon = 'package', title, children, actions }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icon} size={36} /></div>
      <h2>{title}</h2>
      {children && <p className="muted">{children}</p>}
      {actions && <div className="row">{actions}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="empty">
      <div className="empty-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}><Icon name="alert" size={36} /></div>
      <h2>Something went wrong</h2>
      <p className="muted">{error?.message || 'We could not load this right now.'}</p>
      {onRetry && <div className="row"><button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button></div>}
    </div>
  );
}
