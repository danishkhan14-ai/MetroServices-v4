import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Theme } from '../../types.ts';
import { supabase } from '../../lib/supabase.ts';
import { useNotifications } from '../../context/NotificationsContext.tsx';
import { useRouter } from '../../lib/router.tsx';
import { useSeo } from '../../lib/seo.ts';
import NotificationsPage from '../NotificationsPage.tsx';
import NotificationList from '../NotificationList.tsx';
import { Ui, box } from './ui.ts';
import Requests from './Requests.tsx';
import Workers from './Workers.tsx';
import ServicesAdmin from './ServicesAdmin.tsx';
import Users from './Users.tsx';

const TABS = ['overview', 'bookings', 'notifications', 'workers', 'services', 'users'] as const;
type Tab = typeof TABS[number];
const TAB_LABEL: Record<Tab, string> = { overview: 'Overview', bookings: 'Requests', notifications: 'Alerts', workers: 'Workers', services: 'Services', users: 'Users' };

const AdminPanel: React.FC<{ theme: Theme }> = ({ theme }) => {
  const dark = theme === 'dark';
  useSeo('Admin');
  const { search, navigate } = useRouter();
  const { unread } = useNotifications();
  const raw = search.get('tab') as Tab | null;
  const tab: Tab = raw && TABS.includes(raw) ? raw : 'overview';
  const [msg, setMsg] = useState<{ t: string; err: boolean } | null>(null);
  // must be stable: child tabs reload when it changes
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const say = useCallback((t: string, err = false) => {
    setMsg({ t, err });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 5000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const ui: Ui = { dark, say };

  return (
    <div className="p-4 md:p-10 max-w-7xl mx-auto animate-fade-in min-h-screen">
      <h1 className="text-3xl md:text-4xl font-black italic tracking-tighter mb-6">ADMIN PANEL</h1>
      <div className="flex gap-2 overflow-x-auto mb-8" role="tablist">
        {TABS.map(t => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => navigate(`/admin?tab=${t}`)}
            className={`relative px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap ${tab === t ? 'bg-blue-600 text-white' : dark ? 'bg-[#1E293B]' : 'bg-[#F1F5F9]'}`}>
            {TAB_LABEL[t]}
            {t === 'notifications' && unread > 0 && <span className="ml-2 px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[9px]">{unread}</span>}
          </button>
        ))}
      </div>
      {msg && <div role="status" className={`fixed top-24 right-4 z-[200] max-w-sm px-5 py-3 rounded-xl text-xs font-bold text-white shadow-xl ${msg.err ? 'bg-red-600' : 'bg-green-600'}`}>{msg.t}</div>}
      {tab === 'overview' && <Overview {...ui} />}
      {tab === 'bookings' && <Requests {...ui} />}
      {tab === 'notifications' && <NotificationsPage theme={theme} embedded />}
      {tab === 'workers' && <Workers {...ui} />}
      {tab === 'services' && <ServicesAdmin {...ui} />}
      {tab === 'users' && <Users {...ui} />}
    </div>
  );
};

const Overview: React.FC<Ui> = ({ dark }) => {
  const { tick } = useNotifications();
  const { navigate } = useRouter();
  const [c, setC] = useState<Record<string, number>>({});
  useEffect(() => {
    const count = async (table: string, f?: (q: any) => any) => {
      let q = supabase.from(table).select('*', { count: 'exact', head: true });
      if (f) q = f(q);
      return (await q).count ?? 0;
    };
    Promise.all([
      count('bookings', q => q.eq('status', 'INQUIRY')),
      count('bookings', q => q.in('status', ['ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'REACHED'])),
      count('bookings', q => q.eq('status', 'COMPLETED')),
      count('bookings'),
      count('workers', q => q.eq('status', 'ACTIVE')),
      count('services'),
      count('profiles'),
    ]).then(([nw, ip, done, all, w, s, u]) => setC({ 'New requests': nw, 'In progress': ip, 'Completed': done, 'All requests': all, 'Active workers': w, 'Services': s, 'Users': u }));
  }, [tick]);
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(Object.entries(c) as [string, number][]).map(([k, v]) => (
          <button key={k} onClick={() => navigate(`/admin?tab=${k.includes('equest') || k === 'In progress' || k === 'Completed' ? 'bookings' : k === 'Users' ? 'users' : k === 'Services' ? 'services' : 'workers'}`)}
            className={`text-left p-6 ${box(dark)} ${k === 'New requests' && v > 0 ? 'ring-2 ring-red-500' : ''}`}>
            <p className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-2">{k}</p>
            <p className={`text-4xl font-black ${k === 'New requests' && v > 0 ? 'text-red-600' : 'text-blue-600'}`}>{v}</p>
          </button>
        ))}
      </div>
      <div>
        <h2 className="text-sm font-black uppercase tracking-widest opacity-60 mb-3">Latest activity from customers and workers</h2>
        <NotificationList theme={dark ? 'dark' : 'light'} limit={10} />
      </div>
    </div>
  );
};

export default AdminPanel;
