import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DICT, Key, Lang } from './locales.ts';
import { getStored, setStored } from './storage.ts';

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: Key, vars?: Record<string, string | number>) => string;
}
const Ctx = createContext<I18n>({ lang: 'en', setLang: () => {}, t: (k) => String(k) });
export const useI18n = () => useContext(Ctx);

const initial = (): Lang => {
  const saved = getStored('lang') as Lang | null;
  if (saved && DICT[saved]) return saved;
  return 'en';
};

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(initial);
  useEffect(() => { setStored('lang', lang); document.documentElement.lang = lang; }, [lang]);

  const t = useCallback((key: Key, vars?: Record<string, string | number>) => {
    let s = DICT[lang][key] ?? DICT.en[key] ?? String(key);
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    return s;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang: setLangState, t }), [lang, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};
