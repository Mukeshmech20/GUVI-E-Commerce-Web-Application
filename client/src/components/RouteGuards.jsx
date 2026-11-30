import { Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './Skeletons';
import EmptyState from './EmptyState';
import Navbar from '../layouts/Navbar';
import Footer from '../layouts/Footer';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

export function AdminRoute({ children }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!isAdmin) {
    return (
      <>
        <Navbar />
        <main className="container page">
          <EmptyState icon="lock" title="Admins only" actions={<Link to="/" className="btn btn-primary">Back to the shop</Link>}>
            Your account does not have permission to open this area.
          </EmptyState>
        </main>
        <Footer />
      </>
    );
  }
  return children;
}
