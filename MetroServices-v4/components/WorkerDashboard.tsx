import React, { useCallback, useEffect, useState } from 'react';
import { BookingRow, Theme } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationsContext.tsx';
import { supabase } from '../lib/supabase.ts';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';
import { useRouter } from '../lib/router.tsx';
import { mapsLink, toWaNumber } from '../lib/config.ts';
import { fmtDate } from '../lib/time.ts';
import type { Key } from '../lib/locales.ts';
import { AlertSettings } from './NotificationsPage.tsx';

// What a worker may do next, by current status.
const NEXT: Record<string, { to: string; label: Key; style: string }[]> = {
  ASSIGNED: [{ to: 'ACCEPTED', label: 'wk.accept', style: 'bg-green-600' }, { to: 'DECLINED', label: 'wk.decline', style: 'bg-red-600' }],
  ACCEPTED: [{ to: 'ON_THE_WAY', label: 'wk.onway', style: 'bg-blue-600' }],
  ON_THE_WAY: [{ to: 'REACHED', label: 'wk.reached', style: 'bg-blue-600' }],
  REACHED: [{ to: 'COMPLETED', label: 'wk.complete', style: 'bg-green-600' }],
};

const WorkerDashboard: React.FC<{ theme: Theme }> = ({ theme }) => {
  const dark = theme === 'dark';
  const { user, profile, isWorker, isAdmin } = useAuth();
  const { tick } = useNotifications();
  const { search } = useRouter();
  const { t } = useI18n();
  useSeo(t('wk.title'));
  const [rows, setRows] = useState<BookingRow[]>([]);
  const [tab, setTab] = useState<'active' | 'done'>('active');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [noteFor, setNoteFor] = useState<{ b: BookingRow; to: string } | null>(null);
  const [noteText, setNoteText] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    const { data: wid } = await supabase.rpc('my_worker_id');
    if (!wid) { setRows([]); setLoading(false); return; }          // not linked to a worker record (for example an admin)
    const { data, error } = await supabase.from('bookings').select('*').eq('worker_id', wid).order('assigned_at', { ascending: false, nullsFirst: false });
    if (error) setErr(error.message);
    setRows((data || []) as BookingRow[]);
    setLoading(false);
  }, [user]);
  useEffect(() => { load(); }, [load, tick]);

  // v4: window.prompt() blocked the whole page and was unusable on mobile.
  // Decline / Complete now open a small inline note box instead.
  const askNote = (b: BookingRow, to: string) => {
    if (to === 'DECLINED' || to === 'COMPLETED') { setNoteFor({ b, to }); setNoteText(''); return; }
    act(b, to, null);
  };
  const act = async (b: BookingRow, to: string, note: string | null) => {
    setBusy(b.id + to); setErr('');
    const { error } = await supabase.rpc('worker_update_status', { p_booking: b.id, p_status: to, p_note: note });
    setBusy('');
    if (error) setErr(error.message);
    load();
  };

  if (!isWorker && !isAdmin) {
    return <div className="p-10 md:p-20 text-center max-w-lg mx-auto min-h-[60vh]"><p className="font-bold">{t('wk.notWorker')}</p></div>;
  }

  const active = rows.filter(b => !['COMPLETED', 'CANCELLED'].includes(b.status));
  const done = rows.filter(b => ['COMPLETED', 'CANCELLED'].includes(b.status));
  const list = tab === 'active' ? active : done;
  const focus = search.get('b');
  const card = `p-5 md:p-6 rounded-3xl border ${dark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-[#E2E8F0] shadow-lg shadow-blue-500/5'}`;

  return (
    <div className="p-4 md:p-12 max-w-3xl mx-auto min-h-screen animate-fade-in">
      <h1 className="text-3xl md:text-4xl font-black italic tracking-tighter mb-1">{t('wk.title')}</h1>
      <p className="opacity-60 font-bold mb-6">{profile?.full_name} · {t('wk.sub')}</p>
      <AlertSettings dark={dark} />
      {err && <div role="alert" className="mb-4 p-4 rounded-2xl bg-red-500/10 text-red-600 text-sm font-bold">{err}</div>}

      <div className="flex gap-2 mb-5">
        {([['active', `${t('wk.active')} (${active.length})`], ['done', `${t('wk.done')} (${done.length})`]] as const).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest ${tab === k ? 'bg-blue-600 text-white' : dark ? 'bg-[#1E293B]' : 'bg-[#F1F5F9]'}`}>{label}</button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="text-center opacity-50 py-16">{loading ? t('common.loading') : t('wk.none')}</p>
      ) : (
        <ul className="space-y-4">
          {list.map(b => {
            const map = mapsLink(b.location, b.lat, b.lng);
            return (
              <li key={b.id} className={`${card} ${focus === b.id ? 'ring-2 ring-blue-500' : ''}`}>
                <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                  <div>
                    <p className="font-mono text-[11px] opacity-50 font-bold">{b.request_code}</p>
                    <h2 className="text-xl font-black leading-tight">{b.service_name}</h2>
                  </div>
                  <span className="px-3 py-1 rounded-full text-[11px] font-black bg-blue-500/10 text-blue-600">{t(`st.${b.status}` as Key)}</span>
                </div>

                <dl className="text-sm space-y-2 mb-4">
                  <div><dt className="text-[10px] font-black uppercase tracking-widest opacity-50">{t('wk.customer')}</dt>
                    <dd className="font-bold">{b.customer_name} · <a className="text-blue-600" href={`tel:${b.customer_phone}`}>{b.customer_phone}</a></dd></div>
                  {b.location && <div><dt className="text-[10px] font-black uppercase tracking-widest opacity-50">{t('req.location')}</dt><dd>{b.location}</dd></div>}
                  {b.preferred_date && <div><dt className="text-[10px] font-black uppercase tracking-widest opacity-50">{t('wk.when')}</dt><dd>{fmtDate(b.preferred_date)}</dd></div>}
                  {b.details && <div><dt className="text-[10px] font-black uppercase tracking-widest opacity-50">{t('req.details')}</dt><dd className="whitespace-pre-line">{b.details}</dd></div>}
                  {b.notes && <div className={`p-3 rounded-xl ${dark ? 'bg-[#0F172A]' : 'bg-amber-50'}`}><dt className="text-[10px] font-black uppercase tracking-widest text-amber-600">{t('wk.instructions')}</dt><dd className="whitespace-pre-line">{b.notes}</dd></div>}
                </dl>

                <div className="flex flex-wrap gap-2">
                  {map && <a href={map} target="_blank" rel="noopener noreferrer" className="px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest bg-amber-500 text-white">🧭 {t('wk.navigate')}</a>}
                  <a href={`tel:${b.customer_phone}`} className="px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest border border-blue-500/40 text-blue-600">📞</a>
                  {b.customer_phone && <a href={`https://wa.me/${toWaNumber(b.customer_phone)}`} target="_blank" rel="noopener noreferrer" className="px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest bg-[#25D366] text-white">💬</a>}
                  {(NEXT[b.status] || []).map(n => (
                    <button key={n.to} disabled={!!busy} onClick={() => askNote(b, n.to)}
                      className={`flex-1 min-w-[140px] px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest text-white ${n.style} ${busy ? 'opacity-60' : ''}`}>{t(n.label)}</button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {noteFor && (
        <div role="dialog" aria-label={noteFor.to === 'DECLINED' ? t('wk.declineReason') : t('wk.completeNote')} className="fixed inset-0 z-[120] bg-black/50 flex items-end sm:items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl ${dark ? 'bg-[#1E293B] text-white' : 'bg-white'}`}>
            <h2 className="font-display text-lg font-extrabold mb-1">{noteFor.b.service_name}</h2>
            <p className="text-sm opacity-70 mb-4">{noteFor.to === 'DECLINED' ? t('wk.declineReason') : t('wk.completeNote')}</p>
            <textarea value={noteText} onChange={e => setNoteText(e.target.value)} rows={3} maxLength={500}
              className={`w-full p-4 rounded-2xl border outline-none focus:ring-2 focus:ring-indigo-500 text-sm mb-4 ${dark ? 'bg-[#0F172A] border-[#334155] text-white' : 'bg-white border-slate-200'}`} />
            <div className="flex gap-2">
              <button onClick={() => setNoteFor(null)} className={`flex-1 py-3 rounded-2xl font-black text-sm border ${dark ? 'border-[#334155]' : 'border-slate-200'}`}>Back</button>
              <button onClick={() => { const nf = noteFor; setNoteFor(null); act(nf.b, nf.to, noteText.trim() || null); }} className="flex-1 py-3 rounded-2xl font-black text-sm bg-indigo-600 text-white">Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkerDashboard;
