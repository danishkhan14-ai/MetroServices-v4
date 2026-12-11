import React, { useEffect, useState } from 'react';
import { Theme, CATEGORY_SLUG } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useServices } from '../context/ServicesContext.tsx';
import { supabase, isConfigured } from '../lib/supabase.ts';
import { Link } from '../lib/router.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';
import ServiceImage from './ServiceImage.tsx';
import ServiceCard from './ServiceCard.tsx';
import { useRecentlyViewed, useFavourites } from '../lib/favorites.ts';
import { todayLocal } from '../lib/time.ts';
import { CONTACT_PHONE, CONTACT_PHONE_PRETTY, waLink } from '../lib/config.ts';

// Valid Indian mobile: 10 digits starting 6-9 (also accepts +91 / 0 prefixes).
export const cleanMobile = (v: string) => {
  let d = v.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : '';
};

const RequestForm: React.FC<{ theme: Theme; serviceId: string }> = ({ theme, serviceId }) => {
  const isDark = theme === 'dark';
  const { user, profile } = useAuth();
  const { services, ready } = useServices();
  const { t } = useI18n();
  const service = services.find(s => s.id === serviceId);
  const { push: pushRecent } = useRecentlyViewed();
  const { toggle: toggleFav, isFav } = useFavourites();
  useEffect(() => { if (service) pushRecent(service.id); }, [service?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useSeo(service ? service.name : t('req.notfound'), service ? `${service.name} in Bidar. ${service.description}` : undefined);

  const [f, setF] = useState({ name: '', phone: '', email: '', location: '', date: '', details: '', website: '' });
  const [geo, setGeo] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<{ code: string } | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF(p => ({ ...p, [k]: e.target.value }));

  // prefill from the logged-in profile (only fills empty fields)
  useEffect(() => {
    if (!profile) return;
    setF(p => ({ ...p, name: p.name || profile.full_name || '', phone: p.phone || profile.phone || '', email: p.email || profile.email || '' }));
  }, [profile]);

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      p => setGeo({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }),
      () => setErr(t('req.err.fail')), { enableHighAccuracy: true, timeout: 10000 });
  };

  const input = `w-full p-4 rounded-2xl border outline-none focus:ring-2 focus:ring-blue-500 transition-all ${isDark ? 'bg-[#0F172A] border-[#334155] text-white' : 'bg-white border-[#E2E8F0]'}`;
  const label = 'text-[10px] font-black uppercase tracking-widest opacity-60 ml-1';

  if (!service && !ready) return <p className="p-20 text-center opacity-50 min-h-[60vh]">{t('common.loading')}</p>;

  if (!service) {
    return (
      <div className="p-20 text-center min-h-[60vh]">
        <p className="text-xl font-black mb-4">{t('req.notfound')}</p>
        <Link to="/services" className="text-blue-600 font-bold">← {t('req.back')}</Link>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (f.website) return;                                   // hidden field: bots fill it, people don't
    if (f.name.trim().length < 2) return setErr(t('req.err.name'));
    const mobile = cleanMobile(f.phone);
    if (!mobile) return setErr(t('req.err.phone'));
    if (!isConfigured) return setErr(t('req.err.fail'));
    setBusy(true);
    const { data, error } = await supabase.rpc('create_inquiry', {
      p_service_id: service.id, p_service_name: service.name, p_name: f.name.trim(), p_phone: mobile,
      p_email: f.email.trim() || null, p_location: f.location.trim() || null, p_date: f.date || null,
      p_details: f.details.trim() || null, p_lat: geo?.lat ?? null, p_lng: geo?.lng ?? null, p_source: 'service',
    });
    setBusy(false);
    if (error || !data) { setErr(error?.message && error.message.length < 120 ? error.message : t('req.err.fail')); return; }
    setDone({ code: (data as any).request_code });
  };

  const ph = service.category === 'EVENT' ? t('req.ph.event') : service.category === 'HOME' ? t('req.ph.home') : t('req.ph.social');
  const card = `p-6 md:p-12 rounded-[2.5rem] border ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-[#E2E8F0] shadow-2xl shadow-blue-500/5'}`;

  return (
    <div className={`p-4 md:p-8 min-h-screen ${isDark ? 'bg-[#0F172A]' : 'bg-[#F8FAFC]'}`}>
      <div className="max-w-2xl mx-auto">
        <Link to={`/services/${CATEGORY_SLUG[service.category]}`} className="mb-6 inline-flex items-center gap-2 text-sm font-black uppercase tracking-widest opacity-60 hover:opacity-100 hover:text-blue-600">← {t('req.back')}</Link>

        <div className={`${card} animate-fade-up`}>
          <div className="flex items-center gap-4 mb-8">
            <ServiceImage src={service.image} category={service.category} alt={`${service.name} in Bidar`} icon={service.icon} width={160} className="w-20 h-20 rounded-3xl object-cover shadow-xl shrink-0" />
            <div>
              <h1 className="text-2xl md:text-3xl font-black italic tracking-tighter leading-tight">{service.name}</h1>
              <p className="text-sm opacity-60 mt-1">{service.description}</p>
            </div>
          </div>

          {service.meta && (
            <div className={`flex flex-wrap gap-2 mb-6 text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              <span className="px-3 py-1.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">{service.meta.priceFrom}*</span>
              <span className="px-3 py-1.5 rounded-full bg-slate-500/10">⏱ {service.meta.duration}</span>
              <span className="px-3 py-1.5 rounded-full bg-amber-500/10 text-amber-600">★ {service.meta.rating.toFixed(1)} ({service.meta.reviews} reviews)</span>
              <button type="button" onClick={() => toggleFav(service.id)} aria-pressed={isFav(service.id)} className="px-3 py-1.5 rounded-full bg-rose-500/10 text-rose-600 hover:bg-rose-500 hover:text-white transition-colors">{isFav(service.id) ? '♥ Saved' : '♡ Save for later'}</button>
              <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(`${window.location.origin}/service/${service.id}`); } catch { /* clipboard blocked */ } }} className="px-3 py-1.5 rounded-full bg-slate-500/10 hover:bg-slate-500/20 transition-colors">↗ Copy link</button>
            </div>
          )}
          <p className="text-[11px] opacity-50 mb-6 -mt-3">* Indicative price — confirmed on call. No payment is taken here.</p>

          {done ? (
            <div className="text-center py-6" role="status">
              <div className="w-20 h-20 mx-auto rounded-full bg-green-500/15 text-green-600 flex items-center justify-center text-4xl mb-5">✓</div>
              <h2 className="text-2xl font-black mb-2">{t('req.success.title')}</h2>
              <p className="opacity-70 mb-4">{t('req.success.sub', { code: done.code })}</p>
              <div className="flex gap-2 justify-center mb-8">
                <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(done.code); } catch { /* ignore */ } }} className="px-4 py-2 rounded-xl bg-slate-500/10 text-xs font-black hover:bg-slate-500/20 transition-colors">📋 Copy ID</button>
                <Link to="/track" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black hover:bg-indigo-700 transition-colors">🔎 Track this request →</Link>
              </div>
              <div className="grid sm:grid-cols-2 gap-3 mb-4">
                <a href={waLink(`Hi, I raised request ${done.code} for ${service.name} on Metro All In Services.`)} target="_blank" rel="noopener noreferrer"
                  className="py-4 rounded-2xl bg-[#25D366] text-white font-black hover:scale-[1.02] transition-transform">💬 {t('req.wa')}</a>
                <a href={`tel:${CONTACT_PHONE}`} className="py-4 rounded-2xl bg-blue-600 text-white font-black hover:scale-[1.02] transition-transform">📞 {CONTACT_PHONE_PRETTY}</a>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-center text-sm font-bold">
                {user && <Link to="/account" className="text-blue-600">{t('req.track')}</Link>}
                <button onClick={() => { setDone(null); setF(p => ({ ...p, details: '', date: '' })); }} className="text-blue-600">{t('req.another')}</button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-5" noValidate>
              <p className="text-sm opacity-70">{t('req.sub')}</p>
              {err && <div role="alert" className="p-4 rounded-2xl bg-red-500/10 text-red-600 text-sm font-bold">{err}</div>}

              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-2"><label className={label} htmlFor="rq-name">{t('req.name')} *</label>
                  <input id="rq-name" autoComplete="name" required value={f.name} onChange={set('name')} className={input} /></div>
                <div className="space-y-2"><label className={label} htmlFor="rq-phone">{t('req.phone')} *</label>
                  <input id="rq-phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="98765 43210" value={f.phone} onChange={set('phone')} className={input} /></div>
              </div>
              <div className="space-y-2"><label className={label} htmlFor="rq-location">{t('req.location')}</label>
                <input id="rq-location" autoComplete="street-address" value={f.location} onChange={set('location')} className={input} />
                <button type="button" onClick={useMyLocation} className="text-xs font-bold text-blue-600 ml-1">📍 {geo ? `${t('req.locSaved')} (${geo.lat}, ${geo.lng})` : t('req.useLoc')}</button>
              </div>
              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-2"><label className={label} htmlFor="rq-date">{t('req.date')}</label>
                  <input id="rq-date" type="date" min={todayLocal()} value={f.date} onChange={set('date')} className={input} /></div>
                <div className="space-y-2"><label className={label} htmlFor="rq-email">{t('req.email')}</label>
                  <input id="rq-email" type="email" autoComplete="email" value={f.email} onChange={set('email')} className={input} /></div>
              </div>
              <div className="space-y-2"><label className={label} htmlFor="rq-details">{t('req.details')}</label>
                <textarea id="rq-details" rows={4} maxLength={1500} placeholder={ph} value={f.details} onChange={set('details')} className={input} /></div>

              {/* honeypot */}
              <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set('website')} className="hidden" />

              <button type="submit" disabled={busy}
                className={`w-full py-5 rounded-2xl bg-indigo-600 text-white font-black text-sm uppercase tracking-widest hover:bg-indigo-700 active:scale-[0.98] transition-all shadow-xl shadow-indigo-500/20 ${busy ? 'opacity-70 cursor-not-allowed' : ''}`}>
                {busy ? t('req.submitting') : t('req.submit')}
              </button>
              <p className="text-[11px] opacity-50 text-center leading-relaxed">
                {t('req.consent')} <Link to="/privacy" className="underline">{t('privacy.title')}</Link>
                {!user && <><br />{t('req.guest')} <Link to="/login?next=/services" className="underline text-blue-600">{t('nav.login')}</Link></>}
              </p>
            </form>
          )}
        </div>

        {(() => {
          const related = services.filter(s => s.category === service.category && s.id !== service.id).slice(0, 3);
          return related.length ? (
            <div className="mt-10">
              <h2 className="font-display text-xl font-extrabold mb-4">People also booked</h2>
              <div className="grid sm:grid-cols-3 gap-4">{related.map(s => <ServiceCard key={s.id} service={s} dark={isDark} />)}</div>
            </div>
          ) : null;
        })()}
      </div>
    </div>
  );
};

export default RequestForm;
