// localStorage can throw (blocked cookies, some private modes, embedded browsers).
// These helpers never throw, so the site cannot white-screen because of storage.
export const getStored = (key: string): string | null => {
  try { return localStorage.getItem(key); } catch { return null; }
};
export const setStored = (key: string, value: string): void => {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
};
