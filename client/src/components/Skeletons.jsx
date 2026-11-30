export function ProductCardSkeleton() {
  return (
    <div className="pcard" aria-hidden="true">
      <div className="pcard-media skeleton" style={{ borderRadius: 0 }} />
      <div className="pcard-body">
        <div className="skeleton skeleton-line" style={{ width: '40%' }} />
        <div className="skeleton skeleton-line" style={{ width: '90%' }} />
        <div className="skeleton skeleton-line" style={{ width: '60%' }} />
        <div className="skeleton" style={{ height: 36, marginTop: 12 }} />
      </div>
    </div>
  );
}
export const ProductGridSkeleton = ({ count = 8 }) => (
  <div className="grid-products" role="status" aria-label="Loading products">
    {Array.from({ length: count }, (_, i) => <ProductCardSkeleton key={i} />)}
  </div>
);
export const PageLoader = () => <div className="page-loader" role="status" aria-label="Loading"><span className="spinner" /></div>;
export const TableSkeleton = ({ rows = 5 }) => (
  <div role="status" aria-label="Loading" style={{ padding: 16 }}>
    {Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton" style={{ height: 40, marginBottom: 10 }} />)}
  </div>
);
