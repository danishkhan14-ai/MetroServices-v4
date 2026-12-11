import React from 'react';
import { Service } from '../types.ts';
import { Link } from '../lib/router.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useFavourites } from '../lib/favorites.ts';
import ServiceImage from './ServiceImage.tsx';

export const CATEGORY_TONE: Record<string, string> = {
  SOCIAL: 'bg-blue-600', EVENT: 'bg-violet-600', HOME: 'bg-amber-600',
};
export const CATEGORY_LABEL: Record<string, string> = {
  SOCIAL: 'Documents', EVENT: 'Events', HOME: 'Home & Civil',
};

/** One card, used everywhere (Popular, Listing, Related, Favourites) so every view stays consistent. */
const ServiceCard: React.FC<{ service: Service; dark: boolean; rank?: number }> = ({ service: s, dark, rank }) => {
  const { t } = useI18n();
  const { toggle, isFav } = useFavourites();
  const fav = isFav(s.id);
  const share = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const url = `${window.location.origin}/service/${s.id}`;
    const text = `${s.name} — METRO ALL IN SERVICES, Bidar`;
    try {
      if (navigator.share) { await navigator.share({ title: s.name, text, url }); return; }
      await navigator.clipboard.writeText(url);
    } catch { /* user cancelled share sheet — not an error */ }
  };
  return (
    <article className={`group relative rounded-[1.75rem] border overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-indigo-500/10 ${dark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-slate-200 shadow-sm hover:shadow-xl'}`}>
      <Link to={`/service/${s.id}`} className="block" aria-label={`${s.name} — ${s.description}`}>
        <div className="relative h-44 overflow-hidden">
          <ServiceImage src={s.image} category={s.category} alt={`${s.name} in Bidar — METRO ALL IN SERVICES`} icon={s.icon} width={600} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" aria-hidden="true" />
          <span className={`absolute top-3 left-3 text-white text-[10px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest shadow-lg ${CATEGORY_TONE[s.category]}`}>{CATEGORY_LABEL[s.category]}</span>
          {rank ? <span className="absolute top-3 right-12 bg-white/95 text-slate-900 text-[10px] font-black px-2.5 py-1.5 rounded-full shadow-lg">#{rank} Trending</span> : null}
          {s.meta && (
            <span className="absolute bottom-3 left-3 bg-black/60 backdrop-blur text-white text-xs font-bold px-2.5 py-1 rounded-full">★ {s.meta.rating.toFixed(1)} · {s.meta.reviews} reviews</span>
          )}
        </div>
      </Link>
      <button type="button" onClick={() => toggle(s.id)} aria-pressed={fav} aria-label={fav ? `Remove ${s.name} from favourites` : `Save ${s.name} to favourites`}
        className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center text-lg shadow-lg transition-all hover:scale-110 active:scale-90 ${fav ? 'bg-rose-500 text-white' : 'bg-white/95 text-slate-700'}`}>
        {fav ? '♥' : '♡'}
      </button>
      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start gap-3 mb-2">
          <span className={`w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center text-2xl ${dark ? 'bg-[#0F172A]' : 'bg-indigo-50'}`} aria-hidden="true">{s.icon}</span>
          <h3 className={`text-[17px] font-extrabold leading-snug ${dark ? 'text-white' : 'text-slate-900'}`}>{s.name}</h3>
        </div>
        <p className="text-[13px] leading-relaxed mb-4 opacity-65 line-clamp-2 flex-1">{s.description}</p>
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-700/60">
          <div>
            {s.meta && <p className="text-sm font-black text-indigo-600 dark:text-indigo-300">{s.meta.priceFrom}<span className="text-[10px] font-bold opacity-60">*</span></p>}
            {s.meta && <p className="text-[11px] opacity-55 font-semibold">⏱ {s.meta.duration}</p>}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={share} aria-label={`Share ${s.name}`} className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-600 flex items-center justify-center hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors" title="Share">↗</button>
            <Link to={`/service/${s.id}`} className="px-4 py-2.5 rounded-full bg-indigo-600 text-white text-xs font-black uppercase tracking-wide hover:bg-indigo-700 active:scale-95 transition-all shadow-lg shadow-indigo-500/25">
              {s.priority === 'HIGH' ? t('svc.high') : t('req.submit')} →
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};
export default ServiceCard;
