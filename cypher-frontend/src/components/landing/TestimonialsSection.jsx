import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Star, ArrowRight, Shield, FileText, Lock } from 'lucide-react'

const testimonials = [
  {
    name: 'Sarah K.',
    role: 'Senior Security Researcher',
    initials: 'SK',
    avatarColor: '#6366f1',
    stars: 5,
    text: 'Cypher has completely changed how I approach bug bounties. The legal framework and isolated environments mean I can hunt confidently without fear of overstepping.',
  },
  {
    name: 'Marcus T.',
    role: 'CTO, FinTech Startup',
    initials: 'MT',
    avatarColor: '#10b981',
    stars: 5,
    text: "We launched our first program in under an hour. The KYC-verified researchers and speed of triage is unlike anything we've experienced — and we feel genuinely protected.",
  },
  {
    name: 'Elena R.',
    role: 'Security Engineer',
    initials: 'ER',
    avatarColor: '#7C3AED',
    stars: 5,
    text: 'The ethical framework is what sets Cypher apart. Instant payouts, top-tier community, and a platform that takes legal compliance as seriously as we do.',
  },
]

export default function TestimonialsSection() {
  return (
    <section id="testimonials-section" className="relative py-24 px-4">
      <div className="max-w-7xl mx-auto">

        {/* Testimonials header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <span
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border tracking-widest uppercase mb-4"
            style={{
              color: '#f59e0b',
              borderColor: 'rgba(245,158,11,0.3)',
              background: 'rgba(245,158,11,0.07)',
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            Community
          </span>
          <h2
            className="text-3xl sm:text-4xl font-bold text-white mb-4"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            What Our Community Says
          </h2>
        </motion.div>

        {/* Testimonial cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-24">
          {testimonials.map(({ name, role, initials, avatarColor, stars, text }, i) => (
            <motion.div
              key={name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.12 }}
              className="rounded-2xl p-5 sm:p-6"
              style={{
                background: 'rgba(15,16,17,0.70)',
                border: '1px solid rgba(255,255,255,0.07)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
              }}
            >
              <div className="flex gap-1 mb-4">
                {[...Array(stars)].map((_, idx) => (
                  <Star key={idx} size={13} className="text-yellow-400 fill-yellow-400" />
                ))}
              </div>
              <p className="text-slate-300 text-sm leading-relaxed mb-5">"{text}"</p>
              <div className="flex items-center gap-3 pt-4 border-t border-white/5">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: avatarColor }}
                >
                  {initials}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{name}</p>
                  <p className="text-xs text-slate-500">{role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Massive CTA block */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative rounded-2xl sm:rounded-3xl overflow-hidden text-center py-16 sm:py-24 px-6"
          style={{
            background: 'linear-gradient(135deg, rgba(11,15,25,0.92), rgba(11,15,25,0.96))',
            border: '1px solid rgba(255,255,255,0.06)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
          }}
        >
          {/* Radial glow behind text */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(0,240,255,0.07) 0%, rgba(79,70,229,0.06) 50%, transparent 80%)',
            }}
          />

          {/* Shield icon */}
          <div className="relative flex justify-center mb-6">
            <div
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center"
              style={{
                background: 'rgba(0,240,255,0.08)',
                border: '1px solid rgba(0,240,255,0.2)',
                boxShadow: '0 0 40px rgba(0,240,255,0.12)',
              }}
            >
              <Shield size={26} className="text-cyan-400" />
            </div>
          </div>

          <h2
            className="relative text-3xl sm:text-5xl lg:text-6xl font-bold mb-6"
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              background: 'linear-gradient(135deg, #ffffff 0%, #00F0FF 50%, #4F46E5 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Ready to Hack the Right Way?
          </h2>

          <p className="relative text-slate-400 mb-10 max-w-lg mx-auto text-sm sm:text-base leading-relaxed">
            Join thousands of ethical hackers and hundreds of organizations building a safer internet —
            legally, transparently, and together.
          </p>

          <div className="relative flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 mb-12">
            <Link
              to="/register"
              className="flex items-center justify-center gap-2 px-7 sm:px-10 py-3.5 rounded-2xl font-semibold text-sm text-white transition-all hover:scale-105 hover:brightness-110"
              style={{
                background: 'linear-gradient(135deg, #00c8e0 0%, #4F46E5 100%)',
                boxShadow: '0 0 40px rgba(0,240,255,0.2), 0 0 80px rgba(79,70,229,0.12)',
              }}
            >
              Create Free Account <ArrowRight size={16} />
            </Link>
            <Link
              to="/faq"
              className="flex items-center justify-center gap-2 px-7 sm:px-10 py-3.5 rounded-2xl font-semibold text-sm text-slate-300 border border-white/10 hover:bg-white/5 hover:border-white/20 transition-all backdrop-blur-sm"
            >
              Read the FAQ
            </Link>
          </div>

          {/* Legal links */}
          <div className="relative flex flex-wrap justify-center gap-5 text-xs text-slate-600">
            <Link to="/terms" className="flex items-center gap-1.5 hover:text-slate-400 transition-colors">
              <FileText size={11} /> Terms of Service
            </Link>
            <span className="text-slate-800">·</span>
            <Link to="/privacy" className="flex items-center gap-1.5 hover:text-slate-400 transition-colors">
              <Lock size={11} /> Privacy Policy
            </Link>
            <span className="text-slate-800">·</span>
            <Link to="/terms" className="flex items-center gap-1.5 hover:text-slate-400 transition-colors">
              <Shield size={11} /> Responsible Disclosure
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
