import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { FileText, Fingerprint, ShieldCheck, DollarSign } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const steps = [
  {
    step: '01',
    icon: FileText,
    title: 'Organizations Launch Programs',
    desc: 'Define scope, severity levels, and reward ranges for your bug bounty engagement in minutes. Go live immediately.',
    color: '#4F46E5',
  },
  {
    step: '02',
    icon: Fingerprint,
    title: 'Researchers Apply & Get Vetted',
    desc: 'KYC-verified researchers apply, sign NDAs, and access isolated sandboxed testing environments — legally.',
    color: '#00F0FF',
  },
  {
    step: '03',
    icon: ShieldCheck,
    title: 'Reports Are Triaged by Experts',
    desc: 'Security analysts validate findings, classify severity (CVSS), and communicate with both sides — within 24–48 h.',
    color: '#7C3AED',
  },
]

export default function HowItWorksSection() {
  return (
    <section 
      id="how-it-works-section" 
      className="relative py-24 px-4 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            {/* Header */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-16"
            >
              <span
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border tracking-widest uppercase mb-4"
                style={{
                  color: '#4F46E5',
                  borderColor: 'rgba(79,70,229,0.3)',
                  background: 'rgba(79,70,229,0.08)',
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                The Process
              </span>
              <h2
                className="text-3xl sm:text-5xl font-bold text-white mb-4"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                How Cypher Works
              </h2>
              <p className="text-slate-400 max-w-xl text-sm sm:text-base">
                From launch to payout, every step is fast, transparent, and legally sound.
              </p>
            </motion.div>

            {/* Steps timeline */}
            <div className="flex flex-col gap-12">
            {steps.map(({ step, icon: Icon, title, desc, color }, i) => (
              <motion.div
                key={step}
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                className="relative flex gap-6 items-start"
              >


                {/* Number on the left */}
                <div 
                  className="text-4xl sm:text-5xl font-semibold italic select-none opacity-20 mt-[-4px]"
                  style={{ color, fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  {step.replace(/^0/, '')}
                </div>

                {/* Content */}
                <div className="pt-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div 
                      className="p-1.5 rounded-lg"
                      style={{ background: `${color}15`, border: `1px solid ${color}30` }}
                    >
                      <Icon size={18} style={{ color }} />
                    </div>
                    <h3
                      className="text-lg sm:text-xl font-bold text-white"
                      style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                    >
                      {title}
                    </h3>
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed max-w-lg">{desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Right side: Floating Image */}
        <motion.div 
          initial={{ opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="hidden lg:block relative"
        >
          <div className="relative group">
            {/* Decorative glow */}
            <div 
              className="absolute inset-0 rounded-full blur-[100px] opacity-20 transition-opacity group-hover:opacity-30"
              style={{ background: 'radial-gradient(circle, #4F46E5, #00F0FF)' }}
            />
            <img 
              src="/how-it-works-bg.png" 
              alt="Cypher Process Visualization" 
              className="relative z-10 w-full h-auto max-w-[500px] mx-auto rounded-[32px] transform group-hover:scale-[1.02] group-hover:-rotate-2 transition-all duration-700 pointer-events-none"
            />
          </div>
        </motion.div>
      </div>
    </div>
  </section>
)
}


