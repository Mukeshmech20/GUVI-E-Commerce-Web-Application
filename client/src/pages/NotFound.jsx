import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return <div className="container page"><EmptyState icon="search" title="That page doesn't exist" actions={<><Link to="/" className="btn btn-primary">Go to home</Link><Link to="/products" className="btn btn-secondary">Browse products</Link></>}>The link may be old or mistyped.</EmptyState></div>;
}
