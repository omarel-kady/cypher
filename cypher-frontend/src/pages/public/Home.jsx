import { useLayoutEffect, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Shield, ChevronRight, Menu, X, Linkedin } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import useSEO from '../../utils/useSEO'
import GradientText from '../../components/animation/GradientText'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from '../../components/LanguageSwitcher'

import CyberGlobeCanvas  from '../../components/three/CyberGlobeCanvas'
import { globalCameraTarget } from '../../components/three/cameraTarget'

import HeroSection        from '../../components/landing/HeroSection'
import StatsSection       from '../../components/landing/StatsSection'
import HowItWorksSection  from '../../components/landing/HowItWorksSection'
import FeaturesSection    from '../../components/landing/FeaturesSection'
import TestimonialsSection from '../../components/landing/TestimonialsSection'

// ── Camera waypoints ────────────────────────────────────────────────────────
// Globe sits at world y = -4; camera always looks at [0, -4, 0].
const WAYPOINTS = [
  { x: 0,    y: 1.2,  z: 9   },  // Hero   — top arc peeks from below hero text
  { x: 0,    y: -1,   z: 5.2 },  // Stats  — zoom into the network
  { x: 2.8,  y: -2,   z: 5.5 },  // Steps  — orbit to the dark side
  { x: -0.5, y: -2.5, z: 4   },  // Split  — close tunnel feel
  { x: 0,    y: 1.2,  z: 9   },  // CTA    — zoom back out, full globe
]

function lerp(a, b, t) { return a + (b - a) * t }

// ── Transparent navbar (only used on the landing page) ─────────────────────

function LandingNav() {
  const [scrolled,    setScrolled]    = useState(false)
  const [mobileOpen,  setMobileOpen]  = useState(false)
  const { token, user } = useAuthStore()
  const { t } = useTranslation()

  const navLinks = [
    { to: '/',        label: t('nav.home') },
    { to: '/explore', label: t('nav.programs') },
    { to: '/about',   label: t('nav.about') },
    { to: '/faq',     label: t('nav.faq') },
  ]

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const dashboardPath =
    user?.user_type === 'RESEARCHER' ? '/researcher/dashboard'
    : user?.user_type === 'ORG_MEMBER' ? '/org/dashboard'
    : user?.user_type === 'ADMIN'      ? '/admin/dashboard'
    : '/login'

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        backgroundColor: scrolled ? 'rgba(10,11,13,0.92)' : 'transparent',
        backdropFilter:       scrolled ? 'blur(20px)' : 'none',
        WebkitBackdropFilter: scrolled ? 'blur(20px)' : 'none',
        borderBottom: scrolled ? '1px solid rgba(255,255,255,0.07)' : '1px solid transparent',
        boxShadow:    scrolled ? '0 4px 30px rgba(0,0,0,0.4)' : 'none',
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

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-1">
          {navLinks.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-400 hover:text-white hover:bg-white/5 transition-all"
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Desktop CTAs */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <LanguageSwitcher />
          {token ? (
            <Link
              to={dashboardPath}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105"
              style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 0 20px rgba(99,102,241,0.25)' }}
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
                style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 0 20px rgba(99,102,241,0.25)' }}
              >
                {t('nav.getStarted')} <ChevronRight size={14} />
              </Link>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
          onClick={() => setMobileOpen(o => !o)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile drawer */}
      <div
        className="md:hidden overflow-hidden transition-all duration-300"
        style={{ maxHeight: mobileOpen ? '400px' : '0', opacity: mobileOpen ? 1 : 0 }}
      >
        <div
          className="px-4 py-4 space-y-1 border-t border-white/5"
          style={{ backgroundColor: 'rgba(10,11,13,0.97)', backdropFilter: 'blur(20px)' }}
        >
          {navLinks.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className="block px-4 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:text-white hover:bg-white/5 transition-all"
              onClick={() => setMobileOpen(false)}
            >
              {label}
            </Link>
          ))}
          <div className="pt-3 flex flex-col gap-2 border-t border-white/5">
            {/* Language switcher */}
            <div className="flex items-center justify-between px-1 pb-1">
              <span className="text-xs text-gray-500 font-medium">{t('header.language')}</span>
              <LanguageSwitcher compact />
            </div>
            {token ? (
              <Link
                to={dashboardPath}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
                style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)' }}
                onClick={() => setMobileOpen(false)}
              >
                {t('nav.dashboard')} <ChevronRight size={14} />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="block px-4 py-2.5 rounded-xl text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-all text-center"
                  onClick={() => setMobileOpen(false)}
                >
                  {t('nav.signIn')}
                </Link>
                <Link
                  to="/register"
                  className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)' }}
                  onClick={() => setMobileOpen(false)}
                >
                  {t('nav.getStartedFree')} <ChevronRight size={14} />
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}

// ── Simple landing footer ───────────────────────────────────────────────────
function LandingFooter() {
  const { t } = useTranslation()
  return (
    <footer className="border-t border-white/5 relative z-10" style={{ backgroundColor: 'rgba(9,9,11,0.97)' }}>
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
            <div className="flex gap-4 mt-4 items-center">
              <a
                href="https://www.linkedin.com/company/cypherplatform"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-500 hover:text-indigo-400 transition-colors p-1"
                title="Follow Cypher on LinkedIn"
                aria-label="Cypher LinkedIn Page"
              >
                <Linkedin size={18} />
              </a>
              <div
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium"
                style={{ borderColor: 'rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.05)', color: '#34d399' }}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {t('footer.badge')}
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-4">{t('footer.platform')}</h4>
            <ul className="space-y-2.5">
              {[['/', t('nav.home')], ['/explore', t('nav.programs')], ['/about', t('nav.about')], ['/faq', t('nav.faq')]].map(([to, label]) => (
                <li key={to}><Link to={to} className="text-gray-500 hover:text-gray-200 text-sm transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-4">{t('footer.legal')}</h4>
            <ul className="space-y-2.5">
              <li><Link to="/privacy" className="text-gray-500 hover:text-gray-200 text-sm transition-colors">{t('footer.privacy')}</Link></li>
              <li><Link to="/terms"   className="text-gray-500 hover:text-gray-200 text-sm transition-colors">{t('footer.terms')}</Link></li>
              <li><Link to="/terms"   className="text-gray-500 hover:text-gray-200 text-sm transition-colors">{t('footer.disclosure')}</Link></li>
              <li><Link to="/faq"     className="text-gray-500 hover:text-gray-200 text-sm transition-colors">{t('footer.securityPolicy')}</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/5">
          <p className="text-gray-600 text-xs">{t('footer.copyright', { year: new Date().getFullYear() })}</p>
          <p className="text-gray-600 text-xs">{t('footer.authorized')}</p>
        </div>
      </div>
    </footer>
  )
}

// ── Page ────────────────────────────────────────────────────────────────────
export default function Home() {
  useSEO({
    title: 'Cypher | AI Powered Bug Bounty Platform & Crowdsourced Security',
    description: 'Cypher is the ultimate AI powered bug bounty platform and crowdsourced cybersecurity intelligence platform. Connect with elite ethical hackers for real-time threat detection, automated security risk assessment, and legal vulnerability disclosure.',
    keywords: 'Cypher Bug Bounty Platform, AI Powered Bug Bounty Platform, AI Cybersecurity Platform, bug bounty program, vulnerability disclosure platform, ethical hacker platform, crowdsourced security testing, security research platform, responsible disclosure platform, AI security scanner, AI threat detection, AI vulnerability detection, machine learning cybersecurity, real time threat intelligence platform, security vulnerability scanner, vulnerability management platform, security risk prioritization'
  });

  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger)

    // Snap camera back to hero position on every mount
    Object.assign(globalCameraTarget, WAYPOINTS[0])

    const st = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: ({ progress }) => {
        // Map 0–1 scroll progress across 4 waypoint segments
        const t4   = Math.min(progress * 4, 3.9999)
        const i    = Math.floor(t4)
        const frac = t4 - i
        const from = WAYPOINTS[i]
        const to   = WAYPOINTS[i + 1]
        // Smooth-step easing
        const ease = frac * frac * (3 - 2 * frac)
        globalCameraTarget.x = lerp(from.x, to.x, ease)
        globalCameraTarget.y = lerp(from.y, to.y, ease)
        globalCameraTarget.z = lerp(from.z, to.z, ease)
      },
    })

    return () => { st.kill() }
  }, [])

  return (
    // bg-[#0B0F19] shows while WebGL canvas is loading / on unsupported devices
    <div className="w-full bg-[#0B0F19]" style={{ minHeight: '100vh' }}>

      {/* ① FIXED 3D CANVAS — z-index 0, pointer-events none.
          Rendered here, at the true root, so it is NEVER inside
          a CSS-transformed ancestor (which would break position:fixed). */}
      <div className="fixed inset-0" style={{ zIndex: 0, pointerEvents: 'none' }}>
        <CyberGlobeCanvas />
      </div>

      {/* ② NAVBAR — fixed, above the canvas */}
      <LandingNav />

      {/* ③ SCROLLABLE CONTENT — z-index 10, scrolls over the fixed canvas */}
      <div className="relative w-full pb-24" style={{ zIndex: 10 }}>
        <HeroSection />

        {/* Dark overlay starts after the hero so the globe is still visible
            peeking through the bottom, then fades to opaque for readability */}
        <div
          style={{
            background: 'linear-gradient(to bottom, transparent 0%, rgba(8,9,10,0.55) 6%, rgba(8,9,10,0.88) 100%)',
          }}
        >
          <StatsSection />
          <HowItWorksSection />
          <FeaturesSection />
          <TestimonialsSection />
        </div>
      </div>

      {/* ④ FOOTER */}
      <LandingFooter />
    </div>
  )
}
