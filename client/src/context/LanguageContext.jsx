import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import enTranslations from '../locales/en.json';
import { citizenApi } from '../services/api';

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

// Persistent original text maps so React reconciliation stays intact and English restores cleanly
const originalTextMap = new WeakMap();
const originalPlaceholderMap = new WeakMap();
const trackedTextNodes = new Set();
const trackedPlaceholderEls = new Set();

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'SVG']);
const SHORT_ACRONYMS = new Set(['AI', 'OTP', 'GPS', 'SMS', 'PDF', 'API', 'ID', 'PM', 'AM', 'GOV', 'CPGRAMS', 'RLY', 'MUN', 'WTR', 'RDS', 'ELE', 'HLT', 'EDU', 'TRN', 'DELETE', 'OK']);

function shouldTranslateText(raw) {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (trimmed.length < 2 || trimmed.length > 550) return false;
  // Already contains non-ASCII script (already localized via locales/*.json or native language label)
  if (/[^\u0000-\u007F]/.test(trimmed)) return false;
  // Must contain at least two consecutive English letters
  if (!/[A-Za-z]{2,}/.test(trimmed)) return false;
  // Skip emails, URLs, tracking IDs, pure acronym tokens
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  if (/^JNS-\d{4}-\d+$/i.test(trimmed)) return false;
  if (SHORT_ACRONYMS.has(trimmed.toUpperCase())) return false;
  return true;
}

function getCacheStorageKey(langCode) {
  return `jansahayata_tr_${langCode}`;
}

function readLangCache(langCode) {
  try {
    const raw = localStorage.getItem(getCacheStorageKey(langCode));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLangCache(langCode, cacheObj) {
  try {
    const entries = Object.entries(cacheObj);
    // Keep cache bounded to ~1500 entries per language
    const trimmed = entries.length > 1500 ? Object.fromEntries(entries.slice(-1500)) : cacheObj;
    localStorage.setItem(getCacheStorageKey(langCode), JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

function restoreAllNodesToEnglish() {
  trackedTextNodes.forEach((node) => {
    if (!node.isConnected) {
      trackedTextNodes.delete(node);
      return;
    }
    const orig = originalTextMap.get(node);
    if (typeof orig === 'string' && node.nodeValue !== orig) {
      node.nodeValue = orig;
    }
  });

  trackedPlaceholderEls.forEach((el) => {
    if (!el.isConnected) {
      trackedPlaceholderEls.delete(el);
      return;
    }
    const orig = originalPlaceholderMap.get(el);
    if (typeof orig === 'string' && el.getAttribute('placeholder') !== orig) {
      el.setAttribute('placeholder', orig);
    }
  });
}

function collectTranslatableTargets(rootEl) {
  const textTargets = [];
  const placeholderTargets = [];
  if (!rootEl) return { textTargets, placeholderTargets };

  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
      if (parent.closest('.notranslate, [data-notranslate="true"], [translate="no"]')) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  let current = walker.nextNode();
  while (current) {
    if (!originalTextMap.has(current)) {
      originalTextMap.set(current, current.nodeValue);
    } else {
      // If React replaced the nodeValue with fresh English text, refresh the original source
      const knownOrig = originalTextMap.get(current);
      if (current.nodeValue !== knownOrig && shouldTranslateText(current.nodeValue) && !/[^\u0000-\u007F]/.test(current.nodeValue)) {
        originalTextMap.set(current, current.nodeValue);
      }
    }
    const sourceText = originalTextMap.get(current);
    if (shouldTranslateText(sourceText)) {
      trackedTextNodes.add(current);
      textTargets.push({ node: current, sourceText, trimmed: sourceText.trim() });
    }
    current = walker.nextNode();
  }

  rootEl.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((el) => {
    if (el.closest('.notranslate, [data-notranslate="true"], [translate="no"]')) return;
    if (!originalPlaceholderMap.has(el)) {
      originalPlaceholderMap.set(el, el.getAttribute('placeholder') || '');
    }
    const sourcePlaceholder = originalPlaceholderMap.get(el);
    if (shouldTranslateText(sourcePlaceholder)) {
      trackedPlaceholderEls.add(el);
      placeholderTargets.push({ el, sourcePlaceholder, trimmed: sourcePlaceholder.trim() });
    }
  });

  return { textTargets, placeholderTargets };
}

function applyTranslationMapToTargets(textTargets, placeholderTargets, cache) {
  textTargets.forEach(({ node, sourceText, trimmed }) => {
    if (!node.isConnected) return;
    const translated = cache[trimmed];
    if (translated) {
      const leading = sourceText.match(/^\s*/)?.[0] || '';
      const trailing = sourceText.match(/\s*$/)?.[0] || '';
      const nextVal = `${leading}${translated}${trailing}`;
      if (node.nodeValue !== nextVal) {
        node.nodeValue = nextVal;
      }
    }
  });

  placeholderTargets.forEach(({ el, trimmed }) => {
    if (!el.isConnected) return;
    const translated = cache[trimmed];
    if (translated && el.getAttribute('placeholder') !== translated) {
      el.setAttribute('placeholder', translated);
    }
  });
}

export function LanguageProvider({ children }) {
  const [currentLang, setCurrentLang] = useState(() => {
    return localStorage.getItem('jansahayata_lang') || 'en';
  });
  const [loadedLocales, setLoadedLocales] = useState(() => ({ en: enTranslations }));
  const currentLangRef = useRef(currentLang);
  const loadedLocalesRef = useRef(loadedLocales);
  const isApplyingDomRef = useRef(false);
  const inFlightKeysRef = useRef(new Set());
  const scanTimerRef = useRef(null);

  currentLangRef.current = currentLang;
  loadedLocalesRef.current = loadedLocales;

  const loadLocale = useCallback(async (langCode) => {
    if (!langCode || langCode === 'en') return;
    const loader = localeLoaders[`../locales/${langCode}.json`];
    if (!loader) return;
    try {
      const mod = await loader();
      const dict = mod.default || mod;
      loadedLocalesRef.current = { ...loadedLocalesRef.current, [langCode]: dict };
      setLoadedLocales((prev) => (prev[langCode] ? prev : { ...prev, [langCode]: dict }));
      if (currentLangRef.current === langCode) {
        window.requestAnimationFrame(() => {
          translateDomForLanguage(langCode);
        });
      }
    } catch (err) {
      console.warn(`[LanguageContext] Failed to lazy-load locale "${langCode}":`, err);
    }
  }, []);

  const translateDomForLanguage = useCallback(async (langCode) => {
    if (typeof document === 'undefined') return;

    if (!langCode || langCode === 'en') {
      isApplyingDomRef.current = true;
      restoreAllNodesToEnglish();
      window.setTimeout(() => {
        isApplyingDomRef.current = false;
      }, 30);
      return;
    }

    const rootEl = document.getElementById('root');
    if (!rootEl) return;

    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === langCode);
    const staticPhrases = loadedLocalesRef.current?.[langCode]?._phrases || {};
    const cache = { ...staticPhrases, ...readLangCache(langCode) };
    const { textTargets, placeholderTargets } = collectTranslatableTargets(rootEl);

    // 1. Immediately apply cached translations (0ms)
    isApplyingDomRef.current = true;
    applyTranslationMapToTargets(textTargets, placeholderTargets, cache);
    window.setTimeout(() => {
      isApplyingDomRef.current = false;
    }, 30);

    // 2. Collect missing strings not yet in localStorage cache or in-flight
    const missingSet = new Set();
    textTargets.forEach(({ trimmed }) => {
      const flightKey = `${langCode}::${trimmed}`;
      if (!cache[trimmed] && !inFlightKeysRef.current.has(flightKey)) {
        missingSet.add(trimmed);
      }
    });
    placeholderTargets.forEach(({ trimmed }) => {
      const flightKey = `${langCode}::${trimmed}`;
      if (!cache[trimmed] && !inFlightKeysRef.current.has(flightKey)) {
        missingSet.add(trimmed);
      }
    });

    const missingList = Array.from(missingSet);
    if (missingList.length === 0) return;

    missingList.forEach((s) => inFlightKeysRef.current.add(`${langCode}::${s}`));

    try {
      const batches = [];
      for (let i = 0; i < missingList.length; i += 25) {
        batches.push(missingList.slice(i, i + 25));
      }

      await Promise.all(
        batches.map(async (batch) => {
          if (currentLangRef.current !== langCode) return;
          const res = await citizenApi.translateBatch({
            targetLang: langCode,
            targetLangName: langObj?.label || langCode,
            texts: batch
          });
          const returned = res.data?.translations || {};
          if (Object.keys(returned).length > 0 && currentLangRef.current === langCode) {
            const updatedCache = { ...readLangCache(langCode), ...returned };
            writeLangCache(langCode, updatedCache);

            const latestTargets = collectTranslatableTargets(document.getElementById('root'));
            isApplyingDomRef.current = true;
            applyTranslationMapToTargets(latestTargets.textTargets, latestTargets.placeholderTargets, updatedCache);
            window.setTimeout(() => {
              isApplyingDomRef.current = false;
            }, 16);
          }
        })
      );
    } catch (err) {
      console.warn('[LanguageContext] Batch UI translation fallback:', err.message);
    } finally {
      missingList.forEach((s) => inFlightKeysRef.current.delete(`${langCode}::${s}`));
    }
  }, []);

  const reapplyTranslation = useCallback(() => {
    const activeLang = currentLangRef.current;
    if (activeLang && activeLang !== 'en') {
      translateDomForLanguage(activeLang);
    }
  }, [translateDomForLanguage]);

  // Synchronize translations on mount and language change
  useEffect(() => {
    if (currentLang && currentLang !== 'en') {
      loadLocale(currentLang);
      const rafId = window.requestAnimationFrame(() => {
        translateDomForLanguage(currentLang);
      });
      return () => window.cancelAnimationFrame(rafId);
    } else {
      translateDomForLanguage('en');
    }
  }, [currentLang, loadLocale, translateDomForLanguage]);

  // Observe dynamic React DOM updates (modals, tabs, fetched cards) while a non-English language is active
  useEffect(() => {
    if (!currentLang || currentLang === 'en' || typeof MutationObserver === 'undefined') {
      return undefined;
    }
    const rootEl = document.getElementById('root');
    if (!rootEl) return undefined;

    const observer = new MutationObserver(() => {
      if (isApplyingDomRef.current) return;
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = window.setTimeout(() => {
        if (currentLangRef.current === currentLang) {
          translateDomForLanguage(currentLang);
        }
      }, 35);
    });

    observer.observe(rootEl, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    };
  }, [currentLang, translateDomForLanguage]);

  const setLanguage = useCallback((langCode) => {
    setCurrentLang(langCode);
    localStorage.setItem('jansahayata_lang', langCode);

    if (langCode === 'en') {
      translateDomForLanguage('en');
    } else {
      loadLocale(langCode);
      window.requestAnimationFrame(() => {
        translateDomForLanguage(langCode);
      });
    }
  }, [loadLocale, translateDomForLanguage]);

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
