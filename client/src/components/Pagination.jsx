import Icon from './Icon';

export default function Pagination({ pagination, onChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages } = pagination;
  const pages = [];
  for (let p = 1; p <= totalPages; p += 1) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" disabled={!pagination.hasPrev} onClick={() => onChange(page - 1)} aria-label="Previous page"><Icon name="chevron-left" size={18} /></button>
      {pages.map((p, i) => (p === '…' ? <span key={`gap${i}`} aria-hidden="true">…</span> : (
        <button key={p} type="button" className={p === page ? 'active' : ''} aria-current={p === page ? 'page' : undefined} aria-label={`Page ${p}`} onClick={() => onChange(p)}>{p}</button>
      )))}
      <button type="button" disabled={!pagination.hasNext} onClick={() => onChange(page + 1)} aria-label="Next page"><Icon name="chevron-right" size={18} /></button>
    </nav>
  );
}
