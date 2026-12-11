import React from 'react';
import { Theme, ServiceCategory, CATEGORY_SLUG } from '../types.ts';
import { Link } from '../lib/router.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useServices } from '../context/ServicesContext.tsx';
import ServiceImage from './ServiceImage.tsx';

const HomeServicesOverview: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { t } = useI18n();
  const { services } = useServices();
  const count = (c: ServiceCategory) => services.filter(s => s.category === c).length;
  const categories = [
    { id: ServiceCategory.SOCIAL, title: t('cat.social.title'), lines: t('cat.social.lines'), needs: t('cat.social.needs'), gradient: 'from-blue-700/85 to-blue-950/95', accent: 'bg-blue-400', img: services.find(s => s.id === 's1'), n: count(ServiceCategory.SOCIAL) },
    { id: ServiceCategory.EVENT, title: t('cat.event.title'), lines: t('cat.event.lines'), needs: t('cat.event.needs'), gradient: 'from-violet-700/85 to-violet-950/95', accent: 'bg-violet-400', img: services.find(s => s.id === 'e6'), n: count(ServiceCategory.EVENT) },
    { id: ServiceCategory.HOME, title: t('cat.home.title'), lines: t('cat.home.lines'), needs: t('cat.home.needs'), gradient: 'from-amber-700/85 to-amber-950/95', accent: 'bg-amber-400', img: services.find(s => s.id === 'h41'), n: count(ServiceCategory.HOME) },
  ];
  return (
    <section className={`py-16 md:py-20 px-4 md:px-8 ${isDark ? 'bg-[#0F172A]' : 'bg-slate-50'}`}>
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12 space-y-3">
          <h2 className={`font-display text-4xl md:text-5xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {t('adv.title')} <span className="text-gradient">{t('adv.title2')}</span>
          </h2>
          <p className={`text-lg max-w-2xl mx-auto opacity-70 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t('adv.desc')}</p>
        </div>
        <div className="grid lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <Link key={cat.id} to={`/services/${CATEGORY_SLUG[cat.id]}`}
              className="group relative min-h-[440px] rounded-[2rem] overflow-hidden shadow-2xl transition-all hover:-translate-y-2 block">
              {cat.img && <ServiceImage src={cat.img.image} category={cat.id} alt={cat.title} icon="🏠" width={800} className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" />}
              <div className={`absolute inset-0 bg-gradient-to-t ${cat.gradient} opacity-90 group-hover:opacity-95 transition-opacity`} aria-hidden="true" />
              <div className="relative h-full min-h-[440px] flex flex-col justify-end p-8 text-white space-y-3">
                <span className="inline-flex w-fit px-3 py-1.5 rounded-full bg-white/20 backdrop-blur text-xs font-black">{cat.n} services</span>
                <div className={`w-14 h-1.5 rounded-full ${cat.accent}`} aria-hidden="true" />
                <h3 className="font-display text-3xl md:text-4xl font-extrabold leading-tight">{cat.title}</h3>
                <p className="text-sm font-medium opacity-90 leading-relaxed">{cat.lines}</p>
                <div className="pt-4 border-t border-white/20">
                  <p className="text-[10px] uppercase font-black tracking-widest text-white/70 mb-1">{t('cat.protocol')}</p>
                  <p className="text-xs font-bold leading-relaxed opacity-90">{cat.needs}</p>
                </div>
                <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest group-hover:gap-3 transition-all">{t('cat.enter')} →</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};
export default HomeServicesOverview;
