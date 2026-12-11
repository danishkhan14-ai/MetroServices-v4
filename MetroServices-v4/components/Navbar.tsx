import React, { useState } from 'react';
import { Theme } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { Link, useRouter } from '../lib/router.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { LANGS, Lang } from '../lib/locales.ts';
import NotificationBell from './NotificationBell.tsx';

interface NavbarProps { theme: Theme; setTheme: (t: Theme) => void }

const Navbar: React.FC<NavbarProps> = ({ theme, setTheme }) => {
  const isDark = theme === 'dark';
  const { user, profile, isAdmin, isWorker, signOut } = useAuth();
  const { path, navigate } = useRouter();
  const { t, lang, setLang } = useI18n();
  const [menu, setMenu] = useState(false);

  const navLinks = [
    { name: t('nav.home'), to: '/' },
    { name: t('nav.services'), to: '/services' },
    { name: 'Track', to: '/track' },
    { name: '♥ Favourites', to: '/favourites' },
    { name: t('nav.insights'), to: '/insights' },
    { name: t('nav.about'), to: '/about' },
    { name: t('nav.contact'), to: '/contact' },
  ];
  const active = (to: string) => (to === '/' ? path === '/' : path.startsWith(to));

  const myLink = isAdmin ? { to: '/admin', label: t('nav.admin') } : isWorker ? { to: '/worker', label: t('nav.worker') } : user ? { to: '/account', label: t('nav.account') } : null;
  const firstName = (profile?.full_name || '').split(' ')[0];

  const doLogout = async () => { setMenu(false); navigate('/'); await signOut(); };
  const btnOutline = `px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${isDark ? 'border-[#334155] text-white' : 'border-[#E2E8F0] text-[#1E293B]'}`;

  return (
    <header className={`sticky top-0 z-50 w-full theme-transition shadow-sm border-b ${isDark ? 'bg-[#0F172A] border-[#334155] text-white' : 'bg-white border-[#E2E8F0] text-[#1E293B]'}`}>
      <nav className="px-4 md:px-8 py-3 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-3 group" onClick={() => setMenu(false)} aria-label="METRO ALL IN SERVICES home">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-700 to-blue-400 flex items-center justify-center text-white shadow-xl group-hover:rotate-6 transition-transform">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-6 h-6" aria-hidden="true"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" /></svg>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-black tracking-tighter leading-none italic">METRO</span>
            <span className="text-[10px] uppercase tracking-[0.3em] font-black opacity-60">ALL IN SERVICES</span>
          </div>
        </Link>

        <div className="hidden lg:flex items-center gap-8">
          {navLinks.map(l => (
            <Link key={l.to} to={l.to}
              className={`text-xs uppercase tracking-widest font-black relative py-1 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:bg-blue-600 after:transition-all hover:after:w-full hover:text-blue-600 transition-colors
                ${active(l.to) ? 'text-blue-600 after:w-full' : `after:w-0 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}`}>
              {l.name}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <select aria-label={t('nav.language')} value={lang} onChange={e => setLang(e.target.value as Lang)}
            className={`px-2 py-2.5 rounded-xl text-xs font-bold outline-none cursor-pointer ${isDark ? 'bg-[#1E293B] text-white' : 'bg-[#F1F5F9] text-[#1E293B]'}`}>
            {LANGS.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          <button onClick={() => setTheme(isDark ? 'light' : 'dark')} aria-label={t('common.theme')}
            className={`p-2.5 rounded-xl theme-transition hover:scale-110 ${isDark ? 'bg-[#1E293B] text-yellow-400' : 'bg-[#F1F5F9] text-blue-600'}`}>
            {isDark ? '☀️' : '🌙'}
          </button>
          {user && <NotificationBell theme={theme} />}

          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                {myLink && <Link to={myLink.to} className={isAdmin ? 'bg-orange-600 text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-orange-700' : btnOutline}>{isAdmin ? myLink.label : firstName || myLink.label}</Link>}
                <button onClick={doLogout} className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700">{t('nav.logout')}</button>
              </>
            ) : (
              <>
                <Link to="/login" className={`${btnOutline} hover:bg-blue-500/5`}>{t('nav.login')}</Link>
                <Link to="/signup" className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 shadow-lg shadow-blue-500/20">{t('nav.signup')}</Link>
              </>
            )}
          </div>

          <button onClick={() => setMenu(m => !m)} aria-label={t('nav.menu')} aria-expanded={menu}
            className={`lg:hidden p-2.5 rounded-xl ${isDark ? 'bg-[#1E293B]' : 'bg-[#F1F5F9]'}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5" aria-hidden="true">
              {menu ? <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" /> : <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />}
            </svg>
          </button>
        </div>
      </nav>

      {menu && (
        <div className={`lg:hidden border-t px-4 py-4 space-y-1 animate-slide-down ${isDark ? 'border-[#334155]' : 'border-[#E2E8F0]'}`}>
          {navLinks.map(l => (
            <Link key={l.to} to={l.to} onClick={() => setMenu(false)}
              className={`block px-4 py-3 rounded-xl text-sm font-black uppercase tracking-widest ${active(l.to) ? 'bg-blue-600 text-white' : isDark ? 'hover:bg-[#1E293B]' : 'hover:bg-[#F1F5F9]'}`}>{l.name}</Link>
          ))}
          <div className={`pt-3 mt-2 border-t grid gap-2 ${isDark ? 'border-[#334155]' : 'border-[#E2E8F0]'}`}>
            {user ? (
              <>
                {myLink && <Link to={myLink.to} onClick={() => setMenu(false)} className={`${btnOutline} text-center`}>{myLink.label}</Link>}
                <button onClick={doLogout} className="bg-blue-600 text-white px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest">{t('nav.logout')}</button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenu(false)} className={`${btnOutline} text-center`}>{t('nav.login')}</Link>
                <Link to="/signup" onClick={() => setMenu(false)} className="bg-blue-600 text-white px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest text-center">{t('nav.signup')}</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
