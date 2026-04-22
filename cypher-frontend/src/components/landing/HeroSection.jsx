import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, ChevronRight, Scale, Star, Shield } from 'lucide-react'

const avatarColors = ['#6366f1', '#8b5cf6', '#ec4899', '#10b981']
const avatarInitials = ['RK', 'AM', 'JL', 'SV']

export default function HeroSection() {
  return (
    <section
      id="hero-section"
      className="relative flex flex-col items-center justify-center text-center min-h-screen px-4"
      style={{ paddingTop: '80px' }}
    >
      {/* Content: vertically centered in upper 60% to leave room for the globe arc */}
      <div className="relative z-10 flex flex-col items-center max-w-4xl mx-auto" style={{ marginBottom: '12vh' }}>

        {/* Legal badge */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold border border-emerald-700/40 bg-emerald-900/20 text-emerald-300 mb-7 backdrop-blur-sm"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <Scale size={11} />
          <span>100% Authorized · Ethical · Legal</span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.08] mb-6"
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
        >
          The Legal Way to{' '}
          <span
            style={{
              background: 'linear-gradient(135deg, #00F0FF 0%, #4F46E5 60%, #7C3AED 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Hack Professionally
          </span>
        </motion.h1>

        {/* Sub-headline */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.35 }}
          className="text-base sm:text-lg text-slate-400 leading-relaxed mb-10 max-w-2xl"
        >
          Cypher connects KYC-verified ethical hackers with organizations under explicit legal
          authorization — responsible disclosure, instant payouts, and zero legal risk for
          good-faith security researchers.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="flex flex-wrap justify-center gap-3 mb-10"
        >
          <Link
            to="/register"
            className="flex items-center gap-2 px-7 py-3.5 rounded-2xl font-semibold text-sm text-white transition-all hover:scale-105 hover:brightness-110"
            style={{
              background: 'linear-gradient(135deg, #00c8e0 0%, #4F46E5 100%)',
              boxShadow: '0 0 40px rgba(0,240,255,0.25), 0 0 80px rgba(79,70,229,0.15)',
            }}
          >
            Start Hacking Legally <ArrowRight size={16} />
          </Link>
          <Link
            to="/explore"
            className="flex items-center gap-2 px-7 py-3.5 rounded-2xl font-semibold text-sm text-slate-300 border border-white/10 hover:bg-white/5 hover:border-white/20 transition-all backdrop-blur-sm"
          >
            Browse Programs <ChevronRight size={16} />
          </Link>
        </motion.div>

        {/* Social proof */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.65 }}
          className="flex flex-wrap items-center justify-center gap-5"
        >
          <div className="flex -space-x-2">
            {avatarInitials.map((initials, i) => (
              <div
                key={initials}
                className="w-9 h-9 rounded-full border-2 border-slate-950 flex items-center justify-center text-xs font-bold text-white"
                style={{ backgroundColor: avatarColors[i] }}
              >
                {initials}
              </div>
            ))}
          </div>
          <div className="text-left">
            <div className="flex items-center gap-1 mb-0.5">
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={12} className="text-yellow-400 fill-yellow-400" />
              ))}
            </div>
            <p className="text-slate-500 text-xs">Trusted by 2,400+ researchers globally</p>
          </div>

          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium backdrop-blur-sm"
            style={{
              borderColor: 'rgba(99,102,241,0.3)',
              background: 'rgba(99,102,241,0.08)',
              color: '#a5b4fc',
            }}
          >
            <Shield size={11} />
            Legally Protected
          </div>
        </motion.div>
      </div>

      {/* Scroll hint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.8 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-10"
      >
        <p className="text-slate-600 text-xs tracking-widest uppercase">Scroll to explore</p>
        <div className="w-px h-8 bg-gradient-to-b from-slate-600 to-transparent" />
      </motion.div>
    </section>
  )
}
