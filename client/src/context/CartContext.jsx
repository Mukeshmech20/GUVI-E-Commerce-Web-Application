import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { cartApi, productApi } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { MAX_QTY } from '../utils/constants';

const CartContext = createContext(null);
const LS_KEY = 'kadai.cart.v1';

const readGuest = () => { try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; } catch { return []; } };
const writeGuest = (items) => { try { localStorage.setItem(LS_KEY, JSON.stringify(items)); } catch { /* ignore */ } };
const snapshot = (p) => ({ _id: p._id, name: p.name, slug: p.slug, images: p.images, price: p.price, discountPrice: p.discountPrice, finalPrice: p.finalPrice, stock: p.stock, sku: p.sku });
const limitFor = (p) => Math.min(p.stock, MAX_QTY);
const limitMessage = (p) => (p.stock <= 0 ? `${p.name} is out of stock` : p.stock < MAX_QTY ? `Only ${p.stock} of ${p.name} left in stock` : `You can buy at most ${MAX_QTY} of ${p.name} per order`);

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]); // [{ product, quantity }]
  const [loading, setLoading] = useState(true);
  const userId = user?._id;
  const lastSynced = useRef(undefined);

  // Load the right cart whenever the shopper changes (guest <-> account), merging a guest cart on login.
  useEffect(() => {
    if (authLoading) return undefined;
    if (lastSynced.current === (userId || null)) return undefined;
    lastSynced.current = userId || null;
    let alive = true;
    setLoading(true);
    (async () => {
      try {
        if (userId) {
          const guest = readGuest();
          let res;
          if (guest.length) {
            res = await cartApi.merge(guest.map((g) => ({ productId: g.product._id, quantity: g.quantity })));
            writeGuest([]);
            if (res.message && alive) toast.info(res.message);
          } else {
            res = await cartApi.get();
          }
          if (alive) setItems(res.data.items);
        } else {
          const guest = readGuest();
          if (!guest.length) { if (alive) setItems([]); return; }
          setItems(guest);
          const fresh = await productApi.byIds(guest.map((g) => g.product._id));
          const byId = Object.fromEntries(fresh.data.products.map((p) => [p._id, p]));
          const refreshed = guest.filter((g) => byId[g.product._id]).map((g) => ({ product: snapshot(byId[g.product._id]), quantity: Math.max(1, Math.min(g.quantity, limitFor(byId[g.product._id]) || 1)) }));
          writeGuest(refreshed);
          if (alive) setItems(refreshed);
        }
      } catch {
        if (alive && !userId) setItems(readGuest());
      } finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; };
  }, [userId, authLoading, toast]);

  const persistGuest = (next) => { writeGuest(next); setItems(next); };

  const add = useCallback(async (product, quantity = 1) => {
    if (userId) {
      const res = await cartApi.add(product._id, quantity);
      setItems(res.data.items);
      return;
    }
    const current = readGuest();
    const line = current.find((i) => i.product._id === product._id);
    const next = (line ? line.quantity : 0) + quantity;
    if (next > limitFor(product)) throw new Error(limitMessage(product));
    persistGuest(line ? current.map((i) => (i === line ? { ...i, quantity: next, product: snapshot(product) } : i)) : [...current, { product: snapshot(product), quantity: next }]);
  }, [userId]);

  const setQty = useCallback(async (productId, quantity) => {
    if (userId) {
      const res = await cartApi.update(productId, quantity);
      setItems(res.data.items);
      return;
    }
    const current = readGuest();
    const line = current.find((i) => i.product._id === productId);
    if (!line) return;
    if (quantity > limitFor(line.product)) throw new Error(limitMessage(line.product));
    persistGuest(current.map((i) => (i === line ? { ...i, quantity } : i)));
  }, [userId]);

  const remove = useCallback(async (productId) => {
    if (userId) {
      const res = await cartApi.remove(productId);
      setItems(res.data.items);
      return;
    }
    persistGuest(readGuest().filter((i) => i.product._id !== productId));
  }, [userId]);

  const clear = useCallback(async () => {
    if (userId) await cartApi.clear();
    else writeGuest([]);
    setItems([]);
  }, [userId]);

  const reload = useCallback(async () => {
    if (!userId) return;
    const res = await cartApi.get();
    setItems(res.data.items);
  }, [userId]);

  // After an order is placed the server has already emptied the cart; just mirror that locally.
  const resetLocal = useCallback(() => setItems([]), []);

  const value = useMemo(() => ({
    items, loading, count: items.reduce((s, i) => s + i.quantity, 0), add, setQty, remove, clear, reload, resetLocal,
    quantityOf: (id) => items.find((i) => i.product._id === id)?.quantity || 0,
  }), [items, loading, add, setQty, remove, clear, reload, resetLocal]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export const useCart = () => useContext(CartContext);
