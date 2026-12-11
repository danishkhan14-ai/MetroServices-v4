import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase, isConfigured } from '../lib/supabase.ts';
import { useAuth } from './AuthContext.tsx';
import { useRouter } from '../lib/router.tsx';
import { AppNotification } from '../types.ts';
import { getStored, setStored } from '../lib/storage.ts';

type Perm = 'default' | 'granted' | 'denied' | 'unsupported';

interface Ctx {
  items: AppNotification[];
  unread: number;
  tick: number;                         // increments on every new notification (pages use it to refresh live data)
  permission: Perm;
  soundOn: boolean;
  toggleSound: () => void;
  requestPermission: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  linkFor: (n: AppNotification) => string;
}

const C = createContext<Ctx>({
  items: [], unread: 0, tick: 0, permission: 'unsupported', soundOn: true,
  toggleSound: () => {}, requestPermission: async () => {}, markRead: async () => {}, markAllRead: async () => {}, linkFor: () => '/',
});
export const useNotifications = () => useContext(C);

const beep = () => {
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AC();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = 880; g.gain.value = 0.08;
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.frequency.setValueAtTime(1175, ctx.currentTime + 0.12); o.stop(ctx.currentTime + 0.3);
    setTimeout(() => ctx.close(), 500);
  } catch { /* browsers block sound until the user has clicked once; that is fine */ }
};

interface Toast { id: string; n: AppNotification }

export const NotificationsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile } = useAuth();
  const { navigate } = useRouter();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [tick, setTick] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [soundOn, setSoundOn] = useState(() => getStored('notifSound') !== 'off');
  const [permission, setPermission] = useState<Perm>(() => ('Notification' in window ? (Notification.permission as Perm) : 'unsupported'));
  const known = useRef<Set<string>>(new Set());
  const ready = useRef(false);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  const role = profile?.role ?? 'user';
  const linkFor = useCallback((n: AppNotification) => {
    if (role === 'admin') return n.booking_id ? `/admin?tab=bookings&b=${n.booking_id}` : '/admin?tab=notifications';
    if (role === 'worker') return '/worker';
    return '/account';
  }, [role]);
  const linkRef = useRef(linkFor); linkRef.current = linkFor;

  const announce = useCallback((n: AppNotification) => {
    setToasts(t => [...t.slice(-2), { id: n.id, n }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== n.id)), 8000);
    if (soundRef.current) beep();
    if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
      try {
        const note = new Notification(n.title, { body: n.body || '', tag: n.id, icon: '/favicon.svg' });
        note.onclick = () => { window.focus(); navigate(linkRef.current(n)); note.close(); };
      } catch { /* some mobile browsers only allow service-worker notifications */ }
    }
  }, [navigate]);

  // merge rows, announce the ones we have not seen (after the first load)
  const ingest = useCallback((rows: AppNotification[]) => {
    const fresh = rows.filter(r => !known.current.has(r.id));
    if (!fresh.length) return;
    fresh.forEach(r => known.current.add(r.id));
    setItems((prev: AppNotification[]) => {
      const map = new Map<string, AppNotification>(prev.map((p): [string, AppNotification] => [p.id, p]));
      rows.forEach(r => map.set(r.id, { ...(map.get(r.id) as AppNotification), ...r }));
      return [...map.values()].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 200);
    });
    if (ready.current) {
      fresh.filter(r => !r.is_read).forEach(announce);
      setTick(x => x + 1);
    }
  }, [announce]);

  const load = useCallback(async (uid: string) => {
    const { data } = await supabase.from('notifications').select('*').eq('recipient_id', uid).order('created_at', { ascending: false }).limit(100);
    if (data) ingest(data as AppNotification[]);
  }, [ingest]);

  useEffect(() => {
    known.current = new Set(); ready.current = false; setItems([]);
    if (!isConfigured || !user) return;
    const uid = user.id;
    let alive = true;
    load(uid).then(() => { if (alive) ready.current = true; });

    const ch = supabase.channel(`notif-${uid}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${uid}` },
        (payload) => ingest([payload.new as AppNotification]))
      .subscribe();

    // safety net: if realtime is not enabled/blocked, still pick up new rows within a minute
    const poll = setInterval(() => { if (document.visibilityState === 'visible') load(uid); }, 60000);
    const onVis = () => { if (document.visibilityState === 'visible') load(uid); };
    document.addEventListener('visibilitychange', onVis);

    return () => { alive = false; clearInterval(poll); document.removeEventListener('visibilitychange', onVis); supabase.removeChannel(ch); };
  }, [user?.id, load, ingest]); // eslint-disable-line react-hooks/exhaustive-deps

  const markRead = useCallback(async (id: string) => {
    setItems(p => p.map(n => n.id === id ? { ...n, is_read: true } : n));
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  }, []);

  const markAllRead = useCallback(async () => {
    if (!user) return;
    setItems(p => p.map(n => ({ ...n, is_read: true })));
    await supabase.from('notifications').update({ is_read: true }).eq('recipient_id', user.id).eq('is_read', false);
  }, [user]);

  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) return;
    const p = await Notification.requestPermission();
    setPermission(p as Perm);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundOn(s => { setStored('notifSound', s ? 'off' : 'on'); return !s; });
  }, []);

  const unread = items.filter(n => !n.is_read).length;

  return (
    <C.Provider value={{ items, unread, tick, permission, soundOn, toggleSound, requestPermission, markRead, markAllRead, linkFor }}>
      {children}
      {/* live pop-ups */}
      <div className="fixed top-20 right-3 md:right-6 z-[300] flex flex-col gap-3 w-[calc(100vw-1.5rem)] max-w-sm pointer-events-none" aria-live="polite">
        {toasts.map(({ id, n }) => (
          <button key={id}
            onClick={() => { markRead(n.id); setToasts(t => t.filter(x => x.id !== id)); navigate(linkFor(n)); }}
            className="pointer-events-auto text-left animate-slide-down bg-blue-600 text-white rounded-2xl shadow-2xl shadow-blue-900/30 p-4 border border-white/20">
            <p className="text-sm font-black leading-snug">🔔 {n.title}</p>
            {n.body && <p className="text-xs opacity-80 mt-1 line-clamp-2">{n.body}</p>}
          </button>
        ))}
      </div>
    </C.Provider>
  );
};
