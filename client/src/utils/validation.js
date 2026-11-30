export const isEmail = (v) => /^\S+@\S+\.\S+$/.test(String(v || '').trim());
export const isPhone = (v) => /^[6-9]\d{9}$/.test(String(v || '').trim());
export const isPin = (v) => /^\d{6}$/.test(String(v || '').trim());
export const passwordProblem = (v) => {
  if (!v || v.length < 8) return 'Use at least 8 characters';
  if (!/[A-Za-z]/.test(v)) return 'Include at least one letter';
  if (!/\d/.test(v)) return 'Include at least one number';
  return '';
};
export const slugToTitle = (s) => String(s || '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
