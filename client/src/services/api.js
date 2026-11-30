import axios from 'axios';

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true, // the session lives in an HttpOnly cookie, never in JS-readable storage
  timeout: 20000,
});

// Normalise every failure into an Error with a friendly message and optional field errors.
http.interceptors.response.use(
  (res) => res,
  (error) => {
    const res = error.response;
    const err = new Error(
      res?.data?.message ||
        (error.code === 'ECONNABORTED' ? 'The request took too long. Please try again.' : 'Cannot reach the server. Check your connection and try again.')
    );
    err.status = res?.status;
    err.fieldErrors = res?.data?.errors || {};
    const url = error.config?.url || '';
    if (res?.status === 401 && !/\/auth\/(login|register|me|forgot|reset)/.test(url)) {
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    return Promise.reject(err);
  }
);

const unwrap = (p) => p.then((r) => r.data);

export const authApi = {
  register: (body) => unwrap(http.post('/auth/register', body)),
  login: (body) => unwrap(http.post('/auth/login', body)),
  logout: () => unwrap(http.post('/auth/logout')),
  me: () => unwrap(http.get('/auth/me')),
  updateProfile: (body) => unwrap(http.put('/auth/profile', body)),
  changePassword: (body) => unwrap(http.put('/auth/password', body)),
  forgotPassword: (email) => unwrap(http.post('/auth/forgot-password', { email })),
  resetPassword: (token, password) => unwrap(http.post(`/auth/reset-password/${token}`, { password })),
};

export const productApi = {
  list: (params) => unwrap(http.get('/products', { params })),
  get: (idOrSlug) => unwrap(http.get(`/products/${idOrSlug}`)),
  related: (id) => unwrap(http.get(`/products/${id}/related`)),
  suggestions: (q, signal) => unwrap(http.get('/products/suggestions', { params: { q }, signal })),
  byIds: (ids) => unwrap(http.get('/products/by-ids', { params: { ids: ids.join(',') } })),
  create: (body) => unwrap(http.post('/products', body)),
  update: (id, body) => unwrap(http.put(`/products/${id}`, body)),
  remove: (id) => unwrap(http.delete(`/products/${id}`)),
  reviews: (id, params) => unwrap(http.get(`/products/${id}/reviews`, { params })),
  addReview: (id, body) => unwrap(http.post(`/products/${id}/reviews`, body)),
  deleteReview: (id) => unwrap(http.delete(`/reviews/${id}`)),
};

export const categoryApi = {
  list: () => unwrap(http.get('/categories')),
  create: (body) => unwrap(http.post('/categories', body)),
  update: (id, body) => unwrap(http.put(`/categories/${id}`, body)),
  remove: (id) => unwrap(http.delete(`/categories/${id}`)),
};

export const cartApi = {
  get: () => unwrap(http.get('/cart')),
  add: (productId, quantity = 1) => unwrap(http.post('/cart/items', { productId, quantity })),
  update: (productId, quantity) => unwrap(http.put(`/cart/items/${productId}`, { quantity })),
  remove: (productId) => unwrap(http.delete(`/cart/items/${productId}`)),
  clear: () => unwrap(http.delete('/cart')),
  merge: (items) => unwrap(http.post('/cart/merge', { items })),
};

export const orderApi = {
  quote: (items, couponCode) => unwrap(http.post('/orders/quote', { items: items.map((i) => ({ productId: i.product._id, quantity: i.quantity })), couponCode: couponCode || undefined })),
  create: (body) => unwrap(http.post('/orders', body)),
  mine: (params) => unwrap(http.get('/orders', { params })),
  get: (id) => unwrap(http.get(`/orders/${id}`)),
  cancel: (id, reason) => unwrap(http.put(`/orders/${id}/cancel`, { reason })),
  adminList: (params) => unwrap(http.get('/orders/admin/all', { params })),
  adminStatus: (id, status, note) => unwrap(http.put(`/orders/${id}/status`, { status, note })),
};

export const userApi = {
  addresses: () => unwrap(http.get('/users/addresses')),
  addAddress: (body) => unwrap(http.post('/users/addresses', body)),
  updateAddress: (id, body) => unwrap(http.put(`/users/addresses/${id}`, body)),
  deleteAddress: (id) => unwrap(http.delete(`/users/addresses/${id}`)),
  wishlist: () => unwrap(http.get('/wishlist')),
  addWish: (id) => unwrap(http.post(`/wishlist/${id}`)),
  removeWish: (id) => unwrap(http.delete(`/wishlist/${id}`)),
};

export const adminApi = {
  stats: () => unwrap(http.get('/admin/stats')),
  users: (params) => unwrap(http.get('/admin/users', { params })),
  updateUser: (id, body) => unwrap(http.put(`/admin/users/${id}`, body)),
  coupons: () => unwrap(http.get('/admin/coupons')),
  createCoupon: (body) => unwrap(http.post('/admin/coupons', body)),
  updateCoupon: (id, body) => unwrap(http.put(`/admin/coupons/${id}`, body)),
  deleteCoupon: (id) => unwrap(http.delete(`/admin/coupons/${id}`)),
};

export default http;
