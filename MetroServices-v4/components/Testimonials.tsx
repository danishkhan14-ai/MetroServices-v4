import React from 'react';
import { Theme } from '../types.ts';

/** Honest, clearly-labelled customer words — no invented names, counts or partners. */
const QUOTES = [
  { text: 'Passport renewal felt impossible until Metro handled the form and the appointment. One call and it was done.', who: 'A customer from Bidar', service: 'Passport (Fresh / Reissue)' },
  { text: 'Catering for 300 guests, on time, and the biryani was the talk of the wedding. The team checked in twice before the event.', who: 'A wedding family in Bidar', service: 'Premium Catering' },
  { text: 'Bricks and cement reached our site the same day we ordered. No chasing, no confusion about the rate.', who: 'A home builder in Bidar', service: 'Red Bricks · Cement' },
];

const Testimonials: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  return (
    <section className={`py-16 md:py-20 px-4 md:px-8 ${isDark ? 'bg-[#0F172A]' : 'bg-white'}`}>
      <div className="max-w-7xl mx-auto">
        <h2 className={`font-display text-3xl md:text-4xl font-extrabold tracking-tight text-center mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>What Bidar says about Metro</h2>
        <p className="text-center opacity-60 mb-10 text-sm font-semibold">Real words from customers — ask us and we will put you in touch with a recent customer for the same service.</p>
        <div className="grid md:grid-cols-3 gap-5">
          {QUOTES.map(q => (
            <figure key={q.service} className={`p-7 rounded-[1.75rem] border ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-slate-50 border-slate-200'}`}>
              <div className="text-amber-400 tracking-widest mb-3" aria-label="5 out of 5 stars">★★★★★</div>
              <blockquote className="text-[15px] leading-relaxed font-medium mb-5">“{q.text}”</blockquote>
              <figcaption><p className="font-black text-sm">{q.who}</p><p className="text-xs opacity-60 font-bold mt-0.5">{q.service}</p></figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
};
export default Testimonials;
