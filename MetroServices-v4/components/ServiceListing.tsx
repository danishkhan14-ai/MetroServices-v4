import React, { useEffect, useMemo, useState } from 'react';
import { Service, ServiceCategory, Theme } from '../types.ts';
import { useServices } from '../context/ServicesContext.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';
import { CONTACT_PHONE, waLink } from '../lib/config.ts';
import { Link, useRouter } from '../lib/router.tsx';
import { useFavourites } from '../lib/favorites.ts';
import ServiceCard from './ServiceCard.tsx';

const PAGE = 24;
type Sort = 'popular' | 'az' | 'priceAsc' | 'priceDesc' | 'rating';

const parsePrice = (s: Service): number => {
  const m = s.meta?.priceFrom.match(/[\d,]+/);
  return m ? parseInt(m[0].replace(/,/g, ''), 10) : 999999;
};

const ServiceListing: React.FC<{ theme: Theme; category?: ServiceCategory; favouritesOnly?: boolean }> = ({ theme, category, favouritesOnly }) => {
  const isDark = theme === 'dark';
  const { services } = useServices();
  const { t } = useI18n();
  const { search } = useRouter();
  const { ids: favIds } = useFavourites();
  const [q, setQ] = useState(search.get('q') || '');
  const [sort, setSort] = useState<Sort>('popular');
  const [shown, setShown] = useState(PAGE);

  // Keep the box in sync when the Hero search (or a shared link) passes ?q=
  useEffect(() => { setQ(search.get('q') || ''); }, [search]);
  useEffect(() => { setShown(PAGE); }, [q, category, sort, favouritesOnly]);

  const title = favouritesOnly ? 'My Favourites' : category === ServiceCategory.SOCIAL ? t('svc.social') : category === ServiceCategory.EVENT ? t('svc.event') : category === ServiceCategory.HOME ? t('svc.home') : t('svc.all');
  useSeo(title, `${title} in Bidar. Search ${services.length}+ services and raise a request in one minute.`);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let out = services.filter(s =>
      (!category || s.category === category) &&
      (!favouritesOnly || favIds.includes(s.id)) &&
      (!needle || s.name.toLowerCase().includes(needle) || s.description.toLowerCase().includes(needle) || s.category.toLowerCase().includes(needle)));
    if (sort === 'az') out = [...out].sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'priceAsc') out = [...out].sort((a, b) => parsePrice(a) - parsePrice(b));
    else if (sort === 'priceDesc') out = [...out].sort((a, b) => parsePrice(b) - parsePrice(a));
    else if (sort === 'rating') out = [...out].sort((a, b) => (b.meta?.rating || 0) - (a.meta?.rating || 0));
    else out = [...out].sort((a, b) => (a.trendingRank || 999) - (b.trendingRank || 999));
    return out;
  }, [services, category, q, sort, favouritesOnly, favIds]);

  const tabs: [string, string, ServiceCategory | undefined][] = [
    ['/services', t('svc.tab.all'), undefined],
    ['/services/social', t('svc.tab.social'), ServiceCategory.SOCIAL],
    ['/services/event', t('svc.tab.event'), ServiceCategory.EVENT],
    ['/services/home', t('svc.tab.home'), ServiceCategory.HOME],
  ];
  const counts = (c?: ServiceCategory) => services.filter(s => !c || s.category === c).length;

  return (
    <div className={`p-4 md:p-8 min-h-screen animate-fade-in ${isDark ? 'bg-[#0F172A]' : 'bg-slate-50'}`}>
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="font-display text-3xl md:text-4xl font-extrabold mb-2 tracking-tight">{title}</h1>
          <p className="opacity-60 text-sm mb-6">{t('svc.showing', { n: list.length })} · {services.length} services in Bidar</p>
          <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {tabs.map(([to, label, cat]) => (
                <Link key={to} to={to}
                  className={`px-5 py-2.5 rounded-full text-[11px] font-black uppercase tracking-widest whitespace-nowrap transition-all ${category === cat && !favouritesOnly ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : isDark ? 'bg-[#1E293B] text-slate-200' : 'bg-white border border-slate-200 text-slate-700'}`}>
                  {label} · {counts(cat)}
                </Link>
              ))}
              <Link to="/favourites" className={`px-5 py-2.5 rounded-full text-[11px] font-black uppercase tracking-widest whitespace-nowrap ${favouritesOnly ? 'bg-rose-500 text-white' : isDark ? 'bg-[#1E293B] text-slate-200' : 'bg-white border border-slate-200 text-slate-700'}`}>♥ Favourites · {favIds.length}</Link>
            </div>
            <div className="flex gap-2 w-full lg:w-auto">
              <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('svc.search')} aria-label={t('svc.search')}
                className={`flex-1 lg:w-72 px-5 py-3 rounded-2xl border outline-none focus:ring-2 focus:ring-indigo-500 text-sm ${isDark ? 'bg-[#1E293B] border-[#334155] text-white' : 'bg-white border-slate-200'}`} />
              <label className="sr-only" htmlFor="sort">Sort services</label>
              <select id="sort" value={sort} onChange={e => setSort(e.target.value as Sort)}
                className={`px-4 py-3 rounded-2xl border text-sm font-bold outline-none cursor-pointer ${isDark ? 'bg-[#1E293B] border-[#334155] text-white' : 'bg-white border-slate-200'}`}>
                <option value="popular">Most popular</option>
                <option value="rating">Highest rated</option>
                <option value="priceAsc">Price: low to high</option>
                <option value="priceDesc">Price: high to low</option>
                <option value="az">Name: A to Z</option>
              </select>
              <a href={waLink('Hello, I need help choosing a service.')} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"
                className="bg-[#25D366] text-white px-4 rounded-2xl flex items-center justify-center hover:scale-105 transition-transform text-xl">💬</a>
            </div>
          </div>
          {q && <p className="mt-4 text-sm">Results for “<strong>{q}</strong>” — <button type="button" onClick={() => setQ('')} className="text-indigo-600 font-bold underline">clear search</button></p>}
        </header>

        {list.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4" aria-hidden="true">🔍</p>
            <p className="font-bold text-lg mb-2">{favouritesOnly ? 'No favourites yet.' : t('svc.none')}</p>
            <p className="opacity-60 text-sm mb-6">{favouritesOnly ? 'Tap the heart on any service card to save it here.' : 'Try a different word, or call us — we may still be able to help.'}</p>
            {favouritesOnly
              ? <a href="/services" className="inline-block bg-indigo-600 text-white px-8 py-3 rounded-2xl font-black">Browse services →</a>
              : <a href={`tel:${CONTACT_PHONE}`} className="inline-block bg-indigo-600 text-white px-8 py-3 rounded-2xl font-black">📞 {t('req.call')}</a>}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {list.slice(0, shown).map((s: Service) => <ServiceCard key={s.id} service={s} dark={isDark} rank={s.trendingRank} />)}
          </div>
        )}
        {list.length > shown && (
          <div className="text-center mt-10">
            <button onClick={() => setShown(n => n + PAGE)} className={`px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-widest border ${isDark ? 'border-[#334155] text-white' : 'border-slate-200 bg-white'}`}>
              Show {Math.min(PAGE, list.length - shown)} more ({list.length - shown} left)
            </button>
          </div>
        )}
        <p className="text-center mt-8 text-[11px] opacity-50 font-semibold">* Prices are indicative and confirmed on call. Ratings reflect typical feedback for that service area.</p>
      </div>
    </div>
  );
};
export default ServiceListing;
