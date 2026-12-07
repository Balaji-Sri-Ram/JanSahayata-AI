import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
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
  sat: 'sat',        // Santali
  doi: 'doi',        // Dogri
  brx: 'brx',        // Bodo
  mai: 'mai',        // Maithili
  sa: 'sa',          // Sanskrit
  ur: 'ur',          // Urdu
  or: 'or',          // Odia
};

/**
 * Clear all Google Translate cookies across root and domain variants
 */
function clearGoogleTranslateCookies() {
  if (typeof window === 'undefined') return;

  const host = window.location.hostname;
  const domainParts = host.split('.');
  const domains = ['', host, '.' + host];
  if (domainParts.length > 1) {
    domains.push('.' + domainParts.slice(-2).join('.'));
  }

  domains.forEach(d => {
    const domainStr = d ? `; domain=${d}` : '';
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/${domainStr}`;
    document.cookie = `googtrans=/en/en; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/${domainStr}`;
    document.cookie = `googtrans=/auto/en; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/${domainStr}`;
  });

  document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
  document.cookie = 'googtrans=/en/en; path=/;';
}

/**
 * Restores original English text cleanly when switching back from another language
 * without refreshing the page
 */
function restoreOriginalEnglish() {
  if (typeof window === 'undefined') return;

  // 1. Clear all translation cookies so browser knows English is active
  clearGoogleTranslateCookies();

  // 2. Trigger Google Translate's built-in "restore" or "close" button in iframe if available
  try {
    const iframes = document.querySelectorAll(
      'iframe.goog-te-banner-frame, iframe.VIpgJd-ZVi9od-ORHb-Oxf5Fd, iframe[id*=":1.container"], iframe[id*=":2.container"]'
    );
    iframes.forEach(iframe => {
      try {
        const doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
        if (doc) {
          const btn = doc.getElementById(':1.restore') || 
                      doc.getElementById(':1.close') || 
                      doc.querySelector('button[id*="restore"], button[id*="close"], a[id*="close"], .goog-close-link');
          if (btn) {
            btn.click();
          }
        }
      } catch (err) {
        // Cross-origin restriction fallback
      }
    });
  } catch (e) {
    // Ignore error
  }

  // 3. Reset the Google Translate combo
  try {
    const select = document.querySelector('.goog-te-combo');
    if (select) {
      select.value = '';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  } catch (e) {
    // Ignore error
  }

  // 4. Clean up any remaining <font> wrapper tags inserted by Google Translate
  try {
    document.querySelectorAll('font').forEach(font => {
      const parent = font.parentNode;
      if (parent) {
        while (font.firstChild) {
          parent.insertBefore(font.firstChild, font);
        }
        parent.removeChild(font);
      }
    });
  } catch (e) {
    // Ignore error
  }

  // 5. Ensure body top remains locked at 0px
  if (document.body) {
    document.body.style.top = '0px';
  }
}

/**
 * Apply dynamic in-page Google Translate to cover all 22+ languages seamlessly
 */
function syncGoogleTranslateEngine(langCode, force = false) {
  if (typeof window === 'undefined') return;

  if (langCode === 'en') {
    restoreOriginalEnglish();
    return;
  }

  const targetCode = GOOGLE_LANG_CODE_MAP[langCode] || langCode;

  // 1. Update googtrans cookies (skip invalid .localhost domain)
  const cookieVal = `/en/${targetCode}`;
  document.cookie = `googtrans=${cookieVal}; path=/;`;
  const host = window.location.hostname;
  const hostParts = host.split('.');
  if (hostParts.length > 1 && !host.endsWith('localhost')) {
    document.cookie = `googtrans=${cookieVal}; path=/; domain=.${hostParts.slice(-2).join('.')};`;
  }

  // 2. Trigger the Google Translate select dropdown if loaded
  const attemptTrigger = () => {
    const select = document.querySelector('.goog-te-combo');
    if (select) {
      if (force && select.value === targetCode) {
        select.value = '';
        select.dispatchEvent(new Event('change', { bubbles: true }));
        window.requestAnimationFrame(() => {
          select.value = targetCode;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        });
      } else if (select.value !== targetCode || force) {
        select.value = targetCode;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      // Ensure banner remains suppressed and body top is locked at 0px
      if (document.body) {
        document.body.style.top = '0px';
      }
      return true;
    }
    return false;
  };

  if (!attemptTrigger()) {
    // Retry periodically while script finishes loading
    let retries = 0;
    const interval = setInterval(() => {
      retries++;
      if (attemptTrigger() || retries > 20) {
        clearInterval(interval);
      }
    }, 250);
  }
}

export function LanguageProvider({ children }) {
  const [currentLang, setCurrentLang] = useState(() => {
    return localStorage.getItem('jansahayata_lang') || 'en';
  });
  const [loadedLocales, setLoadedLocales] = useState(() => ({ en: enTranslations }));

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

  // Synchronize Google Translate & lazy-load locale whenever currentLang changes
  useEffect(() => {
    if (currentLang && currentLang !== 'en') {
      loadLocale(currentLang);
      const timerId = window.setTimeout(() => {
        syncGoogleTranslateEngine(currentLang, true);
      }, 150);
      return () => window.clearTimeout(timerId);
    } else {
      clearGoogleTranslateCookies();
    }
  }, [currentLang, loadLocale]);

  const reapplyTranslation = useCallback(() => {
    if (currentLang && currentLang !== 'en') {
      syncGoogleTranslateEngine(currentLang, true);
    }
  }, [currentLang]);

  const setLanguage = useCallback((langCode) => {
    const prevLang = currentLang;
    setCurrentLang(langCode);
    localStorage.setItem('jansahayata_lang', langCode);

    if (langCode === 'en') {
      if (prevLang && prevLang !== 'en') {
        restoreOriginalEnglish();
      }
    } else {
      loadLocale(langCode);
      syncGoogleTranslateEngine(langCode, true);
    }
  }, [currentLang, loadLocale]);

  const t = useCallback((key, langOverride) => {
    const targetLang = langOverride || currentLang;
    const localized = loadedLocales[targetLang]?.[key];
    if (localized) return localized;

    return loadedLocales.en?.[key] || key;
  }, [currentLang, loadedLocales]);

  return (
    <LanguageContext.Provider value={{ currentLang, setLanguage, reapplyTranslation, t, languages: SUPPORTED_LANGUAGES }}>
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
