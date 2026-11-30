import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductCard from '../components/ProductCard';
import Pagination from '../components/Pagination';
import EmptyState, { ErrorState } from '../components/EmptyState';
import { ProductGridSkeleton } from '../components/Skeletons';
import useAsync from '../hooks/useAsync';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { productApi, categoryApi } from '../services/api';
import { SORT_OPTIONS } from '../utils/constants';
import { plural } from '../utils/format';

export default function Products() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const page = Number(params.get('page')) || 1;
  const featured = params.get('featured') === 'true';
  const inStock = params.get('inStock') === 'true';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';
  const [min, setMin] = useState(minPrice);
  const [max, setMax] = useState(maxPrice);
  const [priceError, setPriceError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => { setMin(minPrice); setMax(maxPrice); }, [minPrice, maxPrice]);

  const cats = useAsync(() => categoryApi.list(), []);
  const { data, loading, error, reload } = useAsync(
    () => productApi.list({ q: q || undefined, category: category || undefined, sort, page, limit: 12, featured: featured || undefined, inStock: inStock || undefined, minPrice: minPrice || undefined, maxPrice: maxPrice || undefined }),
    [q, category, sort, page, featured, inStock, minPrice, maxPrice]
  );

  const activeCategory = cats.data?.data.categories.find((c) => c.slug === category);
  useDocumentTitle(q ? `Results for "${q}"` : activeCategory ? activeCategory.name : 'All products');

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => { if (v === '' || v === false || v == null) next.delete(k); else next.set(k, String(v)); });
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };
  const applyPrice = (e) => {
    e.preventDefault();
    if ((min && Number(min) < 0) || (max && Number(max) < 0)) return setPriceError('Prices cannot be negative');
    if (min && max && Number(min) > Number(max)) return setPriceError('Minimum cannot be higher than maximum');
    setPriceError('');
    return update({ minPrice: min, maxPrice: max });
  };
  const clearAll = () => { setParams({}); setFiltersOpen(false); };
  const hasFilters = q || category || featured || inStock || minPrice || maxPrice;
  const products = data?.data.products || [];
  const pagination = data?.pagination;

  const chips = [
    q && { label: `Search: ${q}`, clear: { q: '' } },
    category && { label: activeCategory?.name || category, clear: { category: '' } },
    featured && { label: 'Featured', clear: { featured: '' } },
    inStock && { label: 'In stock', clear: { inStock: '' } },
    (minPrice || maxPrice) && { label: `₹${minPrice || 0} - ${maxPrice ? `₹${maxPrice}` : 'any'}`, clear: { minPrice: '', maxPrice: '' } },
  ].filter(Boolean);

  return (
    <div className="container page">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span aria-current="page">{activeCategory?.name || 'Shop'}</span></nav>
      <div className="page-head">
        <div>
          <h1>{q ? `Results for “${q}”` : activeCategory ? activeCategory.name : 'All products'}</h1>
          {pagination && <p className="muted" style={{ margin: '6px 0 0' }} aria-live="polite">{plural(pagination.total, 'product')} found</p>}
        </div>
        <div className="row">
          <button type="button" className="btn btn-secondary filter-toggle" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}><Icon name="filter" size={16} /> Filters</button>
          <div className="field" style={{ margin: 0, minWidth: 190 }}>
            <label htmlFor="sort" className="sr-only">Sort by</label>
            <select id="sort" className="select" value={sort} onChange={(e) => update({ sort: e.target.value })}>
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="shop-layout">
        <aside className={`filters card ${filtersOpen ? 'open' : ''}`} aria-label="Filters">
          <h3>Category</h3>
          <ul className="filter-list">
            <li><button type="button" className={!category ? 'active' : ''} onClick={() => update({ category: '' })}>All categories</button></li>
            {cats.data?.data.categories.map((c) => (
              <li key={c._id}><button type="button" className={category === c.slug ? 'active' : ''} aria-pressed={category === c.slug} onClick={() => update({ category: c.slug })}>{c.name}<span className="muted small">{c.productCount}</span></button></li>
            ))}
          </ul>
          <hr className="divider" />
          <form onSubmit={applyPrice} noValidate>
            <h3>Price (₹)</h3>
            <div className="price-inputs">
              <label className="sr-only" htmlFor="minp">Minimum price</label>
              <input id="minp" className="input" inputMode="numeric" type="number" min="0" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} />
              <span aria-hidden="true">to</span>
              <label className="sr-only" htmlFor="maxp">Maximum price</label>
              <input id="maxp" className="input" inputMode="numeric" type="number" min="0" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} />
            </div>
            {priceError && <p className="field-error" role="alert" style={{ marginTop: 8 }}>{priceError}</p>}
            <button type="submit" className="btn btn-secondary btn-sm btn-block" style={{ marginTop: 10 }}>Apply price</button>
          </form>
          <hr className="divider" />
          <label className="check"><input type="checkbox" checked={inStock} onChange={(e) => update({ inStock: e.target.checked })} /> In stock only</label>
          <label className="check" style={{ marginTop: 10 }}><input type="checkbox" checked={featured} onChange={(e) => update({ featured: e.target.checked })} /> Featured only</label>
          {hasFilters && <button type="button" className="btn btn-ghost btn-sm btn-block" style={{ marginTop: 16 }} onClick={clearAll}>Clear all filters</button>}
        </aside>

        <section aria-label="Product results">
          {chips.length > 0 && (
            <div className="chips">
              {chips.map((c) => <button key={c.label} type="button" className="chip" onClick={() => update(c.clear)} aria-label={`Remove filter ${c.label}`}>{c.label}<Icon name="x" size={14} /></button>)}
            </div>
          )}
          {loading && <ProductGridSkeleton count={8} />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && products.length === 0 && (
            <EmptyState icon="search" title="No products match" actions={<button type="button" className="btn btn-primary" onClick={clearAll}>Clear filters</button>}>
              Try a different search term, widen the price range, or browse another category.
            </EmptyState>
          )}
          {!loading && !error && products.length > 0 && <div className="grid-products">{products.map((p) => <ProductCard key={p._id} product={p} />)}</div>}
          {!loading && <Pagination pagination={pagination} onChange={(p) => { update({ page: p > 1 ? p : '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
        </section>
      </div>
    </div>
  );
}
