import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ALL_STATUSES, BookingRow, WorkerRow } from '../../types.ts';
import { supabase } from '../../lib/supabase.ts';
import { useNotifications } from '../../context/NotificationsContext.tsx';
import { useRouter } from '../../lib/router.tsx';
import { mapsLink, toWaNumber } from '../../lib/config.ts';
import { fmtDate, timeAgo } from '../../lib/time.ts';
import { PAGE_SIZE, Ui, box, btn, inp, safeQ } from './ui.ts';
import Pager from './Pager.tsx';

const LABEL: Record<string, string> = { INQUIRY: 'New', CONTACTED: 'Called', ASSIGNED: 'Assigned', ACCEPTED: 'Accepted', ON_THE_WAY: 'On the way', REACHED: 'At site', COMPLETED: 'Completed', CANCELLED: 'Cancelled' };
const COLOR: Record<string, string> = { INQUIRY: 'bg-red-500/10 text-red-600', COMPLETED: 'bg-green-500/10 text-green-600', CANCELLED: 'bg-gray-500/10 text-gray-500' };

const Requests: React.FC<Ui> = ({ dark, say }) => {
  const { tick } = useNotifications();
  const { search } = useRouter();
  const focusId = search.get('b');
  const [rows, setRows] = useState<BookingRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState('ALL');
  const [q, setQ] = useState('');
  const [workers, setWorkers] = useState<WorkerRow[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(focusId);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);

  // every worker (so a task held by someone who was switched to INACTIVE still shows their name); only ACTIVE ones are offered for new assignments
  useEffect(() => { supabase.from('workers').select('*').order('full_name').then(({ data }) => setWorkers((data || []) as WorkerRow[])); }, []);
  useEffect(() => { setPage(0); }, [status, q]);
  useEffect(() => { if (focusId) setOpen(focusId); }, [focusId]);

  const load = useCallback(async () => {
    const my = ++seq.current;
    let query = supabase.from('bookings').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
    if (status !== 'ALL') query = query.eq('status', status);
    const s = safeQ(q);
    if (s) query = query.or(`customer_name.ilike.%${s}%,customer_phone.ilike.%${s}%,request_code.ilike.%${s}%,service_name.ilike.%${s}%,location.ilike.%${s}%`);
    const { data, count, error } = await query;
    if (my !== seq.current) return;                      // a newer request already replaced this one
    if (error) { say(error.message, true); setLoading(false); return; }
    let list = (data || []) as BookingRow[];
    // a notification link may point at a request that is not on this page
    if (focusId && page === 0 && status === 'ALL' && !s && !list.some(b => b.id === focusId)) {
      const { data: one } = await supabase.from('bookings').select('*').eq('id', focusId).maybeSingle();
      if (one) list = [one as BookingRow, ...list];
    }
    setRows(list); setTotal(count ?? 0); setLoading(false);
    if (list.length) {
      const { data: n } = await supabase.from('booking_notes').select('booking_id,note').in('booking_id', list.map(b => b.id));
      setNotes(Object.fromEntries((n || []).map((r: any) => [r.booking_id, r.note])));
    }
  }, [page, status, q, focusId, say]);

  useEffect(() => { const h = setTimeout(load, q ? 250 : 0); return () => clearTimeout(h); }, [load, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = async (b: BookingRow, v: Partial<BookingRow>, ok = 'Updated') => {
    const { error } = await supabase.from('bookings').update(v).eq('id', b.id);
    if (error) say(error.message, true); else { say(ok); load(); }
  };

  const assign = (b: BookingRow, workerId: string) => {
    if (!workerId) return patch(b, { worker_id: null, status: ['ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'REACHED'].includes(b.status) ? 'INQUIRY' : b.status }, 'Worker removed');
    const w = workers.find(x => x.id === workerId);
    if (workerId === b.worker_id) return;
    // a different worker has to accept the task themselves, whatever stage the previous one had reached
    patch(b, { worker_id: workerId, status: ['COMPLETED', 'CANCELLED'].includes(b.status) ? b.status : 'ASSIGNED' },
      w?.user_id ? `Assigned to ${w.full_name}. They have been notified.` : `Assigned to ${w?.full_name}, but they have no login linked, so call them.`);
  };

  const saveNote = async (b: BookingRow, note: string) => {
    if ((notes[b.id] || '') === note) return;
    const { error } = await supabase.from('booking_notes').upsert({ booking_id: b.id, note, updated_at: new Date().toISOString() });
    if (error) say(error.message, true); else { setNotes(p => ({ ...p, [b.id]: note })); say('Private note saved'); }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-4">
        <input className={inp(dark) + ' !w-64'} type="search" placeholder="Search name, phone, code, service…" value={q} onChange={e => setQ(e.target.value)} />
        <select className={inp(dark) + ' !w-44'} value={status} onChange={e => setStatus(e.target.value)}>
          {['ALL', ...ALL_STATUSES].map(s => <option key={s} value={s}>{s === 'ALL' ? 'All statuses' : LABEL[s]}</option>)}
        </select>
      </div>

      {rows.length === 0 ? <p className="text-center opacity-50 py-16">{loading ? 'Loading…' : 'No requests.'}</p> : (
        <ul className="space-y-3">
          {rows.map(b => {
            const isOpen = open === b.id;
            const worker = workers.find(w => w.id === b.worker_id);
            const map = mapsLink(b.location, b.lat, b.lng);
            return (
              <li key={b.id} className={`${box(dark)} ${focusId === b.id ? 'ring-2 ring-blue-500' : ''}`}>
                <button className="w-full text-left p-4 flex flex-wrap items-center gap-3" onClick={() => setOpen(isOpen ? null : b.id)} aria-expanded={isOpen}>
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black ${COLOR[b.status] || 'bg-blue-500/10 text-blue-600'}`}>{LABEL[b.status]}</span>
                  <span className="font-mono text-[11px] opacity-50">{b.request_code}</span>
                  <span className="font-black flex-1 min-w-[10rem]">{b.source === 'contact' ? '✉️ Message' : b.service_name}</span>
                  <span className="text-sm">{b.customer_name} · {b.customer_phone}</span>
                  <span className="text-[11px] opacity-50 whitespace-nowrap">{timeAgo(b.created_at)}</span>
                </button>

                {isOpen && (
                  <div className={`border-t p-4 grid lg:grid-cols-2 gap-5 ${dark ? 'border-[#334155]' : 'border-[#E2E8F0]'}`}>
                    <div className="space-y-2 text-sm">
                      <p><b>{b.customer_name}</b> · <a className="text-blue-600" href={`tel:${b.customer_phone}`}>📞 {b.customer_phone}</a>
                        {b.customer_phone && <> · <a className="text-green-600" href={`https://wa.me/${toWaNumber(b.customer_phone)}`} target="_blank" rel="noopener noreferrer">💬 WhatsApp</a></>}</p>
                      {b.customer_email && <p>✉️ {b.customer_email}</p>}
                      {b.location && <p>📍 {b.location} {map && <a className="text-blue-600" href={map} target="_blank" rel="noopener noreferrer">Open map</a>}</p>}
                      {!b.location && map && <p>📍 <a className="text-blue-600" href={map} target="_blank" rel="noopener noreferrer">Open map (shared location)</a></p>}
                      {b.preferred_date && <p>📅 {fmtDate(b.preferred_date)}</p>}
                      {b.details && <p className={`p-3 rounded-xl whitespace-pre-line ${dark ? 'bg-[#0F172A]' : 'bg-[#F8FAFC]'}`}>{b.details}</p>}
                      {b.worker_note && <p className="p-3 rounded-xl bg-amber-500/10 text-amber-700"><b>Worker note:</b> {b.worker_note}</p>}
                      <p className="text-[11px] opacity-50">{new Date(b.created_at).toLocaleString()} {b.user_id ? '· has account' : '· guest'}</p>
                    </div>

                    <div className="space-y-3">
                      <label className="block text-[10px] font-black uppercase tracking-widest opacity-50">Status
                        <select className={inp(dark) + ' mt-1'} value={b.status} onChange={e => patch(b, { status: e.target.value as BookingRow['status'] })}>
                          {ALL_STATUSES.map(s => <option key={s} value={s}>{LABEL[s]}</option>)}
                        </select></label>
                      <label className="block text-[10px] font-black uppercase tracking-widest opacity-50">Assign worker
                        <select className={inp(dark) + ' mt-1'} value={b.worker_id || ''} onChange={e => assign(b, e.target.value)}>
                          <option value="">— none —</option>
                          {workers.filter(w => w.status === 'ACTIVE' || w.id === b.worker_id).map(w => <option key={w.id} value={w.id}>{w.worker_code} · {w.full_name}{w.status === 'ACTIVE' ? '' : ' · inactive'}{w.skill ? ` (${w.skill})` : ''}{w.user_id ? '' : ' · no login'}</option>)}
                        </select></label>
                      {worker && !worker.user_id && <p className="text-xs text-amber-600 font-bold">⚠ {worker.full_name} has no login linked, so they will not get an alert. Call {worker.phone}.</p>}
                      <label className="block text-[10px] font-black uppercase tracking-widest opacity-50">Instructions for the worker (the worker AND the customer can see this)
                        <textarea className={inp(dark) + ' mt-1'} rows={2} defaultValue={b.notes || ''} key={b.id + (b.notes || '')}
                          onBlur={e => e.target.value !== (b.notes || '') && patch(b, { notes: e.target.value || null }, 'Instructions saved')} /></label>
                      <label className="block text-[10px] font-black uppercase tracking-widest opacity-50">Private admin note (only admins)
                        <textarea className={inp(dark) + ' mt-1'} rows={2} defaultValue={notes[b.id] || ''} key={b.id + 'n' + (notes[b.id] || '')}
                          onBlur={e => saveNote(b, e.target.value)} /></label>
                      <div className="flex gap-2">
                        {b.status === 'INQUIRY' && <button className={`${btn} bg-blue-600`} onClick={() => patch(b, { status: 'CONTACTED' }, 'Marked as called')}>Mark called</button>}
                        {!['COMPLETED', 'CANCELLED'].includes(b.status) && <button className={`${btn} bg-red-700`} onClick={() => confirm('Cancel this request?') && patch(b, { status: 'CANCELLED' })}>Cancel</button>}
                      </div>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Pager page={page} total={total} onPage={setPage} />
    </div>
  );
};

export default Requests;
