import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import EmptyState, { ErrorState } from '../components/EmptyState';
import { ProductGridSkeleton } from '../components/Skeletons';
import useAsync from '../hooks/useAsync';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useWishlist } from '../context/WishlistContext';
import { userApi } from '../services/api';

export default function Wishlist() {
  useDocumentTitle('Wishlist');
  const wish = useWishlist();
  const { data, loading, error, reload } = useAsync(() => userApi.wishlist(), []);
  const products = (data?.data.products || []).filter((p) => wish.has(p._id) || loading);
  return (
    <div className="container page">
      <div className="page-head"><h1>Your wishlist</h1></div>
      {loading && <ProductGridSkeleton count={4} />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && products.length === 0 && (
        <EmptyState icon="heart" title="Nothing saved yet" actions={<Link to="/products" className="btn btn-primary">Browse products</Link>}>Tap the heart on any product to keep it here for later.</EmptyState>
      )}
      {!loading && products.length > 0 && <div className="grid-products">{products.map((p) => <ProductCard key={p._id} product={p} />)}</div>}
    </div>
  );
}
