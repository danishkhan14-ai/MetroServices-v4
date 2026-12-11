import React from 'react';
import { Theme } from '../types.ts';
import { Link } from '../lib/router.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { ADDRESS, CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_PRETTY } from '../lib/config.ts';

const Footer: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { t } = useI18n();
  const linkCls = 'hover:text-blue-600 transition-colors';

  return (
    <footer className={`pt-20 pb-24 md:pb-12 border-t ${isDark ? 'bg-[#0F172A] border-[#334155] text-white' : 'bg-white border-[#E2E8F0] text-[#1E293B]'}`}>
      <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-20 mb-16">
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-700 to-blue-400 flex items-center justify-center text-white shadow-2xl">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-8 h-8" aria-hidden="true"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" /></svg>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-black italic tracking-tighter leading-none">METRO</span>
              <span className="text-[10px] uppercase tracking-[0.4em] font-black opacity-40">ALL IN SERVICES</span>
            </div>
          </div>
          <p className="text-sm opacity-60 leading-relaxed font-medium">{t('ft.tagline')}</p>
          <p className="text-xs opacity-60 font-semibold">🕘 Mon–Sat, 9am–7pm · 131 services in Bidar</p>
        </div>

        <div>
          <h3 className="font-black mb-8 text-[10px] uppercase tracking-[0.3em] text-blue-600">{t('ft.verticals')}</h3>
          <ul className="space-y-4 text-xs font-black uppercase tracking-widest opacity-70">
            <li><Link to="/services/social" className={linkCls}>{t('ft.docs')}</Link></li>
            <li><Link to="/services/event" className={linkCls}>{t('ft.events')}</Link></li>
            <li><Link to="/services/home" className={linkCls}>{t('ft.civil')}</Link></li>
            <li><Link to="/services" className={linkCls}>{t('ft.all')}</Link></li>
            <li><Link to="/track" className={linkCls}>Track a request</Link></li>
            <li><Link to="/favourites" className={linkCls}>My favourites</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-black mb-8 text-[10px] uppercase tracking-[0.3em] text-blue-600">{t('ft.company')}</h3>
          <ul className="space-y-4 text-xs font-black uppercase tracking-widest opacity-70">
            <li><Link to="/about" className={linkCls}>{t('ft.vision')}</Link></li>
            <li><Link to="/insights" className={linkCls}>{t('ft.insights')}</Link></li>
            <li><Link to="/contact" className={linkCls}>{t('ft.consult')}</Link></li>
            <li><Link to="/privacy" className={linkCls}>{t('ft.privacy')}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-black mb-8 text-[10px] uppercase tracking-[0.3em] text-blue-600">{t('ft.contact')}</h3>
          <ul className="space-y-5 text-sm">
            <li className="flex gap-4"><span className="opacity-40">{t('ft.hq')}:</span><span className="opacity-80 font-bold">{ADDRESS}</span></li>
            <li className="flex gap-4"><span className="opacity-40">PH:</span><a href={`tel:${CONTACT_PHONE}`} className="font-black text-blue-600">{CONTACT_PHONE_PRETTY}</a></li>
            <li className="flex gap-4"><span className="opacity-40">EM:</span><a href={`mailto:${CONTACT_EMAIL}`} className="opacity-80 font-bold break-all">{CONTACT_EMAIL}</a></li>
          </ul>
        </div>
      </div>

      <div className={`max-w-7xl mx-auto px-4 md:px-8 pt-10 border-t flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] font-black uppercase tracking-[0.3em] opacity-40 ${isDark ? 'border-[#334155]' : 'border-[#E2E8F0]'}`}>
        <span>© {new Date().getFullYear()} METRO ALL IN SERVICES. {t('ft.rights')}</span>
        <Link to="/privacy" className={linkCls}>{t('ft.privacy')}</Link>
      </div>
    </footer>
  );
};

export default Footer;
