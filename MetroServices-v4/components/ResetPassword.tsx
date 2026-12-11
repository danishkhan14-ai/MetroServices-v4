import React, { useState } from 'react';
import { Theme } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useRouter } from '../lib/router.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';

// Shown when someone clicks the link in the "reset password" email. Without this page the link
// logged them in but never let them choose a new password.
const ResetPassword: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { user, loading, updatePassword, cancelRecovery } = useAuth();
  const { navigate } = useRouter();
  const { t } = useI18n();
  useSeo(t('auth.newPw.title'));
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const input = `w-full p-4 rounded-2xl border outline-none focus:ring-2 focus:ring-blue-500 transition-all ${isDark ? 'bg-[#0F172A] border-[#334155] text-white' : 'bg-white border-[#E2E8F0]'}`;
  const label = 'text-[10px] font-black uppercase tracking-widest opacity-60 ml-1';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (pw.length < 8) return setErr(t('auth.err.pw'));
    if (pw !== pw2) return setErr(t('auth.err.match'));
    setBusy(true);
    const r = await updatePassword(pw);
    setBusy(false);
    if (r.error) return setErr(r.error);
    setDone(true);
    setTimeout(() => navigate('/account', { replace: true }), 1500);
  };

  return (
    <div className={`min-h-[80vh] flex items-center justify-center p-4 ${isDark ? 'bg-[#0F172A]' : 'bg-[#F8FAFC]'}`}>
      <div className={`w-full max-w-md p-8 md:p-12 rounded-[3rem] border animate-fade-up ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-[#E2E8F0] shadow-2xl shadow-blue-500/5'}`}>
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black italic tracking-tighter">{t('auth.newPw.title')}</h1>
          <p className="text-xs font-black uppercase tracking-[0.2em] opacity-50 mt-2">{t('auth.newPw.sub')}</p>
        </div>

        {done ? (
          <div role="status" className="p-4 rounded-2xl bg-green-500/10 text-green-600 text-sm font-bold text-center">{t('auth.newPw.done')}</div>
        ) : loading ? (
          <p className="text-center opacity-60">{t('common.loading')}</p>
        ) : !user ? (
          <div className="text-center space-y-5">
            <p role="alert" className="p-4 rounded-2xl bg-amber-500/10 text-amber-700 text-sm font-bold">{t('auth.newPw.expired')}</p>
            <button onClick={() => { cancelRecovery(); navigate('/login', { replace: true }); }} className="text-sm font-black text-blue-600 hover:underline">{t('nav.login')}</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            {err && <div role="alert" className="p-4 rounded-2xl bg-red-500/10 text-red-600 text-xs font-bold">{err}</div>}
            <div className="space-y-2"><label className={label} htmlFor="np1">{t('auth.password')}</label>
              <input id="np1" type="password" required autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} className={input} /></div>
            <div className="space-y-2"><label className={label} htmlFor="np2">{t('auth.confirm')}</label>
              <input id="np2" type="password" required autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} className={input} /></div>
            <button type="submit" disabled={busy}
              className={`w-full py-4 rounded-2xl bg-blue-600 text-white font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 shadow-xl shadow-blue-500/20 ${busy ? 'opacity-70 cursor-not-allowed' : ''}`}>
              {t('auth.newPw.btn')}
            </button>
            <button type="button" onClick={() => { cancelRecovery(); navigate('/account', { replace: true }); }} className="w-full text-xs font-bold opacity-60 hover:opacity-100">{t('auth.newPw.skip')}</button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
