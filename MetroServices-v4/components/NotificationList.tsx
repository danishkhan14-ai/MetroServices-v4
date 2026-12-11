import React, { useState } from 'react';
import { Theme } from '../types.ts';
import { useNotifications } from '../context/NotificationsContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useRouter } from '../lib/router.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { timeAgo } from '../lib/time.ts';

const ICON: Record<string, string> = {
  new_request: '📥', request_received: '✅', task_assigned: '🛠️', worker_assigned: '👷', worker_declined: '⚠️', task_unassigned: '↩️', task_cancelled: '🚫',
  status_accepted: '👍', status_on_the_way: '🚗', status_reached: '📍', status_completed: '🎉', status_cancelled: '🚫', status_contacted: '📞', status_assigned: '👷',
};
const WHO: Record<string, string> = { user: 'Customer', worker: 'Worker', admin: 'HQ', system: 'System' };

interface Props { theme: Theme; limit?: number; showFilters?: boolean; onPick?: () => void }

const NotificationList: React.FC<Props> = ({ theme, limit, showFilters, onPick }) => {
  const dark = theme === 'dark';
  const { items, markRead, linkFor } = useNotifications();
  const { isAdmin } = useAuth();
  const { navigate } = useRouter();
  const { t } = useI18n();
  const [f, setF] = useState<'all' | 'unread' | 'user' | 'worker'>('all');

  let list = items;
  if (f === 'unread') list = list.filter(n => !n.is_read);
  if (f === 'user') list = list.filter(n => n.actor_role === 'user');
  if (f === 'worker') list = list.filter(n => n.actor_role === 'worker');
  if (limit) list = list.slice(0, limit);

  const tabs: [typeof f, string][] = [['all', t('nt.all')], ['unread', t('nt.unread')]];
  if (isAdmin) tabs.push(['user', t('nt.fromUsers')], ['worker', t('nt.fromWorkers')]);

  return (
    <div>
      {showFilters && (
        <div className="flex gap-2 overflow-x-auto mb-4">
          {tabs.map(([k, label]) => (
            <button key={k} onClick={() => setF(k)}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap ${f === k ? 'bg-blue-600 text-white' : dark ? 'bg-[#1E293B]' : 'bg-[#F1F5F9]'}`}>{label}</button>
          ))}
        </div>
      )}
      {list.length === 0 ? (
        <p className="text-center text-sm opacity-50 py-10">{t('nt.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {list.map(n => (
            <li key={n.id}>
              <button
                onClick={() => { markRead(n.id); onPick?.(); navigate(linkFor(n)); }}
                className={`w-full text-left p-4 rounded-2xl border flex gap-3 items-start transition-colors
                  ${n.is_read ? (dark ? 'border-[#334155] opacity-70' : 'border-[#E2E8F0] bg-white opacity-80') : (dark ? 'border-blue-500/40 bg-blue-500/10' : 'border-blue-200 bg-blue-50')}`}>
                <span className="text-xl leading-none mt-0.5">{ICON[n.type] || '🔔'}</span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="text-sm font-bold leading-snug truncate">{n.title}</span>
                    {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />}
                  </span>
                  {n.body && <span className="block text-xs opacity-70 mt-0.5 line-clamp-2">{n.body}</span>}
                  <span className="block text-[10px] font-black uppercase tracking-widest opacity-40 mt-1">{WHO[n.actor_role]} · {timeAgo(n.created_at)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default NotificationList;
