import React, { useEffect, useState } from 'react';
import { Theme } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { isConfigured } from '../lib/supabase.ts';
import { Link, useRouter } from '../lib/router.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';
import { cleanMobile } from './RequestForm.tsx';

const homeFor = (role?: string) => (role === 'admin' ? '/admin' : role === 'worker' ? '/worker' : '/account');

const Auth: React.FC<{ theme: Theme; mode: 'login' | 'signup' }> = ({ theme, mode }) => {
  const isDark = theme === 'dark';
  const { user, profile, loading: authLoading, signIn, signUp, resetPassword } = useAuth();
  const { navigate, search } = useRouter();
  const { t } = useI18n();
  useSeo(mode === 'login' ? t('nav.login') : t('nav.signup'));

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '', confirm: '' });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF(p => ({ ...p, [k]: e.target.value }));

  // Redirect AFTER the session and profile have really loaded (the old code checked a stale value and could bounce back to login).
  const next = search.get('next');
  useEffect(() => {
    if (user && profile && !authLoading) {
      const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
      navigate(safeNext || homeFor(profile.role), { replace: true });
    }
  }, [user, profile, authLoading, next, navigate]);

  const input = `w-full p-4 rounded-2xl border outline-none focus:ring-2 focus:ring-blue-500 transition-all ${isDark ? 'bg-[#0F172A] border-[#334155] text-white' : 'bg-white border-[#E2E8F0]'}`;
  const label = 'text-[10px] font-black uppercase tracking-widest opacity-60 ml-1';
  const other = mode === 'login' ? '/signup' : '/login';
  const keepNext = next ? `?next=${encodeURIComponent(next)}` : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setInfo('');
    const email = f.email.trim().toLowerCase();
    if (mode === 'signup') {
      if (f.password.length < 8) return setError(t('auth.err.pw'));
      if (f.password !== f.confirm) return setError(t('auth.err.match'));
      const mobile = cleanMobile(f.phone);
      if (!mobile) return setError(t('auth.err.phone'));
      setLoading(true);
      const r = await signUp(email, f.password, f.name.trim(), mobile);
      setLoading(false);
      if (r.error) return setError(r.error);
      if (r.needsConfirm) { setInfo(t('auth.ok.created')); navigate('/login' + keepNext); }
      return;
    }
    setLoading(true);
    const r = await signIn(email, f.password);
    setLoading(false);
    if (r.error) setError(r.error);
  };

  const forgot = async () => {
    setError(''); setInfo('');
    if (!f.email) return setError(t('auth.err.email'));
    const r = await resetPassword(f.email.trim().toLowerCase());
    if (r.error) setError(r.error); else setInfo(t('auth.ok.reset'));
  };

  return (
    <div className={`min-h-[80vh] flex items-center justify-center p-4 ${isDark ? 'bg-[#0F172A]' : 'bg-[#F8FAFC]'}`}>
      <div className={`w-full max-w-md p-8 md:p-12 rounded-[3rem] border animate-fade-up ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-[#E2E8F0] shadow-2xl shadow-blue-500/5'}`}>
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black italic tracking-tighter">{mode === 'login' ? t('auth.welcome') : t('auth.join')}</h1>
          <p className="text-xs font-black uppercase tracking-[0.2em] opacity-50 mt-2">{mode === 'login' ? t('auth.access') : t('auth.create')}</p>
        </div>

        {!isConfigured && <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 text-amber-600 text-xs font-bold">Login is not set up yet: add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.</div>}
        {error && <div role="alert" className="mb-6 p-4 rounded-2xl bg-red-500/10 text-red-600 text-xs font-bold">{error}</div>}
        {info && <div role="status" className="mb-6 p-4 rounded-2xl bg-green-500/10 text-green-600 text-xs font-bold">{info}</div>}

        <form onSubmit={handleSubmit} className="space-y-5">
          {mode === 'signup' && (
            <>
              <div className="space-y-2"><label className={label} htmlFor="a-name">{t('auth.name')}</label>
                <input id="a-name" required autoComplete="name" value={f.name} onChange={set('name')} className={input} /></div>
              <div className="space-y-2"><label className={label} htmlFor="a-phone">{t('auth.phone')}</label>
                <input id="a-phone" required type="tel" autoComplete="tel" placeholder="98765 43210" value={f.phone} onChange={set('phone')} className={input} /></div>
            </>
          )}
          <div className="space-y-2"><label className={label} htmlFor="a-email">{t('auth.email')}</label>
            <input id="a-email" required type="email" autoComplete="email" placeholder="name@email.com" value={f.email} onChange={set('email')} className={input} /></div>
          <div className="space-y-2"><label className={label} htmlFor="a-pw">{t('auth.password')}</label>
            <input id="a-pw" required type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="••••••••" value={f.password} onChange={set('password')} className={input} /></div>
          {mode === 'signup' && (
            <div className="space-y-2"><label className={label} htmlFor="a-pw2">{t('auth.confirm')}</label>
              <input id="a-pw2" required type="password" autoComplete="new-password" placeholder="••••••••" value={f.confirm} onChange={set('confirm')} className={input} /></div>
          )}
          <button type="submit" disabled={loading}
            className={`w-full py-4 rounded-2xl bg-blue-600 text-white font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 shadow-xl shadow-blue-500/20 flex items-center justify-center ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}>
            {loading ? <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></span> : mode === 'login' ? t('auth.signin') : t('auth.createBtn')}
          </button>
        </form>

        <div className="mt-8 text-center space-y-3">
          {mode === 'login' && <button type="button" onClick={forgot} className="text-xs font-bold text-blue-600 hover:underline">{t('auth.forgot')}</button>}
          <p className="text-xs font-bold opacity-70">
            {mode === 'login' ? t('auth.noAccount') : t('auth.haveAccount')}{' '}
            <Link to={other + keepNext} className="text-blue-600 hover:underline" onClick={() => { setError(''); setInfo(''); }}>{mode === 'login' ? t('nav.signup') : t('nav.login')}</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Auth;
