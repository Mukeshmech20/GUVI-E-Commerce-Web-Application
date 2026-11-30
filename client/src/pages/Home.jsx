import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import Img from '../components/Img';
import ProductCard from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';
import { ErrorState } from '../components/EmptyState';
import useAsync from '../hooks/useAsync';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getRecentIds } from '../hooks/useRecentlyViewed';
import { productApi, categoryApi } from '../services/api';
import { money } from '../utils/format';

const TILE_COLORS = ['#e3e7ff', '#d9f5f2', '#ffe0e8', '#ffefd3', '#ddf6e7', '#eee3ff', '#dceefa', '#f6e4d8'];

function Section({ title, to, children, linkText = 'See all' }) {
  return (
    <section className="home-section">
      <div className="container">
        <div className="section-head">
          <h2>{title}</h2>
          {to && <Link to={to} className="btn btn-ghost btn-sm">{linkText}<Icon name="chevron-right" size={16} /></Link>}
        </div>
        {children}
      </div>
    </section>
  );
}

export default function Home() {
  useDocumentTitle('');
  const { data, loading, error, reload } = useAsync(async () => {
    const [cats, featured, popular, newest] = await Promise.all([
      categoryApi.list(),
      productApi.list({ featured: true, limit: 4, sort: 'popular' }),
      productApi.list({ sort: 'popular', limit: 4 }),
      productApi.list({ sort: 'newest', limit: 4 }),
    ]);
    return { categories: cats.data.categories, featured: featured.data.products, popular: popular.data.products, newest: newest.data.products };
  }, []);
  const [recent, setRecent] = useState([]);
  useEffect(() => {
    const ids = getRecentIds();
    if (ids.length) productApi.byIds(ids.slice(0, 4)).then((r) => setRecent(ids.map((id) => r.data.products.find((p) => p._id === id)).filter(Boolean).slice(0, 4))).catch(() => {});
  }, []);

  const heroProducts = data?.featured?.slice(0, 3) || [];

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="badge badge-brand">Free shipping over ₹999</span>
            <h1>Everyday things, picked with care.</h1>
            <p>From a headphone that actually cancels noise to a notebook that doesn't bleed ink: a small, honest catalogue with clear prices and orders you can cancel until they ship.</p>
            <div className="row">
              <Link to="/products" className="btn btn-primary btn-lg">Shop all products</Link>
              <Link to="/products?sort=popular" className="btn btn-secondary btn-lg">See best sellers</Link>
            </div>
            <ul className="hero-points">
              <li><Icon name="truck" size={18} /> Ships in 2-4 days</li>
              <li><Icon name="shield" size={18} /> Cancel before it ships</li>
              <li><Icon name="tag" size={18} /> Discounts shown upfront</li>
            </ul>
          </div>
          <div className="hero-stage" aria-label="Featured products">
            {heroProducts.length === 0 && !error && [0, 1, 2].map((i) => <div key={i} className={`hero-tile t${i + 1} skeleton`} />)}
            {heroProducts.map((p, i) => (
              <Link key={p._id} to={`/products/${p.slug}`} className={`hero-tile t${i + 1}`} style={{ background: TILE_COLORS[i] }}>
                <Img src={p.images[0]} alt={p.name} loading="eager" />
                <span className="hero-tag"><strong>{p.name}</strong><span>{money(p.finalPrice)}</span></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {error && <div className="container"><ErrorState error={error} onRetry={reload} /></div>}

      {!error && (
        <>
          <Section title="Shop by category">
            {loading ? <div className="cat-grid">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton" style={{ height: 96, borderRadius: 14 }} />)}</div> : (
              <div className="cat-grid">
                {data.categories.map((c, i) => (
                  <Link key={c._id} to={`/products?category=${c.slug}`} className="cat-tile" style={{ '--tile': TILE_COLORS[i % TILE_COLORS.length] }}>
                    <strong>{c.name}</strong>
                    <span className="small muted">{c.productCount} items</span>
                  </Link>
                ))}
              </div>
            )}
          </Section>

          <Section title="Featured" to="/products?featured=true">
            {loading ? <ProductGridSkeleton count={4} /> : <div className="grid-products">{data.featured.map((p) => <ProductCard key={p._id} product={p} />)}</div>}
          </Section>

          <section className="promo">
            <div className="container promo-inner">
              <div>
                <h2>Free shipping on orders over ₹999</h2>
                <p>No code needed. Add a few things you like and the shipping charge drops off at checkout.</p>
              </div>
              <Link to="/products" className="btn btn-accent btn-lg">Start shopping</Link>
            </div>
          </section>

          <Section title="Best sellers" to="/products?sort=popular">
            {loading ? <ProductGridSkeleton count={4} /> : <div className="grid-products">{data.popular.map((p) => <ProductCard key={p._id} product={p} />)}</div>}
          </Section>

          <Section title="New arrivals" to="/products?sort=newest">
            {loading ? <ProductGridSkeleton count={4} /> : <div className="grid-products">{data.newest.map((p) => <ProductCard key={p._id} product={p} />)}</div>}
          </Section>

          {recent.length > 0 && (
            <Section title="Recently viewed">
              <div className="grid-products">{recent.map((p) => <ProductCard key={p._id} product={p} />)}</div>
            </Section>
          )}
        </>
      )}
    </>
  );
}
