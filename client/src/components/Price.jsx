import { money, discountPercent } from '../utils/format';

export default function Price({ product, large }) {
  const off = discountPercent(product);
  return (
    <span className={`price ${large ? 'lg' : ''}`}>
      <span className="now">{money(product.finalPrice ?? product.price)}</span>
      {off > 0 && (
        <>
          <span className="was"><span className="sr-only">Original price </span>{money(product.price)}</span>
          <span className="off">{off}% off</span>
        </>
      )}
    </span>
  );
}
