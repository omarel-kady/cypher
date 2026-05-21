import { motion } from 'framer-motion'
import {
  Users, DollarSign, FileText, CheckCircle,
  Scale, Lock, ShieldCheck, BadgeCheck, Fingerprint, AlertTriangle,
} from 'lucide-react'

const stats = [
  { value: '4 Roles', label: 'System Access Roles', icon: Users,        color: '#00F0FF' },
  { value: 'WireGuard', label: 'Isolated VPN Labs',    icon: ShieldCheck,  color: '#10b981' },
  { value: 'AI Triage', label: 'LLM Severity Analysis',icon: FileText,     color: '#4F46E5' },
  { value: 'Biometric KYC', label: 'Face Liveness check', icon: CheckCircle,  color: '#f59e0b' },
]

const principles = [
  { icon: Scale,        title: 'Legally Authorized Only',  desc: 'All testing is conducted under explicit written authorization. Unauthorized testing is strictly prohibited.' },
  { icon: Lock,         title: 'Scope-Bound Engagement',   desc: 'Researchers must stay within the defined program scope at all times. Out-of-scope testing is a terms violation.' },
  { icon: ShieldCheck,  title: 'Responsible Disclosure',   desc: 'Vulnerabilities must be reported through Cypher — never disclosed publicly or exploited beyond proof-of-concept.' },
  { icon: BadgeCheck,   title: 'NDA & Legal Protection',   desc: 'Researchers sign a mutual NDA before program access. Good-faith researchers are legally protected by our RDA.' },
  { icon: Fingerprint,  title: 'Identity Verification',    desc: 'Biometric KYC is required before any program access, establishing accountability for all testing activity.' },
  { icon: AlertTriangle,'title': 'Zero Tolerance Policy', desc: 'Malicious activity, data exfiltration, or rule violations result in immediate termination and potential legal action.' },
]

const cardVariants = {
  hidden:  { opacity: 0, y: 30 },
  visible: (i) => ({ opacity: 1, y: 0, transition: { duration: 0.5, delay: i * 0.1 } }),
}

export default function StatsSection() {
  return (
    <section id="stats-section" className="relative min-h-screen py-24 px-4">
      <div className="max-w-7xl mx-auto">

        {/* Section label */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <span
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border tracking-widest uppercase mb-4"
            style={{
              color: '#00F0FF',
              borderColor: 'rgba(0,240,255,0.2)',
              background: 'rgba(0,240,255,0.06)',
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            Platform Impact
          </span>
          <h2
            className="text-3xl sm:text-5xl font-bold text-white mb-4"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            The Numbers Behind the Shield
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto text-sm sm:text-base">
            Real results from a platform built on legal certainty, expert triage, and instant rewards.
          </p>
        </motion.div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-16">
          {stats.map(({ value, label, icon: Icon, color }, i) => (
            <motion.div
              key={label}
              custom={i}
              variants={cardVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="relative rounded-2xl p-5 sm:p-6 overflow-hidden"
              style={{
                background: 'rgba(0,0,0,0.45)',
                border: '1px solid rgba(255,255,255,0.08)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
              }}
            >
              {/* Corner glow */}
              <div
                className="absolute top-0 right-0 w-24 h-24 rounded-full blur-3xl pointer-events-none opacity-30"
                style={{ background: color, transform: 'translate(40%, -40%)' }}
              />
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                style={{ background: `${color}15`, border: `1px solid ${color}25` }}
              >
                <Icon size={18} style={{ color }} />
              </div>
              <p
                className="text-2xl sm:text-3xl font-bold mb-1"
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  background: `linear-gradient(135deg, #ffffff, ${color})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {value}
              </p>
              <p className="text-xs sm:text-sm text-slate-500">{label}</p>
            </motion.div>
          ))}
        </div>

        {/* Ethical framework banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative rounded-2xl sm:rounded-3xl p-6 sm:p-10 mb-10 overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(0,240,255,0.05), rgba(79,70,229,0.04))',
            border: '1px solid rgba(0,240,255,0.15)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
          }}
        >
          <div
            className="absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl pointer-events-none opacity-20"
            style={{ background: '#00F0FF', transform: 'translate(40%, -40%)' }}
          />
          <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div
              className="shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center"
              style={{ background: 'rgba(0,240,255,0.1)', border: '1px solid rgba(0,240,255,0.25)' }}
            >
              <Scale size={26} className="text-cyan-400" />
            </div>
            <div>
              <h3
                className="text-lg sm:text-xl font-bold text-white mb-2"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                Ethical Hacking, Legally Protected
              </h3>
              <p className="text-slate-400 text-sm leading-relaxed max-w-2xl">
                Every test on Cypher is performed under explicit written authorization. Researchers
                are protected under our Responsible Disclosure Agreement — making Cypher the safe and
                legitimate path to practicing offensive security professionally.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Principles grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {principles.map(({ icon: Icon, title, desc }, i) => (
            <motion.div
              key={title}
              custom={i}
              variants={cardVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="group rounded-2xl p-5 sm:p-6 transition-all duration-200"
              style={{
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.06)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
              }}
              whileHover={{
                borderColor: 'rgba(0,240,255,0.2)',
                background: 'rgba(0,240,255,0.03)',
              }}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                style={{
                  background: 'rgba(0,240,255,0.07)',
                  border: '1px solid rgba(0,240,255,0.15)',
                }}
              >
                <Icon size={17} className="text-cyan-400" />
              </div>
              <h4 className="text-sm font-semibold text-white mb-2">{title}</h4>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
