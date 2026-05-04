import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { PageTransition } from '../components/animation';
import { Shield, Menu, X, ChevronRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import GradientText from '../components/animation/GradientText';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../components/LanguageSwitcher';

export default function PublicLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled]     = useState(false);
  const { token, user } = useAuthStore();
  const location = useLocation();
  const { t } = useTranslation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const navLinks = [
    { to: '/',        label: t('nav.home') },
    { to: '/demo',    label: t('nav.demo') },
    { to: '/explore', label: t('nav.programs') },
    { to: '/about',   label: t('nav.about') },
    { to: '/faq',     label: t('nav.faq') },
  ];

  const dashboardPath =
    user?.user_type === 'RESEARCHER' ? '/researcher/dashboard'
    : user?.user_type === 'ORG_MEMBER' ? '/org/dashboard'
    : user?.user_type === 'ADMIN' ? '/admin/dashboard'
    : '/login';

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>

      {/* ── Navbar ── */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{
          backgroundColor: scrolled ? 'rgba(10,11,13,0.92)' : 'rgba(10,11,13,0.6)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: scrolled ? '1px solid rgba(255,255,255,0.07)' : '1px solid transparent',
          boxShadow: scrolled ? '0 4px 30px rgba(0,0,0,0.4)' : 'none',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div
              className="w-8 h-8 flex items-center justify-center transition-all group-hover:scale-110"
            >
              <img src="/cypher-logo.png" alt="Cypher Logo" className="w-full h-full object-contain" />
            </div>
          <GradientText
            colors={["#ffffff", "#c7c9ff", "#ffffff"]}
            animationSpeed={6}
            className="text-base font-extrabold tracking-tight"
          >
            CYPHER
          </GradientText>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(({ to, label }) => {
              const active = to === '/'
                ? location.pathname === '/'
                : location.pathname === to || location.pathname.startsWith(to + '/');
              return (
                <Link
                  key={to}
                  to={to}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? ''
                      : to === '/demo'
                        ? 'text-indigo-400 border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 shadow-[0_0_15px_rgba(99,102,241,0.1)]'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                  style={active ? {
                    color: '#a5b4fc',
                    background: 'rgba(99,102,241,0.1)',
                    fontWeight: 600,
                  } : {}}
                >
                  {label}
                </Link>
              );
            })}
          </div>

          {/* CTA + Language Switcher */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <LanguageSwitcher />
            {token ? (
              <Link
                to={dashboardPath}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg,#6366f1,#4f46e5)',
                  boxShadow: '0 0 20px rgba(99,102,241,0.25)',
                }}
              >
                {t('nav.dashboard')} <ChevronRight size={14} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="px-4 py-2 rounded-xl text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-all">
                  {t('nav.signIn')}
                </Link>
                <Link
                  to="/register"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105"
                  style={{
                    background: 'linear-gradient(135deg,#6366f1,#4f46e5)',
                    boxShadow: '0 0 20px rgba(99,102,241,0.25)',
                  }}
                >
                  {t('nav.getStarted')} <ChevronRight size={14} />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Toggle */}
          <button
            className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Menu */}
        <div
          className="md:hidden overflow-hidden transition-all duration-300"
          style={{
            maxHeight: mobileOpen ? '500px' : '0',
            opacity: mobileOpen ? 1 : 0,
          }}
        >
          <div className="px-4 py-4 space-y-1 border-t border-white/5">
            {navLinks.map(({ to, label }) => {
              const active = to === '/'
                ? location.pathname === '/'
                : location.pathname === to || location.pathname.startsWith(to + '/');
              return (
                <Link
                  key={to}
                  to={to}
                  className={`block px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active ? '' : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                  style={active ? { color: '#a5b4fc', background: 'rgba(99,102,241,0.1)', fontWeight: 600 } : {}}
                >
                  {label}
                </Link>
              );
            })}
            <div className="pt-3 flex flex-col gap-2 border-t border-white/5">
              {/* Language switcher row */}
              <div className="flex items-center justify-between px-1 pb-1">
                <span className="text-xs text-gray-500 font-medium">{t('header.language')}</span>
                <LanguageSwitcher compact />
              </div>

              {token ? (
                <Link
                  to={dashboardPath}
                  className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)' }}
                >
                  {t('nav.dashboard')} <ChevronRight size={14} />
                </Link>
              ) : (
                <>
                  <Link to="/login" className="block px-4 py-2.5 rounded-xl text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-all text-center">
                    {t('nav.signIn')}
                  </Link>
                  <Link
                    to="/register"
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)' }}
                  >
                    {t('nav.getStartedFree')} <ChevronRight size={14} />
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Page Content — PageTransition gives every public page a fade-up on-load */}
      <PageTransition transitionKey={location.pathname} className="pt-16">
        {children}
      </PageTransition>

      {/* Footer */}
      <footer className="mt-20 border-t border-white/5" style={{ backgroundColor: '#09090b' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
            <div className="col-span-2">
              <Link to="/" className="flex items-center gap-2.5 mb-4 w-fit">
                <div className="w-7 h-7 flex items-center justify-center">
                  <img src="/cypher-logo.png" alt="Cypher Logo" className="w-full h-full object-contain" />
                </div>
                <GradientText
                colors={["#ffffff", "#c7c9ff", "#ffffff"]}
                animationSpeed={6}
                className="font-extrabold tracking-tight"
              >
                CYPHER
              </GradientText>
              </Link>
              <p className="text-gray-500 text-sm leading-relaxed max-w-xs">
                {t('footer.tagline')}
              </p>
              <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium" style={{ borderColor: 'rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.05)', color: '#34d399' }}>
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {t('footer.badge')}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-4">{t('footer.platform')}</h4>
              <ul className="space-y-2.5">
                {[['/', t('nav.home')], ['/demo', t('nav.demo')], ['/explore', t('nav.programs')], ['/about', t('nav.about')], ['/faq', t('nav.faq')]].map(([to, label]) => (
                  <li key={to}>
                    <Link to={to} className="text-gray-500 hover:text-gray-200 text-sm transition-colors">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-4">{t('footer.legal')}</h4>
              <ul className="space-y-2.5">
                <li><Link to="/privacy" className="text-gray-500 hover:text-gray-200 text-sm transition-colors">{t('footer.privacy')}</Link></li>
                <li><Link to="/terms" className="text-gray-500 hover:text-gray-200 text-sm transition-colors">{t('footer.terms')}</Link></li>
                <li><Link to="/terms" className="text-gray-500 hover:text-gray-200 text-sm transition-colors">{t('footer.disclosure')}</Link></li>
                <li><Link to="/faq" className="text-gray-500 hover:text-gray-200 text-sm transition-colors">{t('footer.securityPolicy')}</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/5">
            <p className="text-gray-600 text-xs">{t('footer.copyright', { year: new Date().getFullYear() })}</p>
            <p className="text-gray-600 text-xs">{t('footer.authorized')}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
