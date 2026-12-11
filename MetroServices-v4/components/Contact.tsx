import React, { useEffect, useState } from 'react';
import { Theme } from '../types.ts';
import { supabase, isConfigured } from '../lib/supabase.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';
import { Link } from '../lib/router.tsx';
import { ADDRESS, CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_PRETTY, waLink } from '../lib/config.ts';
import { cleanMobile } from './RequestForm.tsx';

// The old form did nothing when submitted. This one saves the message and alerts the admins.
const Contact: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { profile } = useAuth();
  const { t } = useI18n();
  useSeo(t('ct.title'), 'Call, WhatsApp or message METRO ALL IN SERVICES in Bidar. We reply fast.');

  const [f, setF] = useState({ name: '', phone: '', message: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  useEffect(() => {
    if (!profile) return;
    setF(p => ({ ...p, name: p.name || profile.full_name || '', phone: p.phone || profile.phone || '' }));
  }, [profile]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF(p => ({ ...p, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (f.website) return;
    const name = f.name.trim() || profile?.full_name || '';
    if (name.length < 2) return setErr(t('req.err.name'));
    const mobile = cleanMobile(f.phone || profile?.phone || '');
    if (!mobile) return setErr(t('req.err.phone'));
    if (!isConfigured) return setErr(t('req.err.fail'));
    setBusy(true);
    const { data, error } = await supabase.rpc('create_inquiry', {
      p_service_id: 'contact', p_service_name: 'Website message', p_name: name, p_phone: mobile,
      p_details: f.message.trim() || null, p_source: 'contact',
    });
    setBusy(false);
    if (error || !data) return setErr(error?.message && error.message.length < 120 ? error.message : t('req.err.fail'));
    setDone((data as any).request_code);
    setF(p => ({ ...p, message: '' }));
  };

  const input = `w-full p-4 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500 ${isDark ? 'bg-[#0F172A] border-[#334155] text-white' : 'bg-white border-[#E2E8F0]'}`;
  const rows = [
    { icon: '📞', title: t('ct.hotline'), value: CONTACT_PHONE_PRETTY, href: `tel:${CONTACT_PHONE}`, tone: 'bg-blue-100 text-blue-600' },
    { icon: '💬', title: t('ct.whatsapp'), value: CONTACT_PHONE_PRETTY, href: waLink('Hello Metro, I need help.'), tone: 'bg-green-100 text-green-600' },
    { icon: '📧', title: t('ct.email'), value: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}`, tone: 'bg-purple-100 text-purple-600' },
    { icon: '📍', title: t('ct.address'), value: ADDRESS, href: '', tone: 'bg-orange-100 text-orange-600' },
  ];

  return (
    <div className={`p-4 md:p-20 min-h-screen ${isDark ? 'bg-[#0F172A]' : 'bg-white'}`}>
      <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-12 md:gap-16">
        <div>
          <h1 className="text-4xl md:text-5xl font-black mb-6 italic tracking-tighter">{t('ct.title')}</h1>
          <p className="text-lg opacity-70 mb-10">{t('ct.desc')}</p>
          <div className="space-y-6">
            {rows.map(r => (
              <div key={r.title} className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl flex-shrink-0 ${r.tone}`} aria-hidden="true">{r.icon}</div>
                <div className="min-w-0">
                  <h2 className="font-bold">{r.title}</h2>
                  {r.href ? <a href={r.href} target={r.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="font-bold text-blue-600 break-words">{r.value}</a> : <p className="opacity-80 break-words">{r.value}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`p-6 md:p-10 rounded-3xl border ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-[#F8FAFC] border-[#E2E8F0]'}`}>
          <h2 className="text-2xl font-bold mb-6">{t('ct.form')}</h2>
          {done ? (
            <div className="space-y-4">
              <div role="status" className="p-5 rounded-2xl bg-green-500/10 text-green-700 font-bold">{t('ct.sent', { code: done })}</div>
              <button onClick={() => setDone('')} className="text-sm font-black text-blue-600">{t('ct.another')}</button>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={submit} noValidate>
              {err && <div role="alert" className="p-4 rounded-2xl bg-red-500/10 text-red-600 text-sm font-bold">{err}</div>}
              <input aria-label={t('ct.name')} type="text" autoComplete="name" placeholder={t('ct.name')} value={f.name || ''} onChange={set('name')} className={input} />
              <input aria-label={t('ct.phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder={t('ct.phone')} value={f.phone} onChange={set('phone')} className={input} />
              <textarea aria-label={t('ct.msg')} placeholder={t('ct.msg')} rows={4} maxLength={1500} value={f.message} onChange={set('message')} className={input} />
              <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set('website')} className="hidden" />
              <button disabled={busy} className={`w-full bg-blue-600 text-white p-4 rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/20 ${busy ? 'opacity-70' : ''}`}>
                {busy ? t('req.submitting') : t('ct.send')}
              </button>
              <p className="text-[11px] opacity-50 text-center"><Link to="/privacy" className="underline">{t('privacy.title')}</Link></p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Contact;
