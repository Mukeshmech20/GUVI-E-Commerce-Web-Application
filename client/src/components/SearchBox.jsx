import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import Icon from './Icon';
import Img from './Img';
import useDebounce from '../hooks/useDebounce';
import { productApi } from '../services/api';
import { money } from '../utils/format';

export default function SearchBox({ onDone }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [q, setQ] = useState(location.pathname === '/products' ? params.get('q') || '' : '');
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const debounced = useDebounce(q.trim(), 250);
  const box = useRef(null);
  const listId = useId();

  useEffect(() => {
    if (debounced.length < 2) { setItems([]); return undefined; }
    const ctl = new AbortController();
    productApi.suggestions(debounced, ctl.signal).then((r) => { setItems(r.data.suggestions); setActive(-1); }).catch(() => {});
    return () => ctl.abort();
  }, [debounced]);

  useEffect(() => {
    const off = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, []);

  const go = (path) => { setOpen(false); onDone?.(); navigate(path); };
  const submit = (e) => {
    e.preventDefault();
    if (active >= 0 && items[active]) return go(`/products/${items[active].slug}`);
    return go(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : '/products');
  };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(items.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
    else if (e.key === 'Escape') setOpen(false);
  };
  const showList = open && items.length > 0;

  return (
    <form className="search" role="search" onSubmit={submit} ref={box}>
      <label htmlFor={`${listId}-in`} className="sr-only">Search products</label>
      <Icon name="search" size={18} className="search-icon" />
      <input
        id={`${listId}-in`} type="search" value={q} placeholder="Search products, brands and categories" autoComplete="off"
        role="combobox" aria-expanded={showList} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKey}
      />
      {showList && (
        <ul id={listId} className="suggest" role="listbox">
          {items.map((p, i) => (
            <li key={p._id} id={`${listId}-${i}`} role="option" aria-selected={i === active} className={i === active ? 'active' : ''}
              onMouseDown={(e) => { e.preventDefault(); go(`/products/${p.slug}`); }}>
              <Img src={p.images?.[0]} alt="" className="thumb" />
              <span className="suggest-name">{p.name}</span>
              <span className="small muted">{money(p.finalPrice)}</span>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
