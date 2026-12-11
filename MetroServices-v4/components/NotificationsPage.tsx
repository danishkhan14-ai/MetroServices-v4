import React from 'react';
import { Theme } from '../types.ts';
import { useNotifications } from '../context/NotificationsContext.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';
import NotificationList from './NotificationList.tsx';

export const AlertSettings: React.FC<{ dark: boolean }> = ({ dark }) => {
  const { permission, requestPermission, soundOn, toggleSound, unread, markAllRead } = useNotifications();
  const { t } = useI18n();
  const chip = `px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border ${dark ? 'border-[#334155]' : 'border-[#E2E8F0] bg-white'}`;
  return (
    <div className="flex flex-wrap gap-2 mb-6">
      {permission === 'default' && <button onClick={requestPermission} className="px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest bg-blue-600 text-white">🔔 {t('nt.enable')}</button>}
      {permission === 'granted' && <span className={chip}>✅ {t('nt.enabled')}</span>}
      {permission === 'denied' && <span className={`${chip} text-amber-600`}>{t('nt.blocked')}</span>}
      <button onClick={toggleSound} className={chip}>{soundOn ? '🔊' : '🔇'}</button>
      {unread > 0 && <button onClick={markAllRead} className={chip}>{t('nt.markAll')}</button>}
    </div>
  );
};

const NotificationsPage: React.FC<{ theme: Theme; embedded?: boolean }> = ({ theme, embedded }) => {
  const dark = theme === 'dark';
  const { t } = useI18n();
  useSeo(embedded ? '' : t('nt.title'));
  return (
    <div className={embedded ? '' : 'p-4 md:p-12 max-w-3xl mx-auto min-h-screen'}>
      {!embedded && <h1 className="text-3xl md:text-4xl font-black italic tracking-tighter mb-6">{t('nt.title')}</h1>}
      <AlertSettings dark={dark} />
      <NotificationList theme={theme} showFilters />
    </div>
  );
};

export default NotificationsPage;
