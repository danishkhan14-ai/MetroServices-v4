import React, { useState } from 'react';
import { Theme, BookingStatus } from '../types.ts';
import { supabase, isConfigured } from '../lib/supabase.ts';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';
import { Link } from '../lib/router.tsx';
import { cleanMobile } from './RequestForm.tsx';
import { CONTACT_PHONE, CONTACT_PHONE_PRETTY, waLink } from '../lib/config.ts';
import type { Key } from '../lib/locales.ts';

const STEPS: BookingStatus[] = ['INQUIRY', 'ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'REACHED', 'COMPLETED'];

interface Tracked { request_code: string; service_name: string; status: BookingStatus; created_at: string; preferred_date: string | null; worker_name: string | null }

/**
 * Guest tracking — the #1 missing feature in v3.
 * Guests got a request ID but had no way to check it without logging in.
 * This calls the SECURITY DEFINER function `track_request` (supabase/v4_track_request.sql),
 * which only returns a row when BOTH the code and the phone match — so one
 * customer cannot look up another customer's request by guessing a code.
 */
const TrackRequest: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { t } = useI18n();
  useSeo('Track your request', 'Track a Metro request by ID and mobile number — no login needed.');
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [found, setFound] = useState<Tracked | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setFound(null);
    const c = code.trim().toUpperCase();
    if (!/^MTR-\d{5}$/.test(c)) return setErr('Enter your request ID like MTR-00012 — it was shown after you sent the request.');
    const mobile = cleanMobile(phone);
    if (!mobile) return setErr(t('req.err.phone'));
    if (!isConfigured) return setErr(t('req.err.fail'));
    setBusy(true);
    const { data, error } = await supabase.rpc('track_request', { p_code: c, p_phone: mobile });
    setBusy(false);
    if (error) return setErr(t('req.err.fail'));
    const row = (data as Tracked | null) || null;
    if (!row) return setErr('No request matches that ID and mobile number. Check both and try again, or call us.');
    setFound(row);
  };

  const idx = found ? STEPS.indexOf(found.status === 'CONTACTED' ? 'INQUIRY' : found.status) : -1;
  const closed = found?.status === 'CANCELLED';
  const input = `w-full p-4 rounded-2xl border outline-none focus:ring-2 focus:ring-indigo-500 ${isDark ? 'bg-[#0F172A] border-[#334155] text-white' : 'bg-white border-slate-200'}`;

  return (
    <div className={`p-4 md:p-8 min-h-screen ${isDark ? 'bg-[#0F172A]' : 'bg-slate-50'}`}>
      <div className="max-w-xl mx-auto">
        <h1 className="font-display text-3xl md:text-4xl font-extrabold mb-2">Track your request</h1>
        <p className="opacity-60 mb-8 text-sm">No login needed — just the request ID and the mobile number you used.</p>
        <form onSubmit={submit} className={`p-6 md:p-8 rounded-[2rem] border space-y-5 ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-slate-200 shadow-xl shadow-indigo-500/5'}`}>
          {err && <div role="alert" className="p-4 rounded-2xl bg-red-500/10 text-red-600 text-sm font-bold">{err}</div>}
          <div className="space-y-2"><label className="text-[10px] font-black uppercase tracking-widest opacity-60 ml-1" htmlFor="tr-code">Request ID *</label>
            <input id="tr-code" value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="MTR-00012" autoComplete="off" className={`${input} font-mono uppercase`} /></div>
          <div className="space-y-2"><label className="text-[10px] font-black uppercase tracking-widest opacity-60 ml-1" htmlFor="tr-phone">Mobile number *</label>
            <input id="tr-phone" type="tel" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="98765 43210" className={input} /></div>
          <button type="submit" disabled={busy} className={`w-full py-4 rounded-2xl bg-indigo-600 text-white font-black text-sm uppercase tracking-widest hover:bg-indigo-700 active:scale-[0.98] transition-all ${busy ? 'opacity-70' : ''}`}>{busy ? 'Checking…' : 'Track request'}</button>
          <p className="text-[11px] opacity-50 text-center">Lost your ID? <a href={`tel:${CONTACT_PHONE}`} className="text-indigo-600 font-bold underline">Call {CONTACT_PHONE_PRETTY}</a> and we will find it.</p>
        </form>

        {found && (
          <div role="status" className={`mt-6 p-6 md:p-8 rounded-[2rem] border animate-fade-up ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-slate-200 shadow-xl'}`}>
            <p className="font-mono text-[11px] opacity-50 font-bold">{found.request_code}</p>
            <h2 className="font-display text-2xl font-extrabold">{found.service_name}</h2>
            <p className="text-xs opacity-60 mt-1">Raised {new Date(found.created_at).toLocaleString()}{found.preferred_date ? ` · Preferred: ${found.preferred_date}` : ''}</p>
            <p className={`inline-block mt-4 px-4 py-1.5 rounded-full text-[11px] font-black ${closed ? 'bg-red-500/10 text-red-600' : found.status === 'COMPLETED' ? 'bg-green-500/10 text-green-600' : 'bg-indigo-500/10 text-indigo-600'}`}>{t(`st.${found.status}` as Key)}</p>
            {!closed && (
              <ol className="flex items-center gap-1 my-5" aria-label="Progress">
                {STEPS.map((s, i) => <li key={s} title={t(`st.${s}` as Key)} className={`h-1.5 flex-1 rounded-full ${i <= idx ? 'bg-indigo-600' : isDark ? 'bg-[#334155]' : 'bg-slate-200'}`} />)}
              </ol>
            )}
            {found.worker_name && <p className="text-sm mb-4">👷 Assigned worker: <strong>{found.worker_name}</strong></p>}
            <div className="flex flex-wrap gap-2">
              <a href={waLink(`Hi, regarding my request ${found.request_code} (${found.service_name}).`)} target="_blank" rel="noopener noreferrer" className="px-4 py-2.5 rounded-xl text-xs font-black bg-[#25D366] text-white">💬 WhatsApp us</a>
              <a href={`tel:${CONTACT_PHONE}`} className={`px-4 py-2.5 rounded-xl text-xs font-black border ${isDark ? 'border-[#334155]' : 'border-slate-200'}`}>📞 {CONTACT_PHONE_PRETTY}</a>
              <Link to="/services" className="px-4 py-2.5 rounded-xl text-xs font-black text-indigo-600">Raise another request →</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default TrackRequest;
