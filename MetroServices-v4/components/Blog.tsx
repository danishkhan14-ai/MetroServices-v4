import React from 'react';
import { Service, Theme } from '../types.ts';
import { useServices } from '../context/ServicesContext.tsx';
import { Link } from '../lib/router.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';
import { img } from '../lib/img.ts';

// Which services get a guide, in display order.
export const BLOG_IDS = ['h41', 'h100', 'h101', 'e1', 'e4', 'e100', 'e101', 's1', 's2', 's4', 's42', 's6'];

// Income + Caste certificates are shown as one merged guide.
export const asBlogService = (s: Service): Service =>
  s.id === 's2'
    ? { ...s, name: 'Income & Caste Certificates', description: 'Complete assistance for legal Income proof and Caste (SC/ST/OBC) certification.' }
    : s;

const Blog: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { services } = useServices();
  const { t } = useI18n();
  useSeo(t('blog.title'), t('blog.desc'));

  const list = BLOG_IDS.map(id => services.find(s => s.id === id)).filter((s): s is Service => !!s).map(asBlogService);

  return (
    <div className={`p-4 md:p-20 min-h-screen ${isDark ? 'bg-[#0F172A]' : 'bg-[#F8FAFC]'}`}>
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-black mb-4">{t('blog.title')}</h1>
        <p className="text-lg md:text-xl opacity-60 mb-12">{t('blog.desc')}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {list.map(service => (
            <Link key={service.id} to={`/insights/${service.id}`}
              className={`rounded-3xl overflow-hidden border transition-all hover:-translate-y-1 block ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-[#E2E8F0] shadow-sm hover:shadow-lg'}`}>
              <img src={img(service.image, 600)} alt={service.name} width={600} height={192} className="w-full h-48 object-cover" loading="lazy" decoding="async" />
              <div className="p-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-2 block">{service.category}</span>
                <h2 className="text-xl font-bold mb-3 line-clamp-1">{service.name}</h2>
                <p className="text-sm opacity-60 mb-6 line-clamp-2">{service.description}</p>
                <span className="text-blue-500 font-bold flex items-center gap-2">{t('blog.read')} <span aria-hidden="true">→</span></span>
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-16 text-center">
          <Link to="/services" className="opacity-60 italic underline">{t('blog.visit')}</Link>
        </div>
      </div>
    </div>
  );
};

export default Blog;
