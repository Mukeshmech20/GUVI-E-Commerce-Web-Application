export const ORDER_STATUS = {
  pending: { label: 'Pending', badge: 'badge-warning' },
  confirmed: { label: 'Confirmed', badge: 'badge-info' },
  processing: { label: 'Processing', badge: 'badge-info' },
  shipped: { label: 'Shipped', badge: 'badge-brand' },
  delivered: { label: 'Delivered', badge: 'badge-success' },
  cancelled: { label: 'Cancelled', badge: 'badge-danger' },
};
export const TIMELINE_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
export const NEXT_STATUS = { pending: ['confirmed', 'cancelled'], confirmed: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: ['delivered'], delivered: [], cancelled: [] };
export const PAYMENT_LABEL = { cod: 'Cash on delivery', demo_card: 'Demo card payment (simulated)' };
export const MAX_QTY = 10;
export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'popular', label: 'Most popular' },
  { value: 'rating', label: 'Top rated' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];
export const INDIAN_STATES = ['Andhra Pradesh', 'Karnataka', 'Kerala', 'Tamil Nadu', 'Telangana', 'Maharashtra', 'Gujarat', 'Rajasthan', 'Delhi', 'Uttar Pradesh', 'West Bengal', 'Madhya Pradesh', 'Bihar', 'Odisha', 'Punjab', 'Haryana', 'Assam', 'Goa', 'Other'];
