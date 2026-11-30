import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { userApi } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [ids, setIds] = useState([]);
  const userId = user?._id;

  useEffect(() => {
    if (!userId) { setIds([]); return; }
    userApi.wishlist().then((r) => setIds(r.data.ids)).catch(() => {});
  }, [userId]);

  const toggle = useCallback(async (product) => {
    if (!userId) {
      toast.info('Log in to save items to your wishlist.');
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    const has = ids.includes(product._id);
    try {
      const r = has ? await userApi.removeWish(product._id) : await userApi.addWish(product._id);
      setIds(r.data.ids);
      toast.success(has ? 'Removed from wishlist' : 'Saved to wishlist');
    } catch (e) { toast.error(e.message); }
  }, [userId, ids, toast, navigate, location]);

  const value = useMemo(() => ({ ids, has: (id) => ids.includes(id), toggle }), [ids, toggle]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}
export const useWishlist = () => useContext(WishlistContext);
