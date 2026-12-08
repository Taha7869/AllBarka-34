import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { ensureLocale, getLocale } from '../i18n/locales';

export type LanguageCode = 'en' | 'ur' | 'ar';

export interface LanguageContextValue {
  language: LanguageCode;
  isRtl: boolean;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string, defaultText?: string) => string;
}

const STORAGE_KEY = 'allbarka_language';

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

/** Saved language, read before the first render so main.tsx can fetch the UR/AR dictionary first. */
export function readSavedLanguage(): LanguageCode {
  return getInitialLanguage();
}

function getInitialLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'ur' || saved === 'ar') {
      return saved;
    }
  } catch {
    // localStorage restricted in certain private modes
  }
  return 'en';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode; initialLanguage?: LanguageCode }> = ({
  children,
  initialLanguage,
}) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => initialLanguage || getInitialLanguage());
  // Bumped when a lazily loaded dictionary arrives, so t() re-reads it.
  const [, setLoadedVersion] = useState(0);

  const isRtl = useMemo(() => language === 'ur' || language === 'ar', [language]);

  const setLanguage = useCallback((lang: LanguageCode) => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    if (getLocale(lang)) {
      setLanguageState(lang);
      return;
    }
    // Switch text and direction together once the Urdu/Arabic chunk is here (usually < 100 ms).
    ensureLocale(lang).then(() => setLanguageState(lang), () => setLanguageState(lang));
  }, []);

  // Safety net: the saved language's dictionary was not preloaded (main.tsx normally does it).
  useEffect(() => {
    if (getLocale(language)) return;
    let active = true;
    ensureLocale(language).then(() => { if (active) setLoadedVersion(v => v + 1); }, () => {});
    return () => { active = false; };
  }, [language]);

  // Update document attributes without remounting or breaking existing state
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = language;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    if (isRtl) {
      document.documentElement.classList.add('rtl');
      if (!document.getElementById('allbarka-rtl-fonts')) {
        const link = document.createElement('link');
        link.id = 'allbarka-rtl-fonts';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Noto+Nastaliq+Urdu:wght@400;700&display=swap';
        document.head.appendChild(link);
      }
    } else {
      document.documentElement.classList.remove('rtl');
    }
  }, [language, isRtl]);

  const dictionary = getLocale(language) || getLocale('en')!;
  const t = useCallback((key: string, defaultText = ''): string => {
    return dictionary[key] || defaultText || key;
  }, [dictionary]);

  const value = useMemo(() => ({
    language,
    isRtl,
    setLanguage,
    t
  }), [language, isRtl, setLanguage, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      language: 'en',
      isRtl: false,
      setLanguage: () => {},
      t: (key: string, defaultText = '') => defaultText || key
    };
  }
  return context;
}
