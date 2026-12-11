import React, { useEffect, useRef, useState } from 'react';
import { Theme } from '../types.ts';
import { useNotifications } from '../context/NotificationsContext.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { Link } from '../lib/router.tsx';
import NotificationList from './NotificationList.tsx';
import { AlertSettings } from './NotificationsPage.tsx';

const NotificationBell: React.FC<{ theme: Theme }> = ({ theme }) => {
  const dark = theme === 'dark';
  const { unread } = useNotifications();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [ring, setRing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const prev = useRef(unread);

  useEffect(() => {
    if (unread > prev.current) { setRing(true); setTimeout(() => setRing(false), 1800); }
    prev.current = unread;
  }, [unread]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(o => !o)} aria-label={t('nt.title')} aria-expanded={open}
        className={`relative p-2.5 rounded-xl theme-transition hover:scale-110 ${dark ? 'bg-[#1E293B]' : 'bg-[#F1F5F9]'}`}>
        <span className={`inline-block text-lg leading-none ${ring ? 'animate-ring' : ''}`}>🔔</span>
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className={`fixed left-2 right-2 top-[72px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-3 sm:w-96 max-h-[80vh] overflow-y-auto rounded-3xl border shadow-2xl p-4 z-[120] animate-slide-down
          ${dark ? 'bg-[#0F172A] border-[#334155]' : 'bg-white border-[#E2E8F0]'}`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-black text-sm uppercase tracking-widest">{t('nt.title')}</h3>
            <Link to="/notifications" onClick={() => setOpen(false)} className="text-xs font-bold text-blue-600">{t('nt.viewAll')}</Link>
          </div>
          <AlertSettings dark={dark} />
          <NotificationList theme={theme} limit={8} onPick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
