import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import Img from './Img';
import Price from './Price';
import Rating from './Rating';
import StockNote from './StockNote';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { discountPercent } from '../utils/format';

export default function ProductCard({ product }) {
  const cart = useCart();
  const wish = useWishlist();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const out = product.stock <= 0;
  const off = discountPercent(product);
  const wished = wish.has(product._id);

  const add = async () => {
    setBusy(true);
    try { await cart.add(product, 1); toast.success(`${product.name} added to cart`); }
    catch (e) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  return (
    <article className="pcard">
      <Link to={`/products/${product.slug}`} className="pcard-media" aria-label={`View ${product.name}`} tabIndex={-1}>
        <Img src={product.images?.[0]} alt="" />
      </Link>
      <div className="pcard-tag">
        {off > 0 && <span className="badge badge-success">{off}% off</span>}
        {out && <span className="badge badge-danger">Sold out</span>}
      </div>
      <button type="button" className={`pcard-wish ${wished ? 'on' : ''}`} aria-pressed={wished} aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`} onClick={() => wish.toggle(product)}>
        <Icon name="heart" size={18} />
      </button>
      <div className="pcard-body">
        <span className="pcard-cat">{product.category?.name}{product.brand ? ` · ${product.brand}` : ''}</span>
        <Link to={`/products/${product.slug}`} className="pcard-name">{product.name}</Link>
        <Rating value={product.rating} count={product.numReviews} />
        <div className="pcard-foot">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <Price product={product} />
          </div>
          <StockNote stock={product.stock} />
          <div className="pcard-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={add} disabled={out || busy}>
              {busy ? <span className="spinner" /> : <Icon name="cart" size={16} />} {out ? 'Unavailable' : 'Add to cart'}
            </button>
            <Link to={`/products/${product.slug}`} className="btn btn-secondary btn-sm">View</Link>
          </div>
        </div>
      </div>
    </article>
  );
}
