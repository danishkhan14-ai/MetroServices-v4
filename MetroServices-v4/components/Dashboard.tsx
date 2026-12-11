import React, { useCallback, useEffect, useState } from 'react';
import { BookingRow, BookingStatus, Theme } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationsContext.tsx';
import { supabase } from '../lib/supabase.ts';
import { Link } from '../lib/router.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';
import { CONTACT_PHONE, waLink } from '../lib/config.ts';
import type { Key } from '../lib/locales.ts';

const STEPS: BookingStatus[] = ['INQUIRY', 'ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'REACHED', 'COMPLETED'];
interface WorkerInfo { name: string; code: string; phone: string }

const Dashboard: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { user, profile } = useAuth();
  const { tick } = useNotifications();
  const { t } = useI18n();
  useSeo(t('dash.title'));
  const [rows, setRows] = useState<BookingRow[]>([]);
  const [workers, setWorkers] = useState<Record<string, WorkerInfo>>({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [confirming, setConfirming] = useState<BookingRow | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    // contact-form messages are not service requests, and the customer has no need for HQ's instruction fields
    const { data } = await supabase.from('bookings').select('id,request_code,service_name,status,worker_id,created_at')
      .eq('user_id', user.id).eq('source', 'service').order('created_at', { ascending: false });
    const list = (data || []) as unknown as BookingRow[];
    setRows(list);
    setLoading(false);
    const withWorker = list.filter(b => b.worker_id);
    const infos = await Promise.all(withWorker.map(async b => {
      const { data: w } = await supabase.rpc('worker_info_for_booking', { p_booking: b.id });
      return [b.id, w as WorkerInfo | null] as const;
    }));
    setWorkers(Object.fromEntries(infos.filter(([, w]) => w) as [string, WorkerInfo][]));
  }, [user]);

  useEffect(() => { load(); }, [load, tick]);       // tick = a notification just arrived, so status probably changed

  const cancel = async (b: BookingRow) => {
    setConfirming(null);
    const { error } = await supabase.rpc('cancel_my_request', { p_booking: b.id });
    setMsg(error ? error.message : t('dash.cancelled'));
    load();
  };

  const card = `p-6 md:p-8 rounded-3xl border ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-[#E2E8F0] shadow-xl shadow-blue-500/5'}`;

  return (
    <div className="p-4 md:p-12 max-w-4xl mx-auto animate-fade-in min-h-screen">
      <h1 className="text-3xl md:text-4xl font-black mb-2 italic tracking-tighter">{t('dash.title')}</h1>
      <p className="opacity-60 mb-8 font-bold">{t('dash.hello', { name: profile?.full_name || user?.email || '' })}</p>
      {msg && <div role="status" className="mb-6 p-4 rounded-2xl bg-blue-500/10 text-blue-600 text-sm font-bold">{msg}</div>}

      {rows.length === 0 ? (
        <div className={`${card} text-center py-16`}>
          <p className="opacity-60 mb-6">{loading ? t('common.loading') : t('dash.empty')}</p>
          {!loading && <Link to="/services" className="inline-block bg-blue-600 text-white px-8 py-3 rounded-2xl font-black">{t('nav.services')} →</Link>}
        </div>
      ) : (
        <ul className="space-y-5">
          {rows.map(b => {
            const w = workers[b.id];
            const idx = STEPS.indexOf(b.status === 'CONTACTED' ? 'INQUIRY' : b.status);
            const closed = b.status === 'CANCELLED';
            return (
              <li key={b.id} className={card}>
                <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                  <div>
                    <p className="font-mono text-[11px] opacity-50 font-bold">{b.request_code}</p>
                    <h2 className="text-xl font-black">{b.service_name}</h2>
                    <p className="text-xs opacity-60">{new Date(b.created_at).toLocaleString()}</p>
                  </div>
                  <span className={`px-4 py-1.5 rounded-full text-[11px] font-black ${closed ? 'bg-red-500/10 text-red-600' : b.status === 'COMPLETED' ? 'bg-green-500/10 text-green-600' : 'bg-blue-500/10 text-blue-600'}`}>
                    {t(`st.${b.status}` as Key)}
                  </span>
                </div>

                {!closed && (
                  <ol className="flex items-center gap-1 mb-5" aria-label={t('dash.status')}>
                    {STEPS.map((s, i) => (
                      <li key={s} className={`h-1.5 flex-1 rounded-full ${i <= idx ? 'bg-blue-600' : isDark ? 'bg-[#334155]' : 'bg-[#E2E8F0]'}`} title={t(`st.${s}` as Key)} />
                    ))}
                  </ol>
                )}

                {w && (
                  <div className={`p-4 rounded-2xl mb-4 text-sm flex flex-wrap items-center justify-between gap-3 ${isDark ? 'bg-[#0F172A]' : 'bg-blue-50'}`}>
                    <div><p className="text-[10px] font-black uppercase tracking-widest opacity-50">{t('dash.worker')}</p><p className="font-black">{w.name} <span className="font-mono text-xs opacity-50">{w.code}</span></p></div>
                    <a href={`tel:${w.phone}`} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-black">📞 {w.phone}</a>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <a href={`tel:${CONTACT_PHONE}`} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border ${isDark ? 'border-[#334155]' : 'border-[#E2E8F0]'}`}>📞 {t('dash.reconnect')}</a>
                  <a href={waLink(`Hi, regarding my request ${b.request_code} (${b.service_name}).`)} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest bg-[#25D366] text-white">💬 WhatsApp</a>
                  {(b.status === 'INQUIRY' || b.status === 'CONTACTED') && (
                    <button onClick={() => setConfirming(b)} className="px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-red-600 border border-red-500/30">{t('dash.cancel')}</button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {confirming && (
        <div role="alertdialog" aria-label={t('dash.cancelConfirm')} className="fixed inset-0 z-[120] bg-black/50 flex items-end sm:items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl ${isDark ? 'bg-[#1E293B] text-white' : 'bg-white'}`}>
            <h2 className="font-display text-lg font-extrabold mb-2">{t('dash.cancelConfirm')}</h2>
            <p className="text-sm opacity-70 mb-5">{confirming.service_name} · <span className="font-mono text-xs">{confirming.request_code}</span></p>
            <div className="flex gap-2">
              <button onClick={() => setConfirming(null)} className={`flex-1 py-3 rounded-2xl font-black text-sm border ${isDark ? 'border-[#334155]' : 'border-slate-200'}`}>Keep it</button>
              <button onClick={() => cancel(confirming)} className="flex-1 py-3 rounded-2xl font-black text-sm bg-red-600 text-white">Yes, cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
