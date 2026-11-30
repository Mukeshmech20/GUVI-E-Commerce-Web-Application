import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const login = vi.fn();
let mockUser = null;
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: mockUser, loading: false, login, isAdmin: mockUser?.role === 'admin' }) }));
vi.mock('../context/ToastContext', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }) }));
vi.mock('../context/CartContext', () => ({ useCart: () => ({ add: vi.fn(), quantityOf: () => 0, count: 0, items: [] }) }));
vi.mock('../context/WishlistContext', () => ({ useWishlist: () => ({ has: () => false, toggle: vi.fn(), ids: [] }) }));

import Login from '../pages/Login';
import ProductCard from '../components/ProductCard';
import { ProtectedRoute, AdminRoute } from '../components/RouteGuards';

const wrap = (ui, path = '/') => render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>);

describe('Login page', () => {
  it('shows validation errors and does not call the API for empty input', async () => {
    wrap(<Login />);
    await userEvent.click(screen.getByRole('button', { name: /^log in$/i }));
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/enter your password/i)).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('submits trimmed credentials and can toggle password visibility', async () => {
    login.mockResolvedValueOnce({ name: 'Test User' });
    wrap(<Login />);
    await userEvent.type(screen.getByLabelText('Email'), ' me@test.dev ');
    const pw = screen.getByLabelText('Password');
    await userEvent.type(pw, 'Secret123');
    expect(pw).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(pw).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: /^log in$/i }));
    await waitFor(() => expect(login).toHaveBeenCalledWith('me@test.dev', 'Secret123'));
  });

  it('shows the server error message when login fails', async () => {
    login.mockRejectedValueOnce(new Error('Invalid email or password'));
    wrap(<Login />);
    await userEvent.type(screen.getByLabelText('Email'), 'me@test.dev');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /^log in$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });
});

describe('ProductCard', () => {
  const base = { _id: 'a', name: 'Cable', slug: 'cable', images: ['/c.svg'], price: 500, finalPrice: 500, stock: 4, rating: 4, numReviews: 2, category: { name: 'Gadgets' } };
  it('shows low-stock notice and enabled add button', () => {
    wrap(<ProductCard product={{ ...base, stock: 4 }} />);
    expect(screen.getByText('Only 4 left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add to cart/i })).toBeEnabled();
  });
  it('disables the add button when sold out', () => {
    wrap(<ProductCard product={{ ...base, stock: 0 }} />);
    expect(screen.getByRole('button', { name: /unavailable/i })).toBeDisabled();
    expect(screen.getAllByText(/out of stock|sold out/i).length).toBeGreaterThan(0);
  });
});

describe('route guards', () => {
  const routes = (
    <Routes>
      <Route path="/login" element={<div>LOGIN PAGE</div>} />
      <Route path="/secret" element={<ProtectedRoute><div>SECRET</div></ProtectedRoute>} />
      <Route path="/admin" element={<AdminRoute><div>ADMIN AREA</div></AdminRoute>} />
    </Routes>
  );
  it('redirects guests to login', () => {
    mockUser = null;
    wrap(routes, '/secret');
    expect(screen.getByText('LOGIN PAGE')).toBeInTheDocument();
  });
  it('lets logged-in users through protected routes', () => {
    mockUser = { name: 'U', role: 'user' };
    wrap(routes, '/secret');
    expect(screen.getByText('SECRET')).toBeInTheDocument();
  });
  it('blocks non-admins from the admin area', () => {
    mockUser = { name: 'U', role: 'user', email: 'u@x.dev', addresses: [] };
    wrap(<Routes><Route path="/admin" element={<AdminRoute><div>ADMIN AREA</div></AdminRoute>} /></Routes>, '/admin');
    expect(screen.queryByText('ADMIN AREA')).not.toBeInTheDocument();
    expect(screen.getByText(/admins only/i)).toBeInTheDocument();
  });
  it('allows admins into the admin area', () => {
    mockUser = { name: 'A', role: 'admin' };
    wrap(routes, '/admin');
    expect(screen.getByText('ADMIN AREA')).toBeInTheDocument();
  });
});
