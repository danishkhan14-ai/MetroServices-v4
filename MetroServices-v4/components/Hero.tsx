import React, { useState } from 'react';
import { Theme } from '../types.ts';
import { Link, useRouter } from '../lib/router.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useServices } from '../context/ServicesContext.tsx';
import { CONTACT_PHONE } from '../lib/config.ts';
import ServiceImage from './ServiceImage.tsx';
import { ServiceCategory } from '../types.ts';

/**
 * v4 Hero — completely redesigned:
 * - Search first (the #1 thing visitors do), with live suggestions.
 * - Split layout: copy + search on the left, a real photo collage on the right
 *   (the old full-width marquee is kept below, smaller, as a gallery strip).
 * - Honest trust row: 131 services, 3 areas, no login needed — no invented counters.
 */
const Hero: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { t } = useI18n();
  const { services } = useServices();
  const { navigate } = useRouter();
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const suggestions = needle
    ? services.filter(s => s.name.toLowerCase().includes(needle) || s.description.toLowerCase().includes(needle)).slice(0, 5)
    : [];
  const go = (to: string) => navigate(to);
  const counts = {
    SOCIAL: services.filter(s => s.category === ServiceCategory.SOCIAL).length,
    EVENT: services.filter(s => s.category === ServiceCategory.EVENT).length,
    HOME: services.filter(s => s.category === ServiceCategory.HOME).length,
  };
  const collage = [
    { id: 'e6', label: 'Weddings' }, { id: 'h41', label: 'Construction' },
    { id: 's1', label: 'Passport' }, { id: 'e4', label: 'Catering' },
  ].map(x => services.find(s => s.id === x.id)).filter((s): s is NonNullable<typeof s> => !!s);

  return (
    <div className={`relative overflow-hidden ${isDark ? 'bg-[#0F172A]' : 'bg-gradient-to-b from-indigo-50/80 via-white to-white'}`}>
      <div className="absolute -top-32 -right-32 w-[480px] h-[480px] rounded-full bg-indigo-500/15 blur-[120px] pointer-events-none" aria-hidden="true" />
      <div className="absolute top-64 -left-32 w-[380px] h-[380px] rounded-full bg-amber-400/15 blur-[120px] pointer-events-none" aria-hidden="true" />

      <div className="relative max-w-7xl mx-auto px-4 md:px-8 pt-12 md:pt-20 pb-14 grid lg:grid-cols-2 gap-12 items-center">
        <div className="animate-fade-up">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/5 text-indigo-600 dark:text-indigo-300 text-[11px] font-black uppercase tracking-[0.18em]">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500" />
            </span>
            {t('hero.badge')} · Bidar
          </div>
          <h1 className={`font-display text-[44px] leading-[0.95] sm:text-6xl md:text-7xl font-extrabold tracking-tight mt-5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Every service<br />Bidar needs.<br /><span className="text-gradient italic">One Metro call.</span>
          </h1>
          <p className={`mt-5 text-base md:text-lg leading-relaxed max-w-xl ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {t('hero.desc')} <span className="font-bold text-indigo-600 dark:text-indigo-300">{t('hero.strong')}</span>
          </p>

          {/* Search first */}
          <form className="mt-7 relative max-w-xl" role="search" onSubmit={e => { e.preventDefault(); go(needle ? `/services?q=${encodeURIComponent(needle)}` : '/services'); }}>
            <label htmlFor="hero-search" className="sr-only">{t('svc.search')}</label>
            <input id="hero-search" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('svc.search')}
              autoComplete="off"
              className={`w-full pl-12 pr-28 py-4 md:py-5 rounded-2xl border-2 text-[15px] font-medium outline-none focus:border-indigo-500 shadow-xl shadow-indigo-500/10 transition-all ${isDark ? 'bg-[#1E293B] border-[#334155] text-white placeholder:text-slate-400' : 'bg-white border-indigo-100 text-slate-900 placeholder:text-slate-400'}`} />
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl" aria-hidden="true">🔍</span>
            <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-black hover:bg-indigo-700 active:scale-95 transition-all shadow-lg shadow-indigo-500/30">Search</button>
            {suggestions.length > 0 && (
              <ul className={`absolute z-30 left-0 right-0 top-full mt-2 rounded-2xl border shadow-2xl overflow-hidden ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-slate-200'}`}>
                {suggestions.map(s => (
                  <li key={s.id}>
                    <Link to={`/service/${s.id}`} className={`flex items-center gap-3 px-4 py-3 text-sm font-semibold hover:bg-indigo-50 dark:hover:bg-slate-700/50 ${isDark ? 'text-white' : 'text-slate-800'}`}>
                      <span aria-hidden="true">{s.icon}</span><span className="flex-1 text-left">{s.name}</span>
                      <span className="text-xs font-bold text-indigo-500">Book →</span>
                    </Link>
                  </li>
                ))}
                <li><Link to={`/services?q=${encodeURIComponent(needle)}`} className="block px-4 py-3 text-sm font-black text-indigo-600 bg-indigo-50/60 dark:bg-indigo-900/20 text-center">See all results for “{q.trim()}” →</Link></li>
              </ul>
            )}
          </form>

          <div className="mt-5 flex flex-wrap gap-2">
            {(['Passport', 'Catering', 'Red Bricks', 'AC Service'] as const).map(term => (
              <button key={term} type="button" onClick={() => go(`/services?q=${encodeURIComponent(term)}`)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-all hover:border-indigo-400 hover:text-indigo-600 ${isDark ? 'border-[#334155] text-slate-300' : 'border-slate-200 text-slate-600 bg-white'}`}>{term}</button>
            ))}
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link to="/services" className="px-8 py-4 rounded-2xl bg-indigo-600 text-white font-black text-base shadow-xl shadow-indigo-500/30 hover:bg-indigo-700 hover:scale-[1.02] active:scale-95 transition-all text-center">{t('hero.cta1')} →</Link>
            <a href={`tel:${CONTACT_PHONE}`} className={`px-8 py-4 rounded-2xl font-black text-base border-2 text-center transition-all hover:bg-indigo-500/5 ${isDark ? 'border-[#334155] text-white' : 'border-slate-200 text-slate-900'}`}>📞 {t('req.call')}</a>
            <Link to="/track" className={`px-8 py-4 rounded-2xl font-black text-base border-2 text-center transition-all hover:bg-indigo-500/5 ${isDark ? 'border-[#334155] text-white' : 'border-slate-200 text-slate-900'}`}>🔎 Track request</Link>
          </div>

          <dl className="mt-9 grid grid-cols-3 max-w-md gap-4">
            {[[`${services.length || 131}+`, 'Services'], [`${counts.SOCIAL}`, 'Documents'], [`${counts.EVENT + counts.HOME}`, 'Events & Home']].map(([v, l]) => (
              <div key={l}>
                <dt className="sr-only">{l}</dt>
                <dd className={`font-display text-2xl md:text-3xl font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>{v}</dd>
                <dd className="text-[11px] font-bold uppercase tracking-widest opacity-50">{l}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs font-semibold opacity-60">✓ No login needed &nbsp;·&nbsp; ✓ We call you back &nbsp;·&nbsp; ✓ Prices confirmed on call</p>
        </div>

        {/* Photo collage — real, distinct photos, each labelled */}
        <div className="relative animate-fade-up stagger-2 hidden md:block" aria-hidden="false">
          <div className="grid grid-cols-2 gap-4">
            {collage.map((s, i) => (
              <Link key={s.id} to={`/service/${s.id}`} className={`group relative rounded-[1.75rem] overflow-hidden shadow-2xl shadow-indigo-500/10 block ${i % 2 === 1 ? 'mt-10' : ''}`}>
                <ServiceImage src={s.image} category={s.category} alt={`${s.name} in Bidar`} icon={s.icon} width={500} className="w-full h-56 lg:h-64 object-cover group-hover:scale-105 transition-transform duration-700" eager={i < 2} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <p className="absolute bottom-4 left-4 text-white font-display font-bold">{s.name}</p>
                <span className="absolute bottom-4 right-4 bg-white/90 text-slate-900 text-[11px] font-black px-2.5 py-1 rounded-full">Book →</span>
              </Link>
            ))}
          </div>
          <div className={`absolute -bottom-5 left-6 right-6 rounded-2xl shadow-xl px-5 py-4 flex items-center gap-4 ${isDark ? 'bg-[#1E293B] border border-[#334155]' : 'bg-white border border-slate-100'}`}>
            <span className="text-3xl" aria-hidden="true">📍</span>
            <div><p className="font-black text-sm">Based in Bidar</p><p className="text-xs opacity-60 font-semibold">Chidri Road, Bidar – 585403 · Serving the whole city</p></div>
            <Link to="/services" className="ml-auto shrink-0 text-xs font-black text-indigo-600">Explore →</Link>
          </div>
        </div>
      </div>

      {/* Category pills */}
      <div className="relative max-w-7xl mx-auto px-4 md:px-8 pb-12">
        <div className="grid grid-cols-3 gap-3 md:gap-4">
          {([
            { to: '/services/social', n: counts.SOCIAL, label: 'Documentation', sub: 'Passport · Certificates · Ration', tone: 'from-blue-600 to-blue-500' },
            { to: '/services/event', n: counts.EVENT, label: 'Events & Catering', sub: 'Weddings · Catering · Decor', tone: 'from-violet-600 to-purple-500' },
            { to: '/services/home', n: counts.HOME, label: 'Home & Construction', sub: 'Bricks · Cement · Repairs', tone: 'from-amber-600 to-orange-500' },
          ] as const).map(c => (
            <Link key={c.to} to={c.to} className={`group rounded-3xl bg-gradient-to-br ${c.tone} text-white p-4 md:p-6 shadow-xl hover:-translate-y-1 transition-transform`}>
              <p className="font-display text-2xl md:text-4xl font-extrabold">{c.n}</p>
              <p className="font-bold text-sm md:text-base mt-1">{c.label}</p>
              <p className="text-[11px] md:text-xs opacity-80 font-medium hidden sm:block">{c.sub}</p>
              <p className="text-[11px] font-black uppercase tracking-widest mt-2 opacity-90 group-hover:gap-2 flex items-center gap-1">View <span aria-hidden="true">→</span></p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};
export default Hero;
