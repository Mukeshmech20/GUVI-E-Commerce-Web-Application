import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import Img from '../components/Img';
import Price from '../components/Price';
import Rating, { RatingInput, Stars } from '../components/Rating';
import StockNote from '../components/StockNote';
import QuantitySelector from '../components/QuantitySelector';
import ProductCard from '../components/ProductCard';
import EmptyState, { ErrorState } from '../components/EmptyState';
import { PageLoader } from '../components/Skeletons';
import useAsync from '../hooks/useAsync';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getRecentIds, pushRecent } from '../hooks/useRecentlyViewed';
import { productApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { MAX_QTY } from '../utils/constants';
import { formatDate, money } from '../utils/format';

function Reviews({ product, onChanged }) {
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const [list, setList] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = async (p = 1, replace = true) => {
    setLoading(true);
    try {
      const r = await productApi.reviews(product._id, { page: p, limit: 5 });
      setList((l) => (replace ? r.data.reviews : [...l, ...r.data.reviews]));
      setPagination(r.pagination); setPage(p);
    } catch { /* leave list as is */ } finally { setLoading(false); }
  };
  useEffect(() => { load(1); /* eslint-disable-next-line */ }, [product._id]);
  const mine = list.find((r) => r.user?._id === user?._id);
  useEffect(() => { if (mine) { setRating(mine.rating); setComment(mine.comment); setTitle(mine.title || ''); } }, [mine?._id]); // eslint-disable-line

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setErr('Choose a star rating');
    if (comment.trim().length < 3) return setErr('Write a few words about the product');
    setErr(''); setBusy(true);
    try {
      const r = await productApi.addReview(product._id, { rating, title, comment });
      toast.success(r.message); await load(1); onChanged();
    } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  };
  const remove = async (rv) => {
    if (!(await confirm({ title: 'Delete your review?', message: 'This removes your rating and comment.', confirmText: 'Delete review', danger: true }))) return;
    try { await productApi.deleteReview(rv._id); toast.success('Review deleted'); setRating(0); setComment(''); setTitle(''); await load(1); onChanged(); } catch (ex) { toast.error(ex.message); }
  };

  return (
    <section className="reviews" aria-labelledby="reviews-h">
      <h2 id="reviews-h">Customer reviews</h2>
      <div className="reviews-grid">
        <div className="card">
          <div className="review-score"><span className="big">{product.numReviews ? product.rating.toFixed(1) : '–'}</span><div><Stars value={product.rating} /><div className="small muted">{product.numReviews} {product.numReviews === 1 ? 'review' : 'reviews'}</div></div></div>
          <hr className="divider" />
          {user ? (
            <form onSubmit={submit} noValidate>
              <h3>{mine ? 'Edit your review' : 'Write a review'}</h3>
              <RatingInput value={rating} onChange={setRating} />
              <div className="field" style={{ marginTop: 12 }}><label htmlFor="rv-title">Headline (optional)</label><input id="rv-title" className="input" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
              <div className="field"><label htmlFor="rv-body">Your review</label><textarea id="rv-body" className="textarea" maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} /></div>
              {err && <p className="field-error" role="alert">{err}</p>}
              <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? <span className="spinner" /> : null}{mine ? 'Update review' : 'Submit review'}</button>
            </form>
          ) : (
            <p className="muted"><Link to="/login" state={{ from: `/products/${product.slug}` }}>Log in</Link> to rate this product and share your thoughts.</p>
          )}
        </div>
        <div>
          {loading && !list.length && <PageLoader />}
          {!loading && !list.length && <EmptyState icon="star" title="No reviews yet">Be the first to share how this product works for you.</EmptyState>}
          <ul className="review-list">
            {list.map((r) => (
              <li key={r._id} className="card">
                <div className="row"><Stars value={r.rating} /><strong>{r.title || 'Review'}</strong></div>
                <p style={{ margin: '8px 0' }}>{r.comment}</p>
                <div className="row small muted">
                  <span>{r.user?.name || 'Customer'}</span><span>· {formatDate(r.createdAt)}</span>
                  {r.verifiedPurchase && <span className="badge badge-success">Verified purchase</span>}
                  <span className="spacer" />
                  {(r.user?._id === user?._id || user?.role === 'admin') && <button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(r)}><Icon name="trash" size={14} /> Delete</button>}
                </div>
              </li>
            ))}
          </ul>
          {pagination?.hasNext && <button type="button" className="btn btn-secondary" disabled={loading} onClick={() => load(page + 1, false)}>Show more reviews</button>}
        </div>
      </div>
    </section>
  );
}

export default function ProductDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const cart = useCart();
  const wish = useWishlist();
  const toast = useToast();
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState([]);

  const { data, loading, error, reload } = useAsync(async () => {
    const p = (await productApi.get(slug)).data.product;
    const rel = await productApi.related(p._id).catch(() => ({ data: { products: [] } }));
    return { product: p, related: rel.data.products };
  }, [slug]);
  const product = data?.product;
  useDocumentTitle(product?.name || 'Product');

  useEffect(() => { setQty(1); setImg(0); }, [slug]);
  useEffect(() => {
    if (!product) return;
    const ids = getRecentIds().filter((id) => id !== product._id).slice(0, 4);
    pushRecent(product._id);
    if (ids.length) productApi.byIds(ids).then((r) => setRecent(ids.map((id) => r.data.products.find((p) => p._id === id)).filter(Boolean))).catch(() => {});
    else setRecent([]);
  }, [product?._id]); // eslint-disable-line

  if (loading) return <div className="container page"><PageLoader /></div>;
  if (error?.status === 404) return <div className="container page"><EmptyState icon="search" title="We couldn't find that product" actions={<Link to="/products" className="btn btn-primary">Browse products</Link>}>It may have been removed or the link is incorrect.</EmptyState></div>;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;

  const inCart = cart.quantityOf(product._id);
  const limit = Math.min(product.stock, MAX_QTY);
  const room = Math.max(0, limit - inCart);
  const out = product.stock <= 0;
  const maxSelectable = Math.max(1, room);

  const addToCart = async (goCheckout) => {
    setBusy(true);
    try {
      await cart.add(product, qty);
      if (goCheckout) navigate('/checkout'); else { toast.success(`${qty} × ${product.name} added to cart`); setQty(1); }
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="container page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link><span>/</span>
        <Link to={`/products?category=${product.category?.slug}`}>{product.category?.name}</Link><span>/</span>
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="pd-grid">
        <div className="gallery">
          <div className="gallery-main"><Img src={product.images[img]} alt={`${product.name}, image ${img + 1} of ${product.images.length}`} loading="eager" /></div>
          {product.images.length > 1 && (
            <ul className="gallery-thumbs" aria-label="Product images">
              {product.images.map((src, i) => (
                <li key={src}><button type="button" className={i === img ? 'active' : ''} aria-label={`Show image ${i + 1}`} aria-pressed={i === img} onClick={() => setImg(i)}><Img src={src} alt="" /></button></li>
              ))}
            </ul>
          )}
        </div>
        <div className="pd-info">
          <span className="muted small">{product.category?.name}{product.brand ? ` · ${product.brand}` : ''}</span>
          <h1>{product.name}</h1>
          <Rating value={product.rating} count={product.numReviews} />
          <div style={{ margin: '14px 0 6px' }}><Price product={product} large /></div>
          <p className="small muted">Inclusive of all discounts. 18% GST is added at checkout.</p>
          <p className="pd-desc">{product.description}</p>
          <div className="row" style={{ margin: '8px 0 16px' }}>
            <StockNote stock={product.stock} />
            {inCart > 0 && <span className="badge badge-brand">{inCart} in your cart</span>}
          </div>

          {!out && (
            <div className="row" style={{ gap: 14, marginBottom: 14 }}>
              <QuantitySelector value={Math.min(qty, maxSelectable)} onChange={(v) => setQty(Math.max(1, Math.min(v, maxSelectable)))} max={maxSelectable} disabled={room === 0} />
              <span className="small muted">{room === 0 ? 'You have the maximum quantity in your cart' : `Up to ${room} more`}</span>
            </div>
          )}
          <div className="row">
            <button type="button" className="btn btn-primary btn-lg" disabled={out || busy || room === 0} onClick={() => addToCart(false)}>
              {busy ? <span className="spinner" /> : <Icon name="cart" size={18} />} {out ? 'Out of stock' : 'Add to cart'}
            </button>
            <button type="button" className="btn btn-accent btn-lg" disabled={out || busy || (room === 0 && inCart === 0)} onClick={() => (room === 0 ? navigate('/checkout') : addToCart(true))}>Buy now</button>
            <button type="button" className={`btn btn-secondary btn-icon btn-lg ${wish.has(product._id) ? 'wish-on' : ''}`} aria-pressed={wish.has(product._id)} aria-label={wish.has(product._id) ? 'Remove from wishlist' : 'Save to wishlist'} onClick={() => wish.toggle(product)}>
              <Icon name="heart" size={20} fill={wish.has(product._id)} />
            </button>
          </div>

          <ul className="pd-perks">
            <li><Icon name="truck" size={18} /> Free shipping over ₹999, otherwise ₹79</li>
            <li><Icon name="shield" size={18} /> Cancel any time before it ships</li>
          </ul>
          <dl className="pd-meta">
            <div><dt>SKU</dt><dd>{product.sku}</dd></div>
            {product.brand && <div><dt>Brand</dt><dd>{product.brand}</dd></div>}
            <div><dt>Category</dt><dd>{product.category?.name}</dd></div>
            {product.discountPrice != null && <div><dt>You save</dt><dd>{money(product.price - product.discountPrice)}</dd></div>}
          </dl>
        </div>
      </div>

      <Reviews product={product} onChanged={reload} />

      {data.related.length > 0 && (
        <section className="home-section" style={{ paddingBottom: 0 }}>
          <h2>You may also like</h2>
          <div className="grid-products">{data.related.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        </section>
      )}
      {recent.length > 0 && (
        <section className="home-section" style={{ paddingBottom: 0 }}>
          <h2>Recently viewed</h2>
          <div className="grid-products">{recent.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        </section>
      )}
    </div>
  );
}
