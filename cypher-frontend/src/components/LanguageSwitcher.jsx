import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguageStore } from '../store/languageStore';

import GB from 'country-flag-icons/react/3x2/GB';
import SA from 'country-flag-icons/react/3x2/SA';
import FR from 'country-flag-icons/react/3x2/FR';
import DE from 'country-flag-icons/react/3x2/DE';

const FLAG_MAP = {
  en: GB,
  ar: SA,
  fr: FR,
  de: DE,
};

const LANGUAGES = [
  { code: 'en', Flag: GB, nativeName: 'English' },
  { code: 'ar', Flag: SA, nativeName: 'العربية' },
  { code: 'fr', Flag: FR, nativeName: 'Français' },
  { code: 'de', Flag: DE, nativeName: 'Deutsch' },
];

export default function LanguageSwitcher({ compact = false }) {
  const { i18n } = useTranslation();
  const { language, setLanguage } = useLanguageStore();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close on outside click — use capture:false so it doesn't fire before inner clicks
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const current = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];
  const CurrentFlag = current.Flag;

  const handleToggle = (e) => {
    e.stopPropagation(); // prevent parent menus from closing
    setOpen((prev) => !prev);
  };

  const handleSelect = (e, code) => {
    e.stopPropagation();
    setLanguage(code);
    i18n.changeLanguage(code);
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref} style={{ zIndex: 300 }}>
      {/* Trigger button */}
      <button
        id="language-switcher-btn"
        onClick={handleToggle}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-sm font-medium transition-all text-gray-400 hover:text-white"
        style={{
          background: open ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)',
          border: '1px solid',
          borderColor: open ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.07)',
        }}
        aria-label="Select language"
        aria-expanded={open}
      >
        <Globe size={13} className="shrink-0" />
        {!compact && (
          <span className="hidden sm:inline font-bold tracking-wide text-xs uppercase">
            {current.code.toUpperCase()}
          </span>
        )}
        <span className="inline-flex items-center justify-center w-[18px] h-[13px] overflow-hidden rounded-sm">
          <CurrentFlag className="w-full h-full" />
        </span>
        <ChevronDown
          size={11}
          className="shrink-0 transition-transform duration-200"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
        />
      </button>

      {/* Dropdown — rendered in a portal-like fashion via fixed position */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="language-dropdown"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="absolute top-[calc(100%+6px)] right-0 w-44 rounded-xl"
            style={{
              zIndex: 99999,
              background: 'rgba(13,14,16,0.99)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 16px 48px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04)',
            }}
          >
            {/* Accent line */}
            <div
              className="absolute top-0 left-4 right-4 h-px rounded-full"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.5), transparent)' }}
            />

            <div className="p-1 pt-2">
              {LANGUAGES.map((lang) => {
                const isActive = lang.code === language;
                const LangFlag = lang.Flag;
                return (
                  <button
                    key={lang.code}
                    id={`lang-option-${lang.code}`}
                    onClick={(e) => handleSelect(e, lang.code)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all"
                    style={{
                      background: isActive ? 'rgba(99,102,241,0.15)' : 'transparent',
                      color: isActive ? '#a5b4fc' : '#9ca3af',
                      fontWeight: isActive ? 600 : 400,
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                        e.currentTarget.style.color = '#fff';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = '#9ca3af';
                      }
                    }}
                  >
                    <span className="inline-flex items-center justify-center w-[22px] h-[16px] overflow-hidden rounded-sm shrink-0">
                      <LangFlag className="w-full h-full" />
                    </span>
                    <span className="flex-1 text-left">{lang.nativeName}</span>
                    {isActive && (
                      <Check size={13} className="shrink-0" style={{ color: '#818cf8' }} />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
