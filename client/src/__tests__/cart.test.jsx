import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';

vi.mock('../services/api', () => ({
  cartApi: { get: vi.fn(), merge: vi.fn(), add: vi.fn(), update: vi.fn(), remove: vi.fn(), clear: vi.fn() },
  productApi: { byIds: vi.fn(async () => ({ data: { products: [] } })) },
}));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: null, loading: false }) }));
vi.mock('../context/ToastContext', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }) }));

import { CartProvider, useCart } from '../context/CartContext';

const product = { _id: 'p1', name: 'Test Lamp', slug: 'test-lamp', images: ['/x.svg'], price: 1000, discountPrice: 800, finalPrice: 800, stock: 3, sku: 'T1' };
let cart;
function Probe() { cart = useCart(); return <output data-testid="count">{cart.count}</output>; }
const mount = () => render(<CartProvider><Probe /></CartProvider>);

describe('guest cart', () => {
  beforeEach(() => { localStorage.clear(); });

  it('adds items, increments quantity and persists to localStorage', async () => {
    mount();
    await waitFor(() => expect(cart.loading).toBe(false));
    await act(() => cart.add(product, 1));
    await act(() => cart.add(product, 1));
    expect(screen.getByTestId('count')).toHaveTextContent('2');
    expect(JSON.parse(localStorage.getItem('kadai.cart.v1'))[0].quantity).toBe(2);
  });

  it('refuses to exceed available stock', async () => {
    mount();
    await waitFor(() => expect(cart.loading).toBe(false));
    await act(() => cart.add(product, 3));
    await expect(cart.add(product, 1)).rejects.toThrow(/Only 3/);
    expect(cart.count).toBe(3);
  });

  it('refuses out-of-stock products', async () => {
    mount();
    await waitFor(() => expect(cart.loading).toBe(false));
    await expect(cart.add({ ...product, stock: 0 }, 1)).rejects.toThrow(/out of stock/i);
  });

  it('updates quantity and removes items', async () => {
    mount();
    await waitFor(() => expect(cart.loading).toBe(false));
    await act(() => cart.add(product, 1));
    await act(() => cart.setQty('p1', 2));
    expect(cart.count).toBe(2);
    await act(() => cart.remove('p1'));
    expect(cart.count).toBe(0);
    expect(JSON.parse(localStorage.getItem('kadai.cart.v1'))).toEqual([]);
  });

  it('restores a saved cart on load', async () => {
    localStorage.setItem('kadai.cart.v1', JSON.stringify([{ product, quantity: 2 }]));
    mount();
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('2'));
  });
});
