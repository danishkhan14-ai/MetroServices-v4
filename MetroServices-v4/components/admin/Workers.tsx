import React, { useCallback, useEffect, useState } from 'react';
import { WorkerRow } from '../../types.ts';
import { supabase } from '../../lib/supabase.ts';
import { useServices } from '../../context/ServicesContext.tsx';
import { PAGE_SIZE, Ui, box, btn, inp, safeQ } from './ui.ts';
import Pager from './Pager.tsx';

const empty = { full_name: '', phone: '', email: '', skill: '', area: '', notes: '' };

const Workers: React.FC<Ui> = ({ dark, say }) => {
  const { allServices } = useServices();
  const [rows, setRows] = useState<WorkerRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [form, setForm] = useState(empty);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    let query = supabase.from('workers').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
    const s = safeQ(q);
    if (s) query = query.or(`full_name.ilike.%${s}%,worker_code.ilike.%${s}%,phone.ilike.%${s}%,skill.ilike.%${s}%,area.ilike.%${s}%`);
    const { data, count, error } = await query;
    if (error) return say(error.message, true);
    setRows((data || []) as WorkerRow[]); setTotal(count ?? 0);
  }, [page, q, say]);
  useEffect(() => { setPage(0); }, [q]);
  useEffect(() => { load(); }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data, error } = await supabase.from('workers').insert({
      full_name: form.full_name.trim(), phone: form.phone.trim(), email: form.email.trim().toLowerCase() || null,
      skill: form.skill.trim() || null, area: form.area.trim() || null, notes: form.notes.trim() || null,
    }).select().single();
    if (error) return say(error.message, true);
    say(`Registered ${data.full_name} (${data.worker_code})` + (form.email ? '. When they sign up with that email they are linked automatically.' : '. Add their email or link an account so they get alerts.'));
    setForm(empty); load();
  };

  const patch = async (id: string, v: object, ok: string) => {
    const { error } = await supabase.from('workers').update(v).eq('id', id);
    if (error) say(error.message, true); else { say(ok); load(); }
  };

  const link = async (w: WorkerRow) => {
    const email = prompt(`Email of the signed-up account for ${w.full_name}:`, w.email || '');
    if (!email) return;
    const { data: p } = await supabase.from('profiles').select('id,email').eq('email', email.trim().toLowerCase()).maybeSingle();
    if (!p) return say('No account with that email yet. Ask them to sign up first.', true);
    const { error } = await supabase.rpc('link_worker', { p_worker: w.id, p_user: p.id });
    if (error) say(error.message, true); else { say(`Linked to ${p.email}`); load(); }
  };
  const unlink = async (w: WorkerRow) => {
    if (!confirm(`Unlink the login from ${w.full_name}?`)) return;
    const { error } = await supabase.rpc('link_worker', { p_worker: w.id, p_user: null });
    if (error) say(error.message, true); else { say('Unlinked'); load(); }
  };
  const del = async (w: WorkerRow) => {
    if (!confirm(`Remove ${w.full_name} (${w.worker_code})? Their past tasks stay but lose the worker name.`)) return;
    if (w.user_id) await supabase.rpc('link_worker', { p_worker: w.id, p_user: null });
    const { error } = await supabase.from('workers').delete().eq('id', w.id);
    if (error) say(error.message, true); else { say('Worker removed'); load(); }
  };

  return (
    <div>
      <form onSubmit={add} className={`p-5 mb-6 grid md:grid-cols-6 gap-3 ${box(dark)}`}>
        <p className="md:col-span-6 text-[10px] font-black uppercase tracking-widest opacity-50">Register new worker (ID is generated). Use the email they will sign up with so alerts work.</p>
        <input className={inp(dark)} required placeholder="Full name" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
        <input className={inp(dark)} required type="tel" placeholder="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
        <input className={inp(dark)} type="email" placeholder="Login email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
        <input className={inp(dark)} list="skills" placeholder="Skill / service" value={form.skill} onChange={e => setForm({ ...form, skill: e.target.value })} />
        <datalist id="skills">{allServices.map(s => <option key={s.id} value={s.name} />)}</datalist>
        <input className={inp(dark)} placeholder="Area (e.g. Bidar)" value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} />
        <button className={btn + ' bg-green-600'}>Register</button>
      </form>

      <input className={inp(dark) + ' !w-64 mb-3'} type="search" placeholder="Search workers…" value={q} onChange={e => setQ(e.target.value)} />
      <div className={`overflow-x-auto ${box(dark)}`}>
        <table className="w-full text-sm text-left">
          <thead><tr className="text-[10px] uppercase tracking-widest opacity-50">{['Worker ID', 'Name', 'Phone', 'Skill', 'Area', 'Login', 'Status', ''].map(h => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {rows.length ? rows.map(w => (
              <tr key={w.id} className={`border-t ${dark ? 'border-[#334155]' : 'border-[#E2E8F0]'}`}>
                <td className="px-4 py-2 font-mono font-bold text-blue-600">{w.worker_code}</td>
                <td className="px-4 py-2 font-bold">{w.full_name}{w.email && <span className="block text-[11px] font-normal opacity-50">{w.email}</span>}</td>
                <td className="px-4 py-2"><a href={`tel:${w.phone}`}>{w.phone}</a></td>
                <td className="px-4 py-2">{w.skill}</td>
                <td className="px-4 py-2">{w.area}</td>
                <td className="px-4 py-2">{w.user_id
                  ? <button className={`${btn} bg-green-600`} onClick={() => unlink(w)} title="Click to unlink">Linked ✓</button>
                  : <button className={`${btn} bg-amber-600`} onClick={() => link(w)}>Link account</button>}</td>
                <td className="px-4 py-2"><button className={`${btn} ${w.status === 'ACTIVE' ? 'bg-green-600' : 'bg-gray-400'}`}
                  onClick={() => patch(w.id, { status: w.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' }, 'Status updated')}>{w.status}</button></td>
                <td className="px-4 py-2"><button className={btn + ' bg-red-700'} onClick={() => del(w)}>Remove</button></td>
              </tr>
            )) : <tr><td colSpan={8} className="px-4 py-10 text-center opacity-40">No workers yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={total} onPage={setPage} />
    </div>
  );
};

export default Workers;
