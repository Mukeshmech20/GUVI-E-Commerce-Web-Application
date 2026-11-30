export default function StockNote({ stock }) {
  if (stock <= 0) return <span className="stock-note out">Out of stock</span>;
  if (stock <= 5) return <span className="stock-note low">Only {stock} left</span>;
  return <span className="stock-note in">In stock</span>;
}
