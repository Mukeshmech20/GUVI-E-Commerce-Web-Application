import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import Icon from '../components/Icon';
import ErrorBoundary from '../components/ErrorBoundary';
import { Logo } from './Navbar';
import { useAuth } from '../context/AuthContext';

const LINKS = [
  { to: '/admin', label: 'Overview', icon: 'chart', end: true },
  { to: '/admin/products', label: 'Products', icon: 'box' },
  { to: '/admin/categories', label: 'Categories', icon: 'grid' },
  { to: '/admin/orders', label: 'Orders', icon: 'package' },
  { to: '/admin/users', label: 'Users', icon: 'users' },
  { to: '/admin/coupons', label: 'Coupons', icon: 'percent' },
];

export default function AdminLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  return (
    <div className="admin-shell">
      <a href="#admin-main" className="skip-link">Skip to content</a>
      <aside className="admin-side">
        <Logo />
        <span className="badge badge-brand" style={{ margin: '10px 0 18px' }}>Admin</span>
        <nav aria-label="Admin">
          {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end}><Icon name={l.icon} size={18} />{l.label}</NavLink>)}
        </nav>
        <div className="admin-side-foot">
          <Link to="/" className="btn btn-secondary btn-sm btn-block"><Icon name="home" size={16} /> View store</Link>
          <span className="small muted" style={{ marginTop: 10, display: 'block', overflowWrap: 'anywhere' }}>{user?.email}</span>
        </div>
      </aside>
      <main id="admin-main" className="admin-main" tabIndex={-1}>
        <ErrorBoundary key={pathname}><Outlet /></ErrorBoundary>
      </main>
    </div>
  );
}
