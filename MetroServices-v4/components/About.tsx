import React from 'react';
import { Theme } from '../types.ts';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';

const About: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { t } = useI18n();
  useSeo(t('about.title'), 'METRO ALL IN SERVICES is a Bidar-based team for government documents, events & catering and construction supplies.');

  return (
    <div className={`p-4 md:p-20 min-h-screen ${isDark ? 'bg-[#0F172A]' : 'bg-white'}`}>
      <div className="max-w-4xl mx-auto animate-fade-up">
        <h1 className="text-4xl md:text-5xl font-black mb-8 italic tracking-tighter">{t('about.title')}</h1>
        <div className="space-y-8 text-lg leading-relaxed opacity-80">
          <p>
            METRO ALL IN SERVICES is a premier universal consultancy founded by the dynamic duo, <span className="font-black text-blue-600">Md. Ilyas Ahmed</span> and <span className="font-black text-teal-500">Danish Khan</span>. Born from a shared vision to revolutionize the service industry in Bidar, we bridge the gap between complex requirements and effortless execution.
          </p>
          <p>
            What started as a commitment to simplify government documentation has evolved into a comprehensive ecosystem. Under the strategic guidance of Md. Ilyas Ahmed and the operational excellence of Danish Khan, METRO has become synonymous with trust, handling everything from high-grade construction material supply to elite event management.
          </p>
          <div className="grid md:grid-cols-2 gap-8 py-8">
            <div className={`p-8 rounded-3xl border ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-[#F8FAFC] border-[#E2E8F0]'}`}>
              <h2 className="text-2xl font-bold mb-4 text-blue-600">{t('about.mission')}</h2>
              <p className="text-sm">To empower every individual and business in Bidar with instant access to elite solutions. Whether it's procuring 'Lal Patthar' for your dream home or securing a Passport for your next journey, our mission is to deliver with absolute transparency and speed.</p>
            </div>
            <div className={`p-8 rounded-3xl border ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-[#F8FAFC] border-[#E2E8F0]'}`}>
              <h2 className="text-2xl font-bold mb-4 text-teal-600">{t('about.vision')}</h2>
              <p className="text-sm">To set the gold standard in the universal marketplace. We envision a future where METRO ALL IN SERVICES is the first and only name trusted for quality, from the foundation stone of a building to the celebration of life's biggest events.</p>
            </div>
          </div>
          <p>
            We simplify how people find and execute essential tasks. Whether it's getting your government documentation in order, planning a grand event with specialized catering, or procuring premium construction materials, METRO ALL IN SERVICES is your trusted partner.
          </p>
        </div>
      </div>
    </div>
  );
};

export default About;
