import React, { useEffect, useState } from 'react';
import { Theme, SLUG_CATEGORY } from './types.ts';
import Navbar from './components/Navbar.tsx';
import Hero from './components/Hero.tsx';
import PopularServices from './components/PopularServices.tsx';
import HomeServicesOverview from './components/HomeServicesOverview.tsx';
import HowItWorks from './components/HowItWorks.tsx';
import ServiceListing from './components/ServiceListing.tsx';
import RequestForm from './components/RequestForm.tsx';
import Blog from './components/Blog.tsx';
import BlogDetail from './components/BlogDetail.tsx';
import About from './components/About.tsx';
import Contact from './components/Contact.tsx';
import Privacy from './components/Privacy.tsx';
import Footer from './components/Footer.tsx';
import Auth from './components/Auth.tsx';
import ResetPassword from './components/ResetPassword.tsx';
import Dashboard from './components/Dashboard.tsx';
import WorkerDashboard from './components/WorkerDashboard.tsx';
import NotificationsPage from './components/NotificationsPage.tsx';
import AdminPanel from './components/admin/AdminPanel.tsx';
import TrackRequest from './components/TrackRequest.tsx';
import Testimonials from './components/Testimonials.tsx';
import FAQ from './components/FAQ.tsx';
import GeminiAssistant from './components/GeminiAssistant.tsx';
import { useAuth } from './context/AuthContext.tsx';
import { Link, useRouter } from './lib/router.tsx';
import { useI18n } from './lib/i18n.tsx';
import { useSeo } from './lib/seo.ts';

const readTheme = (): Theme => {
  try {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch { /* storage blocked */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const safeDecode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

const NotFound: React.FC = () => {
  const { t } = useI18n();
  useSeo('Page not found');
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8">
      <p className="text-7xl font-black text-blue-600 mb-2">404</p>
      <p className="opacity-70 mb-6">{t('req.notfound')}</p>
      <Link to="/" className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-black">{t('nav.home')}</Link>
    </div>
  );
};

const Home: React.FC<{ theme: Theme }> = ({ theme }) => {
  useSeo('');
  return (
    <div className="animate-fade-in">
      <Hero theme={theme} />
      <PopularServices theme={theme} />
      <HomeServicesOverview theme={theme} />
      <HowItWorks theme={theme} />
      <Testimonials theme={theme} />
      <FAQ theme={theme} />
    </div>
  );
};

// Pages that need a login. Waits for the session to load, then sends visitors to /login and back again afterwards.
const Protected: React.FC<{ children: React.ReactNode; allow?: (a: { isAdmin: boolean; isWorker: boolean }) => boolean }> = ({ children, allow }) => {
  const { user, profile, isAdmin, isWorker, loading, reloadProfile } = useAuth();
  const { path, navigate } = useRouter();
  const { t } = useI18n();
  useEffect(() => { if (!loading && !user) navigate(`/login?next=${encodeURIComponent(path)}`, { replace: true }); }, [loading, user, path, navigate]);
  if (loading || !user) return <p className="p-20 text-center opacity-50 min-h-[60vh]">{t('common.loading')}</p>;
  // logged in, but the profile could not be loaded (network error): never leave the visitor on an endless "Loading…"
  if (!profile) {
    return (
      <div className="p-20 text-center min-h-[60vh] space-y-4">
        <p role="alert" className="font-bold text-red-600">{t('common.profileErr')}</p>
        <button onClick={() => reloadProfile()} className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-black">{t('common.retry')}</button>
      </div>
    );
  }
  if (allow && !allow({ isAdmin, isWorker })) return <p className="p-20 text-center font-bold text-red-600 min-h-[60vh]">{t('common.denied')}</p>;
  return <>{children}</>;
};

const App: React.FC = () => {
  const [theme, setTheme] = useState<Theme>(readTheme);
  const { user, isAdmin, isWorker, recovery } = useAuth();
  const { path } = useRouter();
  const { t } = useI18n();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    try { localStorage.setItem('theme', theme); } catch { /* ignore */ }
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', theme === 'dark');       // Tailwind darkMode: 'class'
    document.body.className = theme === 'dark' ? 'bg-[#0F172A] text-[#F1F5F9] antialiased' : 'bg-white text-[#1E293B] antialiased';
  }, [theme]);

  useEffect(() => {
    const on = () => setShowTop(window.scrollY > 400);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  let page: React.ReactNode;
  const seg = path.split('/').filter(Boolean);
  if (path === '/') page = <Home theme={theme} />;
  else if (path === '/services') page = <ServiceListing theme={theme} />;
  else if (path === '/track') page = <TrackRequest theme={theme} />;
  else if (path === '/favourites') page = <ServiceListing theme={theme} favouritesOnly />;
  else if (seg[0] === 'services' && seg.length === 2 && SLUG_CATEGORY[seg[1]]) page = <ServiceListing theme={theme} category={SLUG_CATEGORY[seg[1]]} />;
  else if (seg[0] === 'service' && seg.length === 2) page = <RequestForm key={seg[1]} theme={theme} serviceId={safeDecode(seg[1])} />;
  else if (path === '/insights') page = <Blog theme={theme} />;
  else if (seg[0] === 'insights' && seg.length === 2) page = <BlogDetail theme={theme} serviceId={safeDecode(seg[1])} />;
  else if (path === '/about') page = <About theme={theme} />;
  else if (path === '/contact') page = <Contact theme={theme} />;
  else if (path === '/privacy') page = <Privacy theme={theme} />;
  else if (path === '/login') page = <Auth theme={theme} mode="login" />;
  else if (path === '/signup') page = <Auth theme={theme} mode="signup" />;
  else if (path === '/account') page = <Protected><Dashboard theme={theme} /></Protected>;
  else if (path === '/notifications') page = <Protected><NotificationsPage theme={theme} /></Protected>;
  else if (path === '/worker') page = <Protected allow={a => a.isWorker || a.isAdmin}><WorkerDashboard theme={theme} /></Protected>;
  else if (path === '/admin') page = <Protected allow={a => a.isAdmin}><AdminPanel theme={theme} /></Protected>;
  else page = <NotFound />;
  if (recovery) page = <ResetPassword theme={theme} />;        // arrived from a reset-password email

  const dest = isAdmin ? '/admin' : isWorker ? '/worker' : '/account';
  const tabs = [
    { to: '/', icon: '🏠', label: t('nav.home'), on: path === '/' },
    { to: '/services', icon: '🛠️', label: t('nav.services'), on: path.startsWith('/service') },
    { to: '/track', icon: '🔎', label: 'Track', on: path === '/track' },
    user ? { to: dest, icon: isAdmin ? '⚙️' : isWorker ? '📋' : '👤', label: isAdmin ? t('nav.admin') : isWorker ? t('nav.worker') : t('nav.account'), on: path === dest }
         : { to: '/login', icon: '👤', label: t('nav.login'), on: path === '/login' || path === '/signup' },
  ];

  return (
    <div className="min-h-screen theme-transition overflow-x-hidden flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[500] focus:bg-blue-600 focus:text-white focus:px-4 focus:py-2 focus:rounded-xl">Skip to content</a>
      <Navbar theme={theme} setTheme={setTheme} />
      <main id="main" className="flex-grow pb-16 md:pb-0">{page}</main>
      <Footer theme={theme} />

      {showTop && (
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label={t('common.top')}
          className={`fixed bottom-40 md:bottom-28 right-4 md:right-8 z-[90] w-12 h-12 rounded-full flex items-center justify-center shadow-2xl transition-all hover:scale-110 active:scale-90 ${theme === 'dark' ? 'bg-blue-600 text-white' : 'bg-white text-blue-600 border border-blue-100'}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" className="w-5 h-5" aria-hidden="true"><path d="M18 15l-6-6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      )}

      <nav aria-label="Mobile" className={`md:hidden fixed bottom-0 left-0 right-0 h-16 border-t flex items-center justify-around px-2 z-[90] ${theme === 'dark' ? 'bg-[#0F172A] border-[#334155]' : 'bg-white border-[#E2E8F0]'}`}>
        {tabs.map(tb => (
          <Link key={tb.to} to={tb.to} className={`flex flex-col items-center gap-0.5 px-3 ${tb.on ? 'text-blue-600' : 'opacity-70'}`}>
            <span className="text-xl" aria-hidden="true">{tb.icon}</span>
            <span className="text-[10px] font-bold uppercase tracking-tight">{tb.label}</span>
          </Link>
        ))}
      </nav>

      <GeminiAssistant theme={theme} />
    </div>
  );
};

export default App;
