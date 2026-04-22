import { useRef, useEffect } from 'react'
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
  {
    step: '04',
    icon: DollarSign,
    title: 'Rewards Are Paid Instantly',
    desc: 'Confirmed vulnerabilities trigger automatic payouts directly to researcher wallets — no delays, no middlemen.',
    color: '#10b981',
  },
]

export default function HowItWorksSection() {
  const lineRef = useRef()

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    const ctx = gsap.context(() => {
      gsap.fromTo(
        lineRef.current,
        { scaleY: 0, transformOrigin: 'top center' },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: '#how-it-works-section',
            start: 'top 70%',
            end: 'bottom 40%',
            scrub: true,
          },
        }
      )
    })
    return () => ctx.revert()
  }, [])

  return (
    <section id="how-it-works-section" className="relative py-24 px-4">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-20"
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
          <p className="text-slate-400 max-w-xl mx-auto text-sm sm:text-base">
            From launch to payout, every step is fast, transparent, and legally sound.
          </p>
        </motion.div>

        {/* Timeline */}
        <div className="relative flex gap-8 sm:gap-12">

          {/* Vertical line — animates on scroll */}
          <div className="relative hidden sm:flex flex-col items-center pt-2">
            <div
              ref={lineRef}
              className="w-px bg-gradient-to-b from-cyan-500/60 via-indigo-500/60 to-emerald-500/40"
              style={{ height: '100%', minHeight: '400px' }}
            />
          </div>

          {/* Steps */}
          <div className="flex flex-col gap-16 flex-1">
            {steps.map(({ step, icon: Icon, title, desc, color }, i) => (
              <motion.div
                key={step}
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                className="relative flex gap-6 items-start"
              >
                {/* Step number — massive ghost */}
                <div
                  className="absolute -left-4 sm:-left-16 top-0 text-[80px] sm:text-[100px] font-bold leading-none select-none pointer-events-none"
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    color: 'transparent',
                    WebkitTextStroke: `1px ${color}30`,
                  }}
                >
                  {step}
                </div>

                {/* Icon badge */}
                <div
                  className="relative shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center z-10"
                  style={{
                    background: `${color}12`,
                    border: `1px solid ${color}30`,
                    boxShadow: `0 0 24px ${color}15`,
                  }}
                >
                  <Icon size={20} style={{ color }} />
                </div>

                {/* Content */}
                <div className="pt-1">
                  <div
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-mono font-bold mb-3"
                    style={{ color, background: `${color}10` }}
                  >
                    STEP {step}
                  </div>
                  <h3
                    className="text-base sm:text-lg font-semibold text-white mb-2"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    {title}
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed max-w-lg">{desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
