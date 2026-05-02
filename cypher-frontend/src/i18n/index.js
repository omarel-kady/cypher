import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import ar from './locales/ar.json';
import fr from './locales/fr.json';
import de from './locales/de.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ar: { translation: ar },
      fr: { translation: fr },
      de: { translation: de },
    },
    lng: 'en',            // default language
    fallbackLng: 'en',
    supportedLngs: ['en', 'ar', 'fr', 'de'],
    interpolation: {
      escapeValue: false, // React already escapes
    },
    detection: {
      // Look for stored language in localStorage first
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'cypher-language',
    },
  });

export default i18n;
