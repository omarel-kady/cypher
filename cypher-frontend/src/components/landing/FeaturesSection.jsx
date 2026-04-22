import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Terminal, ArrowRight, Cpu,
  ShieldCheck, Zap, Lock, DollarSign, Eye, Globe,
} from 'lucide-react'

const hackerFeatures = [
  { icon: ShieldCheck, text: 'KYC-verified identity, legally protected' },
  { icon: Lock,        text: 'NDA-backed program access' },
  { icon: DollarSign,  text: 'Instant wallet payouts on approval' },
  { icon: Eye,         text: 'Build reputation across programs' },
  { icon: Globe,       text: 'Access private & public programs' },
]

const orgFeatures = [
  { icon: ShieldCheck, text: 'Access KYC-verified, elite researchers' },
  { icon: Lock,        text: 'NDA protection on every engagement' },
  { icon: Zap,         text: 'Managed triage — we validate reports' },
  { icon: DollarSign,  text: 'Pay only for confirmed vulnerabilities' },
  { icon: Eye,         text: 'Real-time program analytics & audit logs' },
]

const slideLeft = {
  hidden:  { opacity: 0, x: -60 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.7, ease: 'easeOut' } },
}

const slideRight = {
  hidden:  { opacity: 0, x: 60 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.7, ease: 'easeOut' } },
}

export default function FeaturesSection() {
  return (
    <section id="features-section" className="relative min-h-screen py-24 px-4">

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="text-center mb-16 max-w-3xl mx-auto"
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
          Who It's For
        </span>
        <h2
          className="text-3xl sm:text-5xl font-bold text-white mb-4"
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
        >
          Two Sides, One Mission
        </h2>
        <p className="text-slate-400 text-sm sm:text-base">
          Whether you're a researcher building a career or an organization protecting your infrastructure
          — Cypher is built for both.
        </p>
      </motion.div>

      {/* Split panels */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">

        {/* Left: Hackers */}
        <motion.div
          variants={slideLeft}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="relative rounded-2xl sm:rounded-3xl p-6 sm:p-10 overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(79,70,229,0.10) 0%, rgba(109,40,217,0.06) 100%)',
            border: '1px solid rgba(79,70,229,0.2)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
          }}
        >
          {/* Background glow */}
          <div
            className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl pointer-events-none opacity-20"
            style={{ background: '#4F46E5', transform: 'translate(30%, -30%)' }}
          />

          <div className="relative">
            <div
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-6"
              style={{ background: 'rgba(79,70,229,0.15)', border: '1px solid rgba(79,70,229,0.35)' }}
            >
              <Terminal size={22} className="text-indigo-400" />
            </div>

            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold mb-3"
              style={{ background: 'rgba(79,70,229,0.12)', color: '#818cf8' }}
            >
              For Ethical Hackers
            </div>

            <h3
              className="text-xl sm:text-2xl font-bold text-white mb-3"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Turn Skills into Income
            </h3>
            <p className="text-slate-400 text-sm leading-relaxed mb-7">
              Get access to real targets, legal protection, and instant payouts — all on a platform
              that takes your reputation and safety seriously.
            </p>

            <ul className="space-y-3 mb-8">
              {hackerFeatures.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-sm text-slate-300">
                  <Icon size={14} className="text-indigo-400 shrink-0" />
                  {text}
                </li>
              ))}
            </ul>

            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white transition-all hover:scale-105"
              style={{
                background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
                boxShadow: '0 0 24px rgba(99,102,241,0.25)',
              }}
            >
              Apply as Researcher <ArrowRight size={14} />
            </Link>
          </div>
        </motion.div>

        {/* Right: Organizations */}
        <motion.div
          variants={slideRight}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="relative rounded-2xl sm:rounded-3xl p-6 sm:p-10 overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(0,240,255,0.07) 0%, rgba(16,185,129,0.05) 100%)',
            border: '1px solid rgba(0,240,255,0.15)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
          }}
        >
          {/* Background glow */}
          <div
            className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl pointer-events-none opacity-20"
            style={{ background: '#00F0FF', transform: 'translate(30%, -30%)' }}
          />

          <div className="relative">
            <div
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-6"
              style={{ background: 'rgba(0,240,255,0.10)', border: '1px solid rgba(0,240,255,0.25)' }}
            >
              <Cpu size={22} className="text-cyan-400" />
            </div>

            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold mb-3"
              style={{ background: 'rgba(0,240,255,0.08)', color: '#22d3ee' }}
            >
              For Organizations
            </div>

            <h3
              className="text-xl sm:text-2xl font-bold text-white mb-3"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Crowdsource Security Testing
            </h3>
            <p className="text-slate-400 text-sm leading-relaxed mb-7">
              Vetted researchers, legally-binding agreements, and a managed triage process that keeps
              your team focused on fixing — not filtering noise.
            </p>

            <ul className="space-y-3 mb-8">
              {orgFeatures.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-sm text-slate-300">
                  <Icon size={14} className="text-cyan-400 shrink-0" />
                  {text}
                </li>
              ))}
            </ul>

            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white transition-all hover:scale-105"
              style={{
                background: 'linear-gradient(135deg, #06b6d4, #0891b2)',
                boxShadow: '0 0 24px rgba(0,240,255,0.2)',
              }}
            >
              Launch a Program <ArrowRight size={14} />
            </Link>
          </div>
        </motion.div>
      </div>

      {/* Platform features grid */}
      <div className="max-w-7xl mx-auto mt-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'KYC-Verified', color: '#4F46E5' },
            { label: 'Expert Triage', color: '#f59e0b' },
            { label: 'Isolated VPN', color: '#10b981' },
            { label: 'Instant Payouts', color: '#00F0FF' },
            { label: 'Audit Logs', color: '#7C3AED' },
            { label: 'Global Community', color: '#ec4899' },
          ].map(({ label, color }) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4 }}
              className="rounded-xl px-3 py-2.5 text-center text-xs font-semibold"
              style={{
                background: `${color}08`,
                border: `1px solid ${color}20`,
                color: `${color}cc`,
                backdropFilter: 'blur(8px)',
              }}
            >
              {label}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
