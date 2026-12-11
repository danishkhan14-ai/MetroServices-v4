import React from 'react';
import { Theme } from '../types.ts';
import { useServices } from '../context/ServicesContext.tsx';
import { Link } from '../lib/router.tsx';
import { useI18n } from '../lib/i18n.tsx';
import { useSeo } from '../lib/seo.ts';
import { img } from '../lib/img.ts';
import { getBlogContent } from '../lib/blogContent.ts';
import { asBlogService, BLOG_IDS } from './Blog.tsx';

// Renders **bold**, ### headings and "- " bullet lists (the old page printed the raw symbols).
const inline = (text: string) =>
  text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i} className="font-black">{part.slice(2, -2)}</strong> : <React.Fragment key={i}>{part}</React.Fragment>);

const Rich: React.FC<{ text: string }> = ({ text }) => {
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];
  const flush = () => {
    if (bullets.length) {
      blocks.push(<ul key={`u${blocks.length}`} className="list-disc pl-6 space-y-1 my-4">{bullets.map((b, i) => <li key={i}>{inline(b)}</li>)}</ul>);
      bullets = [];
    }
  };
  text.split('\n').map(l => l.trim()).forEach(line => {
    if (line.startsWith('- ')) { bullets.push(line.slice(2)); return; }
    flush();
    if (!line) return;
    if (line.startsWith('### ')) blocks.push(<h2 key={`h${blocks.length}`} className="text-2xl font-black mt-8 mb-3">{line.slice(4)}</h2>);
    else blocks.push(<p key={`p${blocks.length}`} className="my-4">{inline(line)}</p>);
  });
  flush();
  return <>{blocks}</>;
};

const BlogDetail: React.FC<{ theme: Theme; serviceId: string }> = ({ theme, serviceId }) => {
  const isDark = theme === 'dark';
  const { services, ready } = useServices();
  const { t } = useI18n();
  const raw = BLOG_IDS.includes(serviceId) ? services.find(s => s.id === serviceId) : undefined;
  const service = raw ? asBlogService(raw) : undefined;
  const content = service ? getBlogContent(service.name, service.id) : '';
  useSeo(service ? `${service.name} guide` : t('blog.title'), content.replace(/[*#-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 155));

  if (!service && !ready) return <p className="p-20 text-center opacity-50 min-h-[60vh]">{t('common.loading')}</p>;

  if (!service) {
    return (
      <div className="p-20 text-center min-h-[60vh]">
        <p className="text-xl font-black mb-4">{t('req.notfound')}</p>
        <Link to="/insights" className="text-blue-600 font-bold">← {t('blog.back')}</Link>
      </div>
    );
  }

  return (
    <div className={`p-4 md:p-12 min-h-screen ${isDark ? 'bg-[#0F172A]' : 'bg-[#F8FAFC]'}`}>
      <div className="max-w-4xl mx-auto">
        <Link to="/insights" className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:gap-3 transition-all">← {t('blog.back')}</Link>

        <article className={`rounded-3xl overflow-hidden border ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-[#E2E8F0] shadow-xl'}`}>
          <img src={img(service.image, 1000)} alt={service.name} width={1000} height={400} className="w-full h-[260px] md:h-[400px] object-cover" decoding="async" />
          <div className="p-6 md:p-12">
            <span className={`inline-block px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest mb-6 ${isDark ? 'bg-blue-900/40 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>{service.category}</span>
            <h1 className="text-3xl md:text-5xl font-black mb-6 leading-tight italic tracking-tighter">Understanding {service.name}: The METRO Standard</h1>
            <div className={`text-base md:text-lg leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-600'}`}><Rich text={content} /></div>

            <div className={`mt-8 p-6 md:p-8 rounded-2xl border-l-4 border-l-blue-600 ${isDark ? 'bg-[#0F172A]' : 'bg-blue-50'}`}>
              <h3 className="font-bold mb-2">Why METRO ALL IN SERVICES for {service.name}?</h3>
              <p className="text-sm opacity-70">We handle everything through our dedicated HQ logistics team. Our goal is to simplify the process of {service.name.toLowerCase()} so you can focus on what matters most.</p>
            </div>

            <div className="mt-10 flex justify-center">
              <Link to={`/service/${service.id}`} className="bg-blue-600 text-white px-10 py-4 rounded-2xl font-black text-lg shadow-2xl shadow-blue-500/30 hover:bg-blue-700 hover:scale-105 transition-all text-center">
                {t('blog.cta', { name: service.name })}
              </Link>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};

export default BlogDetail;
