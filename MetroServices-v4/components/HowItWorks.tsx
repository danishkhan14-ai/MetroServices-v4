import React from 'react';
import { Theme } from '../types.ts';
import { useI18n } from '../lib/i18n.tsx';
import { Link } from '../lib/router.tsx';

const HowItWorks: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { t } = useI18n();
  const steps = [
    { n: '1', icon: '🔍', title: 'Find your service', desc: 'Search 131 services, save favourites, compare prices and timings.' },
    { n: '2', icon: '📝', title: t('how.1.t'), desc: t('how.1.d') },
    { n: '3', icon: '📞', title: t('how.2.t'), desc: t('how.2.d') },
    { n: '4', icon: '✅', title: 'Track it live', desc: 'Follow your request with its ID — worker assigned, on the way, done. No login needed to track.' },
  ];
  return (
    <section className={`py-16 md:py-20 px-4 md:px-8 border-y ${isDark ? 'bg-[#0F172A] border-[#334155]' : 'bg-white border-slate-200'}`}>
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight">{t('how.title')}</h2>
          <p className="opacity-60 mt-3">{t('how.desc')}</p>
        </div>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map(s => (
            <li key={s.n} className={`relative p-7 rounded-[1.75rem] border text-center transition-all hover:-translate-y-1 ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-slate-50 border-slate-200'}`}>
              <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-2xl mb-4 shadow-lg shadow-indigo-500/30" aria-hidden="true">{s.icon}</div>
              <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600 mb-2">Step {s.n}</p>
              <h3 className="font-display text-base font-bold mb-2">{s.title}</h3>
              <p className="text-sm opacity-70 leading-relaxed">{s.desc}</p>
            </li>
          ))}
        </ol>
        <p className="text-center mt-8"><Link to="/track" className="text-sm font-black text-indigo-600 hover:underline">Already raised a request? Track it here →</Link></p>
      </div>
    </section>
  );
};
export default HowItWorks;
