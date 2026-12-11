import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

// Tiny history-API router: real URLs, working back button, shareable links.
interface RouterCtx {
  path: string;
  search: URLSearchParams;
  navigate: (to: string, opts?: { replace?: boolean }) => void;
}
const Ctx = createContext<RouterCtx>({ path: '/', search: new URLSearchParams(), navigate: () => {} });
export const useRouter = () => useContext(Ctx);

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loc, setLoc] = useState(() => window.location.pathname + window.location.search);

  useEffect(() => {
    const onPop = () => setLoc(window.location.pathname + window.location.search);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: string, opts?: { replace?: boolean }) => {
    if (to === window.location.pathname + window.location.search) return;
    if (opts?.replace) window.history.replaceState(null, '', to);
    else window.history.pushState(null, '', to);
    setLoc(to);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const value = useMemo(() => {
    const [p, q = ''] = loc.split('?');
    const path = (p.replace(/\/+$/, '') || '/');
    return { path, search: new URLSearchParams(q), navigate };
  }, [loc, navigate]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

// A real <a href> (good for SEO, right-click, open in new tab) that navigates without a reload.
export const Link: React.FC<React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }> = ({ to, onClick, children, ...rest }) => {
  const { navigate } = useRouter();
  return (
    <a
      href={to}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === '_blank') return;
        e.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
};
