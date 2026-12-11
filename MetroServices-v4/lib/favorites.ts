import { useCallback, useEffect, useState } from 'react';
import { getStored, setStored } from './storage.ts';

const KEY = 'metro:favourites:v1';

/** Favourite services, stored locally (safe when storage is blocked). */
export const useFavourites = () => {
  const [ids, setIds] = useState<string[]>(() => {
    try {
      const raw = getStored(KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch { return []; }
  });
  useEffect(() => { setStored(KEY, JSON.stringify(ids)); }, [ids]);
  const toggle = useCallback((id: string) => {
    setIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  }, []);
  const isFav = useCallback((id: string) => ids.includes(id), [ids]);
  return { ids, toggle, isFav, count: ids.length };
};

/** Recently-viewed service ids (max 8, most recent first). */
export const useRecentlyViewed = () => {
  const [ids, setIds] = useState<string[]>(() => {
    try {
      const raw = getStored('metro:recent:v1');
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch { return []; }
  });
  const push = useCallback((id: string) => {
    setIds(prev => {
      const next = [id, ...prev.filter(x => x !== id)].slice(0, 8);
      setStored('metro:recent:v1', JSON.stringify(next));
      return next;
    });
  }, []);
  return { ids, push };
};
