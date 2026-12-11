import React from 'react';
import { Theme } from '../types.ts';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';
import { ADDRESS, CONTACT_EMAIL, CONTACT_PHONE_PRETTY } from '../lib/config.ts';

// DRAFT policy written in plain language. Have a lawyer review it (India's DPDP Act 2023) before relying on it.
const Privacy: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { t } = useI18n();
  useSeo(t('privacy.title'), 'How METRO ALL IN SERVICES collects, uses and protects your personal information.');

  const sections: [string, React.ReactNode][] = [
    ['What we collect', 'When you raise a request or send a message we collect your name, mobile number and, if you give them, your email, address, preferred date, request details and the location you choose to attach. If you create an account we also store your login email and profile. Workers we engage have their contact details and task history stored.'],
    ['Why we collect it', 'Only to call you back, confirm your request, assign a worker, deliver the service, send you updates about your request, and keep a record of work done. We do not sell your information.'],
    ['Who can see it', 'Our admin team can see all requests. A worker can see only the tasks assigned to them, including the customer name, phone and address needed to do the job. Our hosting and database providers (Vercel and Supabase) process data on our behalf.'],
    ['Your location', 'We only read your location when you tap "Use my current location" on a request form, and only to send a worker to the right place.'],
    ['Notifications', 'If you allow browser notifications we use them only to tell you about your requests or tasks. You can turn them off in your browser at any time.'],
    ['AI assistant', 'Messages you type into the Metro Assistant are sent to Google Gemini to produce a reply. Please do not type sensitive information such as Aadhaar or bank details into the chat.'],
    ['How long we keep it', 'We keep request records for as long as needed to run the business and meet legal obligations. You can ask us to correct or delete your information.'],
    ['Your rights', 'You can ask to see, correct or delete your personal information, or withdraw your consent to be contacted, by calling or emailing us below.'],
    ['Contact us', <>{CONTACT_PHONE_PRETTY} · {CONTACT_EMAIL} · {ADDRESS}</>],
  ];

  return (
    <div className={`p-4 md:p-20 min-h-screen ${isDark ? 'bg-[#0F172A]' : 'bg-white'}`}>
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-black mb-3 italic tracking-tighter">{t('privacy.title')}</h1>
        <p className="opacity-50 text-sm mb-10">Last updated: October 2026</p>
        <div className="space-y-8">
          {sections.map(([h, body]) => (
            <section key={h}>
              <h2 className="text-xl font-black mb-2">{h}</h2>
              <p className="opacity-80 leading-relaxed">{body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Privacy;
