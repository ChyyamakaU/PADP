import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.js';

export const PUBLIC_LANG_STORAGE_KEY = 'padp_public_lang';

const LanguageContext = createContext(null);

function readStoredLanguage() {
  try {
    const saved = localStorage.getItem(PUBLIC_LANG_STORAGE_KEY);
    return saved === 'ha' ? 'ha' : 'en';
  } catch {
    return 'en';
  }
}

function getByPath(obj, path) {
  return String(path || '')
    .split('.')
    .reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readStoredLanguage);

  const setLang = useCallback((nextLang) => {
    const normalized = nextLang === 'ha' ? 'ha' : 'en';
    setLangState(normalized);
    try {
      localStorage.setItem(PUBLIC_LANG_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'ha' ? 'ha' : 'en';
    }
  }, [lang]);

  const t = useCallback(
    (path, vars) => {
      const currentDict = TRANSLATIONS[lang] || TRANSLATIONS.en;
      let value = getByPath(currentDict, path);
      if (value === undefined) {
        value = getByPath(TRANSLATIONS.en, path);
      }
      if (typeof value === 'string' && vars && typeof vars === 'object') {
        return Object.entries(vars).reduce(
          (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v ?? '')),
          value,
        );
      }
      return value !== undefined ? value : path;
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}

export function useOptionalLanguage() {
  return useContext(LanguageContext);
}
