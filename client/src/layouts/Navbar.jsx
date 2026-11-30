import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import SearchBox from '../components/SearchBox';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Kadai home">
      <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#0f6e68" /><path d="M18 22h28l-3 22H21z" fill="#fff" /><path d="M25 22c0-8 14-8 14 0" fill="none" stroke="#f5a623" strokeWidth="4" strokeLinecap="round" /></svg>
      <span>Kadai</span>
    </Link>
  );
}

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const cart = useCart();
  const wish = useWishlist();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  const [acct, setAcct] = useState(false);
  const acctRef = useRef(null);

  useEffect(() => { setMenu(false); setAcct(false); }, [location.pathname]);
  useEffect(() => {
    const off = (e) => { if (acctRef.current && !acctRef.current.contains(e.target)) setAcct(false); };
    const esc = (e) => { if (e.key === 'Escape') { setAcct(false); setMenu(false); } };
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, []);
  useEffect(() => { document.body.style.overflow = menu ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [menu]);

  const doLogout = async () => {
    await logout();
    toast.success('You have been logged out');
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button type="button" className="btn btn-ghost btn-icon nav-burger" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}><Icon name="menu" /></button>
        <Logo />
        <nav className="nav-links" aria-label="Main">
          <NavLink to="/products" end>Shop</NavLink>
          <Link to="/products?featured=true">Featured</Link>
        </nav>
        <div className="nav-search"><SearchBox /></div>
        <div className="nav-actions">
          <Link to="/wishlist" className="btn btn-ghost btn-icon" aria-label={`Wishlist${wish.ids.length ? `, ${wish.ids.length} items` : ''}`}>
            <Icon name="heart" />{wish.ids.length > 0 && <span className="count-badge">{wish.ids.length}</span>}
          </Link>
          <Link to="/cart" className="btn btn-ghost btn-icon" aria-label={`Cart, ${cart.count} items`}>
            <Icon name="cart" />{cart.count > 0 && <span className="count-badge">{cart.count}</span>}
          </Link>
          {user ? (
            <div className="acct" ref={acctRef}>
              <button type="button" className="btn btn-secondary btn-sm acct-btn" aria-haspopup="menu" aria-expanded={acct} onClick={() => setAcct((a) => !a)}>
                <span className="avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span>
                <span className="acct-name">{user.name.split(' ')[0]}</span><Icon name="chevron-down" size={16} />
              </button>
              {acct && (
                <div className="menu" role="menu">
                  <div className="menu-head"><strong>{user.name}</strong><span className="small muted">{user.email}</span></div>
                  {isAdmin && <Link role="menuitem" to="/admin"><Icon name="chart" size={16} /> Admin dashboard</Link>}
                  <Link role="menuitem" to="/orders"><Icon name="package" size={16} /> My orders</Link>
                  <Link role="menuitem" to="/profile"><Icon name="user" size={16} /> Profile & addresses</Link>
                  <Link role="menuitem" to="/wishlist"><Icon name="heart" size={16} /> Wishlist</Link>
                  <button role="menuitem" type="button" onClick={doLogout}><Icon name="log-out" size={16} /> Log out</button>
                </div>
              )}
            </div>
          ) : (
            <div className="row" style={{ gap: 6 }}>
              <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
              <Link to="/register" className="btn btn-primary btn-sm nav-signup">Sign up</Link>
            </div>
          )}
        </div>
      </div>

      {menu && (
        <div className="drawer-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setMenu(false); }}>
          <aside className="drawer" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <Logo />
              <button type="button" className="btn btn-ghost btn-icon" aria-label="Close menu" onClick={() => setMenu(false)}><Icon name="x" /></button>
            </div>
            <SearchBox onDone={() => setMenu(false)} />
            <nav className="drawer-links" aria-label="Mobile">
              <Link to="/products">Shop all</Link>
              <Link to="/products?featured=true">Featured</Link>
              <Link to="/wishlist">Wishlist</Link>
              <Link to="/cart">Cart {cart.count > 0 && `(${cart.count})`}</Link>
              {user ? (
                <>
                  <Link to="/orders">My orders</Link>
                  <Link to="/profile">Profile & addresses</Link>
                  {isAdmin && <Link to="/admin">Admin dashboard</Link>}
                  <button type="button" onClick={doLogout}>Log out</button>
                </>
              ) : (
                <>
                  <Link to="/login">Log in</Link>
                  <Link to="/register">Create account</Link>
                </>
              )}
            </nav>
          </aside>
        </div>
      )}
    </header>
  );
}
