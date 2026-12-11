import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Service } from '../types.ts';
import { SERVICES as FALLBACK, POPULAR_IDS, SERVICE_IMAGES, CATEGORY_IMAGES, metaFor } from '../components/constants.tsx';
import { supabase, isConfigured } from '../lib/supabase.ts';

// Image priority: image uploaded by admin > bundled default for that service > category image.
// v4: every bundled service now has its OWN photo (131 unique), so the category photo is only a last resort.
const withImage = (s: Service, uploaded?: string | null): Service => ({
  ...s,
  image: uploaded || SERVICE_IMAGES[s.id] || CATEGORY_IMAGES[s.category],
  meta: s.meta ?? metaFor(s.id, s.category),
});

const fallback: Service[] = FALLBACK.map(s => {
  const r = POPULAR_IDS.indexOf(s.id);
  return withImage({ ...s, isActive: true, isTrending: r >= 0, trendingRank: r >= 0 ? r + 1 : 0 });
});

export const mapService = (r: any): Service => withImage({
  id: r.id, name: r.name, category: r.category, description: r.description, icon: r.icon,
  priority: r.priority ?? undefined, isTrending: r.is_trending, trendingRank: r.trending_rank, isActive: r.is_active,
}, r.image_url);

interface Ctx { services: Service[]; allServices: Service[]; trending: Service[]; ready: boolean; refresh: () => Promise<void>; }
const C = createContext<Ctx>({ services: fallback, allServices: fallback, trending: [], ready: true, refresh: async () => {} });
export const useServices = () => useContext(C);

export const ServicesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [all, setAll] = useState<Service[]>(fallback);
  // BUG FIX (v4): `ready` used to start as `!isConfigured` — true on a broken/unconfigured
  // build, so RequestForm showed "not found" instead of "loading" while the live list
  // was still fetching. It now starts false whenever a live fetch is possible.
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    if (!isConfigured) { setReady(true); return; }
    try {
      const { data, error } = await supabase.from('services').select('*').order('sort_order');
      if (!error && data && data.length) setAll(data.map(mapService));
    } catch { /* offline — keep the bundled list, still mark ready so the page renders */ }
    setReady(true);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    if (!isConfigured) return;
    const { data } = supabase.auth.onAuthStateChange((event) => { if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setTimeout(refresh, 0); });
    return () => data.subscription.unsubscribe();
  }, [refresh]);

  const services = all.filter(s => s.isActive !== false);
  const trending = services.filter(s => s.isTrending).sort((a, b) => (a.trendingRank || 999) - (b.trendingRank || 999));
  return <C.Provider value={{ services, allServices: all, trending, ready, refresh }}>{children}</C.Provider>;
};
