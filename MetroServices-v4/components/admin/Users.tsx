import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { PAGE_SIZE, Ui, box, inp, safeQ } from './ui.ts';
import Pager from './Pager.tsx';

const Users: React.FC<Ui> = ({ dark, say }) => {
  const { user } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    let query = supabase.from('profiles').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
    const s = safeQ(q);
    if (s) query = query.or(`full_name.ilike.%${s}%,email.ilike.%${s}%,phone.ilike.%${s}%`);
    const { data, count, error } = await query;
    if (error) return say(error.message, true);
    setRows(data || []); setTotal(count ?? 0);
  }, [page, q, say]);
  useEffect(() => { setPage(0); }, [q]);
  useEffect(() => { load(); }, [load]);

  const setRole = async (id: string, role: string) => {
    if (id === user?.id) return say("You can't change your own role.", true);
    const { error } = await supabase.from('profiles').update({ role }).eq('id', id);
    if (error) say(error.message, true); else { say('Role updated'); load(); }
  };

  return (
    <div>
      <input className={inp(dark) + ' !w-64 mb-3'} type="search" placeholder="Search users…" value={q} onChange={e => setQ(e.target.value)} />
      <div className={`overflow-x-auto ${box(dark)}`}>
        <table className="w-full text-sm text-left">
          <thead><tr className="text-[10px] uppercase tracking-widest opacity-50">{['Name', 'Email', 'Phone', 'Joined', 'Role'].map(h => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(u => (
              <tr key={u.id} className={`border-t ${dark ? 'border-[#334155]' : 'border-[#E2E8F0]'}`}>
                <td className="px-4 py-2 font-bold">{u.full_name || '—'}</td>
                <td className="px-4 py-2">{u.email}</td>
                <td className="px-4 py-2">{u.phone}</td>
                <td className="px-4 py-2 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-2">
                  {u.role === 'worker'
                    ? <span className="text-xs font-bold text-teal-600">worker (change in Workers tab)</span>
                    : <select className={inp(dark) + ' !w-32'} value={u.role} onChange={e => setRole(u.id, e.target.value)}><option>user</option><option>admin</option></select>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={total} onPage={setPage} />
    </div>
  );
};

export default Users;
