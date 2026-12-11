import { useEffect } from 'react';
import { BRAND, SITE_URL } from './config.ts';
import { useRouter } from './router.tsx';

const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', content);
};

// Per-page <title>, description, canonical and social tags.
export const useSeo = (title: string, description?: string, path?: string) => {
  const { path: current } = useRouter();
  useEffect(() => {
    const full = title ? `${title} | ${BRAND}` : `${BRAND} | Documents, Events & Construction in Bidar`;
    document.title = full;
    const url = SITE_URL + (path ?? current);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = url;
    setMeta('meta[property="og:title"]', 'property', 'og:title', full);
    setMeta('meta[property="og:url"]', 'property', 'og:url', url);
    if (description) {
      setMeta('meta[name="description"]', 'name', 'description', description);
      setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    }
  }, [title, description, path, current]);
};
