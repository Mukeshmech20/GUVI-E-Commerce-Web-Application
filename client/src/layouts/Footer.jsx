import { Link } from 'react-router-dom';
import { Logo } from './Navbar';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Logo />
          <p className="muted small" style={{ marginTop: 12, maxWidth: 320 }}>Everyday goods across electronics, fashion, home and fitness, with clear prices and easy cancellations.</p>
        </div>
        <div>
          <h4>Shop</h4>
          <ul>
            <li><Link to="/products">All products</Link></li>
            <li><Link to="/products?featured=true">Featured</Link></li>
            <li><Link to="/products?sort=popular">Best sellers</Link></li>
            <li><Link to="/products?sort=newest">New arrivals</Link></li>
          </ul>
        </div>
        <div>
          <h4>Your account</h4>
          <ul>
            <li><Link to="/orders">My orders</Link></li>
            <li><Link to="/wishlist">Wishlist</Link></li>
            <li><Link to="/profile">Profile & addresses</Link></li>
            <li><Link to="/cart">Cart</Link></li>
          </ul>
        </div>
        <div>
          <h4>Good to know</h4>
          <ul className="small muted">
            <li>Free shipping on orders over ₹999</li>
            <li>Cancel any order before it ships</li>
            <li>Prices exclude tax; 18% GST is added at checkout</li>
          </ul>
        </div>
      </div>
      <div className="container footer-base small muted">
        <span>© {new Date().getFullYear()} Kadai. Built as a Full Stack Engineering project.</span>
        <span>Demo store: payments are simulated and no real orders are fulfilled.</span>
      </div>
    </footer>
  );
}
