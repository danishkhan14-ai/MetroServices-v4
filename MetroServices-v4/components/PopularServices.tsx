import React from 'react';
import { Theme } from '../types.ts';
import { useServices } from '../context/ServicesContext.tsx';
import { useI18n } from '../lib/i18n.tsx';
import ServiceCard from './ServiceCard.tsx';

const PopularServices: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { trending } = useServices();
  const { t } = useI18n();
  if (!trending.length) return null;
  return (
    <section className={`py-16 md:py-20 px-4 md:px-8 ${isDark ? 'bg-[#0F172A]' : 'bg-white'}`}>
      <div className="max-w-7xl mx-auto">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-3">
            <span className="inline-block px-4 py-1.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-[10px] font-black uppercase tracking-widest">{t('pop.badge')}</span>
            <h2 className={`font-display text-4xl md:text-5xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {t('pop.title')} <span className="text-gradient">{t('pop.title2')}</span>
            </h2>
            <p className={`text-base max-w-xl opacity-70 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t('pop.desc')}</p>
          </div>
          <a href="/services" className="text-sm font-black text-indigo-600 hover:underline">View all 131 services →</a>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {trending.slice(0, 8).map((s) => <ServiceCard key={s.id} service={s} dark={isDark} rank={s.trendingRank} />)}
        </div>
        <p className="mt-6 text-[11px] opacity-50 font-semibold">* Prices are indicative and confirmed on call. Ratings show typical feedback for that service area.</p>
      </div>
    </section>
  );
};
export default PopularServices;
