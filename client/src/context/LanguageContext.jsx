import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import enTranslations from '../locales/en.json';

const LanguageContext = createContext(null);

// All 22 official Indian scheduled languages + English as recognized in Eighth Schedule of the Constitution of India
export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', native: 'English', script: '' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', script: 'हिन्दी' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు', script: 'తెలుగు' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்', script: 'தமிழ்' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা', script: 'বাংলা' },
  { code: 'mr', label: 'Marathi', native: 'मराठी', script: 'मराठी' },
  { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી', script: 'ગુજરાતી' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', script: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'Malayalam', native: 'മലയാളം', script: 'മലയാളം' },
  { code: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ', script: 'ਪੰਜਾਬੀ' },
  { code: 'or', label: 'Odia', native: 'ଓଡ଼ିଆ', script: 'ଓଡ଼ିଆ' },
  { code: 'ur', label: 'Urdu', native: 'اردو', script: 'اردو' },
  { code: 'as', label: 'Assamese', native: 'অসমীয়া', script: 'অসমীয়া' },
  { code: 'sa', label: 'Sanskrit', native: 'संस्कृतम्', script: 'संस्कृत' },
  { code: 'ne', label: 'Nepali', native: 'नेपाली', script: 'नेपाली' },
  { code: 'mai', label: 'Maithili', native: 'मैथिली', script: 'मैथिली' },
  { code: 'sat', label: 'Santali', native: 'ᱥᱟᱱᱛᱟᱲᱤ', script: 'संताली' },
  { code: 'ks', label: 'Kashmiri', native: 'کٲشُر', script: 'कश्मीरी' },
  { code: 'doi', label: 'Dogri', native: 'डोगरी', script: 'डोगरी' },
  { code: 'kok', label: 'Konkani', native: 'कोंकणी', script: 'कोंकणी' },
  { code: 'sd', label: 'Sindhi', native: 'سنڌي', script: 'सिन्धी' },
  { code: 'brx', label: 'Bodo', native: 'बड़ो', script: 'बड़ो' },
  { code: 'mni', label: 'Manipuri', native: 'মৈতৈলোন্', script: 'मईतई' },
];

const localeLoaders = import.meta.glob('../locales/*.json');

// Google Translate code overrides for Indian scheduled languages
const GOOGLE_LANG_CODE_MAP = {
  kok: 'gom',        // Goan Konkani in Google Translate is 'gom'
  mni: 'mni-Mtei',   // Manipuri (Meitei)
};

function clearGoogleTranslateCookies() {
  if (typeof window === 'undefined') return;

  const host = window.location.hostname;
  const domainParts = host.split('.');
  const domains = ['', host];
  if (domainParts.length > 1 && !host.endsWith('localhost')) {
    domains.push('.' + host, '.' + domainParts.slice(-2).join('.'));
  }

  domains.forEach((d) => {
    const domainStr = d ? `; domain=${d}` : '';
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/${domainStr}`;
    document.cookie = `googtrans=/en/en; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/${domainStr}`;
  });

  document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
  document.cookie = 'googtrans=/en/en; path=/;';
}

function restoreOriginalEnglish() {
  if (typeof window === 'undefined') return;

  clearGoogleTranslateCookies();

  try {
    const iframes = document.querySelectorAll(
      'iframe.goog-te-banner-frame, iframe.VIpgJd-ZVi9od-ORHb-Oxf5Fd, iframe[id*=":1.container"], iframe[id*=":2.container"]'
    );
    iframes.forEach((iframe) => {
      try {
        const doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
        if (doc) {
          const btn =
            doc.getElementById(':1.restore') ||
            doc.getElementById(':1.close') ||
            doc.querySelector('button[id*="restore"], button[id*="close"], a[id*="close"], .goog-close-link');
          if (btn) btn.click();
        }
      } catch {
        // Cross-origin fallback
      }
    });
  } catch {
    // Ignore
  }

  try {
    const select = document.querySelector('.goog-te-combo');
    if (select) {
      select.value = '';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  } catch {
    // Ignore
  }

  try {
    document.querySelectorAll('font').forEach((font) => {
      const parent = font.parentNode;
      if (parent) {
        while (font.firstChild) {
          parent.insertBefore(font.firstChild, font);
        }
        parent.removeChild(font);
      }
    });
  } catch {
    // Ignore
  }

  if (document.body) {
    document.body.style.top = '0px';
  }
}

function syncGoogleTranslateEngine(langCode, forceReapply = false) {
  if (typeof window === 'undefined') return;

  if (!langCode || langCode === 'en') {
    restoreOriginalEnglish();
    return;
  }

  const targetCode = GOOGLE_LANG_CODE_MAP[langCode] || langCode;
  const cookieVal = `/en/${targetCode}`;
  document.cookie = `googtrans=${cookieVal}; path=/;`;

  const host = window.location.hostname;
  const hostParts = host.split('.');
  if (hostParts.length > 1 && !host.endsWith('localhost')) {
    document.cookie = `googtrans=${cookieVal}; path=/; domain=.${hostParts.slice(-2).join('.')};`;
  }

  const attemptTrigger = () => {
    const select = document.querySelector('.goog-te-combo');
    if (!select) return false;

    const hasOption = Array.from(select.options || []).some((opt) => opt.value === targetCode);
    if (!hasOption && select.options.length === 0) return false;

    if (forceReapply && select.value === targetCode) {
      select.value = '';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      window.setTimeout(() => {
        select.value = targetCode;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }, 50);
    } else if (select.value !== targetCode) {
      select.value = targetCode;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }

    if (document.body) {
      document.body.style.top = '0px';
    }
    return true;
  };

  if (!attemptTrigger()) {
    let retries = 0;
    const interval = window.setInterval(() => {
      retries += 1;
      if (attemptTrigger() || retries > 24) {
        window.clearInterval(interval);
      }
    }, 250);
  }
}

export function LanguageProvider({ children }) {
  const [currentLang, setCurrentLang] = useState(() => {
    return localStorage.getItem('jansahayata_lang') || 'en';
  });
  const [loadedLocales, setLoadedLocales] = useState(() => ({ en: enTranslations }));
  const currentLangRef = useRef(currentLang);
  currentLangRef.current = currentLang;

  const loadLocale = useCallback(async (langCode) => {
    if (!langCode || langCode === 'en') return;
    const loader = localeLoaders[`../locales/${langCode}.json`];
    if (!loader) return;
    try {
      const mod = await loader();
      const dict = mod.default || mod;
      setLoadedLocales((prev) => (prev[langCode] ? prev : { ...prev, [langCode]: dict }));
    } catch (err) {
      console.warn(`[LanguageContext] Failed to lazy-load locale "${langCode}":`, err);
    }
  }, []);

  // Synchronize Google Translate & lazy-load locale whenever language changes
  useEffect(() => {
    if (currentLang && currentLang !== 'en') {
      loadLocale(currentLang);
      const timerId = window.setTimeout(() => {
        syncGoogleTranslateEngine(currentLang, true);
      }, 100);
      return () => window.clearTimeout(timerId);
    }
    clearGoogleTranslateCookies();
    return undefined;
  }, [currentLang, loadLocale]);

  const reapplyTranslation = useCallback(() => {
    const activeLang = currentLangRef.current;
    if (activeLang && activeLang !== 'en') {
      syncGoogleTranslateEngine(activeLang, true);
    }
  }, []);

  const setLanguage = useCallback(
    (langCode) => {
      const prevLang = currentLangRef.current;
      setCurrentLang(langCode);
      localStorage.setItem('jansahayata_lang', langCode);

      if (langCode === 'en') {
        if (prevLang && prevLang !== 'en') {
          restoreOriginalEnglish();
        }
      } else {
        loadLocale(langCode);
        window.setTimeout(() => {
          syncGoogleTranslateEngine(langCode, true);
        }, 60);
      }
    },
    [loadLocale]
  );

  const t = useCallback(
    (key, langOverride) => {
      const targetLang = langOverride || currentLang;
      const localized = loadedLocales[targetLang]?.[key];
      if (localized) return localized;

      return loadedLocales.en?.[key] || key;
    },
    [currentLang, loadedLocales]
  );

  return (
    <LanguageContext.Provider
      value={{ currentLang, setLanguage, reapplyTranslation, t, languages: SUPPORTED_LANGUAGES }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
