const KEY = 'kadai.recent.v1';
export const getRecentIds = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
export const pushRecent = (id) => {
  try { localStorage.setItem(KEY, JSON.stringify([id, ...getRecentIds().filter((x) => x !== id)].slice(0, 12))); } catch { /* storage unavailable */ }
};
