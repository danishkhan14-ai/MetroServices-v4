import React, { useState } from 'react';
import { Service } from '../../types.ts';
import { supabase } from '../../lib/supabase.ts';
import { useServices } from '../../context/ServicesContext.tsx';
import { img } from '../../lib/img.ts';
import { PAGE_SIZE, Ui, box, btn, inp } from './ui.ts';
import Pager from './Pager.tsx';

const emptySvc = { id: '', name: '', category: 'HOME', description: '', icon: '🛠️', priority: '' };
const MAX_MB = 4;

const ServicesAdmin: React.FC<Ui> = ({ dark, say }) => {
  const { allServices, refresh } = useServices();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('ALL');
  const [page, setPage] = useState(0);
  const [form, setForm] = useState<typeof emptySvc | null>(null);
  const [busy, setBusy] = useState('');
  const isNew = form && !allServices.some(s => s.id === form.id);

  const run = async (p: PromiseLike<{ error: any }>, ok: string) => {
    const { error } = await p;
    if (error) say(error.message, true); else { say(ok); await refresh(); }
  };
  const filtered = allServices.filter(s => (cat === 'ALL' || s.category === cat) && s.name.toLowerCase().includes(q.toLowerCase()));
  const list = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const maxRank = Math.max(0, ...allServices.map(s => s.trendingRank || 0));

  const toggleTrending = (s: Service) => run(
    supabase.from('services').update({ is_trending: !s.isTrending, trending_rank: !s.isTrending ? maxRank + 1 : 0 }).eq('id', s.id), 'Trending updated');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const row = { name: form.name.trim(), category: form.category, description: form.description.trim(), icon: form.icon || '🛠️', priority: form.priority || null };
    const p = isNew
      ? supabase.from('services').insert({ ...row, id: form.id || `${form.category[0].toLowerCase()}${Date.now().toString(36)}` })
      : supabase.from('services').update(row).eq('id', form.id);
    await run(p, isNew ? 'Service added' : 'Service saved');
    setForm(null);
  };

  const upload = async (s: Service, file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return say('Please choose an image file.', true);
    if (file.size > MAX_MB * 1024 * 1024) return say(`Image is larger than ${MAX_MB} MB. Please shrink it first.`, true);
    setBusy(s.id);
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${s.id}-${Date.now()}.${ext}`;
    const up = await supabase.storage.from('service-images').upload(path, file, { cacheControl: '31536000', contentType: file.type });
    if (up.error) { setBusy(''); return say(up.error.message + ' (did you run v3_upgrade.sql?)', true); }
    const url = supabase.storage.from('service-images').getPublicUrl(path).data.publicUrl;
    await run(supabase.from('services').update({ image_url: url }).eq('id', s.id), 'Image updated');
    setBusy('');
  };
  const removeImage = (s: Service) => run(supabase.from('services').update({ image_url: null }).eq('id', s.id), 'Image reset to default');

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-4">
        <input className={inp(dark) + ' !w-56'} type="search" placeholder="Search services…" value={q} onChange={e => { setQ(e.target.value); setPage(0); }} />
        <select className={inp(dark) + ' !w-40'} value={cat} onChange={e => { setCat(e.target.value); setPage(0); }}>{['ALL', 'SOCIAL', 'EVENT', 'HOME'].map(c => <option key={c}>{c}</option>)}</select>
        <button className={btn + ' bg-green-600'} onClick={() => setForm({ ...emptySvc, id: `x${Date.now().toString(36)}` })}>+ Add service</button>
      </div>

      {form && (
        <form onSubmit={save} className={`p-5 mb-6 grid md:grid-cols-6 gap-3 ${box(dark)}`}>
          <input className={inp(dark)} required placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <select className={inp(dark)} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}><option>SOCIAL</option><option>EVENT</option><option>HOME</option></select>
          <input className={inp(dark)} placeholder="Icon (emoji)" value={form.icon} onChange={e => setForm({ ...form, icon: e.target.value })} />
          <select className={inp(dark)} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}><option value="">No priority</option><option>HIGH</option><option>MEDIUM</option><option>LOW</option></select>
          <input className={inp(dark) + ' md:col-span-2'} required placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          <div className="md:col-span-6 flex gap-2"><button className={btn + ' bg-blue-600'}>{isNew ? 'Add' : 'Save'}</button><button type="button" className={btn + ' bg-gray-500'} onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      )}

      <div className={`overflow-x-auto ${box(dark)}`}>
        <table className="w-full text-sm text-left">
          <thead><tr className="text-[10px] uppercase tracking-widest opacity-50">{['Image', 'Service', 'Category', 'Trending', 'Rank', 'Visible', ''].map((h, i) => <th key={i} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {list.map(s => (
              <tr key={s.id} className={`border-t ${dark ? 'border-[#334155]' : 'border-[#E2E8F0]'} ${s.isActive === false ? 'opacity-40' : ''}`}>
                <td className="px-4 py-2 min-w-[150px]">
                  <div className="flex items-center gap-2">
                    {s.image ? <img src={img(s.image, 120)} alt={s.name} width={48} height={48} loading="lazy" className="w-12 h-12 rounded-xl object-cover" /> : <span className="text-2xl">{s.icon}</span>}
                    <div className="flex flex-col gap-1">
                      <label className={`${btn} bg-blue-600 cursor-pointer text-center ${busy === s.id ? 'opacity-50' : ''}`}>{busy === s.id ? '…' : 'Upload'}
                        <input type="file" accept="image/*" className="hidden" disabled={busy === s.id} onChange={e => { upload(s, e.target.files?.[0]); e.target.value = ''; }} /></label>
                      <button className="text-[10px] font-bold text-red-600" onClick={() => removeImage(s)}>Reset</button>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2 font-bold">{s.icon} {s.name}</td>
                <td className="px-4 py-2 text-xs">{s.category}</td>
                <td className="px-4 py-2"><button onClick={() => toggleTrending(s)} className={`${btn} ${s.isTrending ? 'bg-red-600' : 'bg-gray-400'}`}>{s.isTrending ? 'Trending' : 'Off'}</button></td>
                <td className="px-4 py-2">{s.isTrending && <input key={`${s.id}-${s.trendingRank}`} type="number" min={1} className={inp(dark) + ' !w-16 !p-1'} defaultValue={s.trendingRank}
                  onBlur={e => { const n = parseInt(e.target.value, 10); if (Number.isFinite(n) && n >= 1 && n !== s.trendingRank) run(supabase.from('services').update({ trending_rank: n }).eq('id', s.id), 'Rank updated'); }} />}</td>
                <td className="px-4 py-2"><button onClick={() => run(supabase.from('services').update({ is_active: s.isActive === false }).eq('id', s.id), 'Visibility updated')}
                  className={`${btn} ${s.isActive === false ? 'bg-gray-400' : 'bg-green-600'}`}>{s.isActive === false ? 'Hidden' : 'Live'}</button></td>
                <td className="px-4 py-2 whitespace-nowrap space-x-2">
                  <button className={btn + ' bg-blue-600'} onClick={() => setForm({ id: s.id, name: s.name, category: s.category, description: s.description, icon: s.icon, priority: s.priority || '' })}>Edit</button>
                  <button className={btn + ' bg-red-700'} onClick={() => confirm(`Delete "${s.name}"?`) && run(supabase.from('services').delete().eq('id', s.id), 'Deleted')}>Del</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={filtered.length} onPage={setPage} />
    </div>
  );
};

export default ServicesAdmin;
