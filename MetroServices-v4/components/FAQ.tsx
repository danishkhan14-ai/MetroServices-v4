import React, { useState } from 'react';
import { Theme } from '../types.ts';
import { CONTACT_PHONE_PRETTY } from '../lib/config.ts';

const QA = [
  { q: 'Do I need an account to raise a request?', a: 'No. Pick a service, fill the short form (name, mobile, where and when) and we call you back. Logging in only helps you see all your requests in one place.' },
  { q: 'How do I track my request without logging in?', a: 'Use the Track page with your request ID (for example MTR-00012) and the mobile number you used. It shows the live status — received, worker assigned, on the way, completed.' },
  { q: 'Are the prices on the service cards final?', a: 'No — they are indicative starting prices, marked with *. The team confirms the exact price on call, after understanding quantity, location and date. Materials like bricks and cement follow the day\'s market rate.' },
  { q: 'What documents should I keep ready?', a: 'For certificates: ID proof, address proof and any old document for correction. For events: venue, guest count and date. For construction: quantity and site location. Each service page lists what to keep ready.' },
  { q: 'How fast will someone call me back?', a: 'Usually within working hours the same day. If you raise a request late at night, we call the next morning. For anything urgent, call us directly.' },
  { q: 'Can I cancel a request?', a: `Yes — from My Requests if you are logged in, or by calling ${CONTACT_PHONE_PRETTY} with your request ID. You can cancel free while the status is still Received or We called you.` },
];

const FAQ: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const [open, setOpen] = useState(0);
  return (
    <section className={`py-16 md:py-20 px-4 md:px-8 ${isDark ? 'bg-[#0F172A]' : 'bg-slate-50'}`}>
      <div className="max-w-3xl mx-auto">
        <h2 className={`font-display text-3xl md:text-4xl font-extrabold tracking-tight text-center mb-10 ${isDark ? 'text-white' : 'text-slate-900'}`}>Questions, answered</h2>
        <div className="space-y-3">
          {QA.map((item, i) => (
            <div key={item.q} className={`rounded-3xl border overflow-hidden ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-slate-200'}`}>
              <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}
                className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left font-bold text-[15px]">
                <span>{item.q}</span><span className="text-indigo-600 text-xl shrink-0" aria-hidden="true">{open === i ? '−' : '+'}</span>
              </button>
              {open === i && <p className="px-6 pb-6 text-sm leading-relaxed opacity-75">{item.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
export default FAQ;
