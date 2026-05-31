import { Link } from 'react-router-dom';
import {
  Bug, Shield, DollarSign, Lock, Search, Zap, Award, Eye,
  FileText, Target, CheckCircle, ArrowRight,
  Users, TrendingUp, Globe, Fingerprint, BadgeCheck, Wallet
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import ElectricBorder from '../../components/ElectricBorder';
import ColorBends from '../../components/ColorBends';
import { ScrollReveal } from '../../components/animation';
import useSEO from '../../utils/useSEO';

function TerminalWindow({ lines }) {
  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: '#0c0d0e',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
      }}
    >
      <div
        className="flex items-center gap-2 px-4 py-3"
        style={{
          background: '#0f1011',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <div className="w-3 h-3 rounded-full" style={{ background: '#ff5f57' }} />
        <div className="w-3 h-3 rounded-full" style={{ background: '#febc2e' }} />
        <div className="w-3 h-3 rounded-full" style={{ background: '#28c840' }} />
        <span className="ml-3 text-xs font-mono" style={{ color: 'var(--text-4)' }}>
          cypher-cli ~ researcher
        </span>
      </div>
      <div className="p-5 font-mono text-sm space-y-1.5">
        {lines.map(({ text, type }, i) => (
          <div
            key={i}
            style={{
              color:
                type === 'prompt'    ? '#7170ff' :
                type === 'output'    ? 'rgba(255,255,255,0.45)' :
                type === 'success'   ? '#10b981' :
                type === 'error'     ? '#ef4444' :
                type === 'highlight' ? '#a8aff8' :
                'rgba(255,255,255,0.3)',
            }}
          >
            {type === 'prompt' && (
              <span style={{ color: '#10b981', marginRight: '8px' }}>$</span>
            )}
            {text}
          </div>
        ))}
        <div className="flex items-center gap-1 mt-1">
          <span style={{ color: '#10b981' }}>$</span>
          <div
            className="w-2 h-4 ml-1"
            style={{
              background: '#7170ff',
              animation: 'pulse-soft 1.2s ease-in-out infinite',
            }}
          />
        </div>
      </div>
    </div>
  );
}

const researcherFeatures = [
  {
    icon: Search,
    title: 'Program Discovery',
    desc: 'Browse public and invitation-only bug bounty programs across every industry. Filter by scope, reward, and severity.',
  },
  {
    icon: Lock,
    title: 'VPN Test Environments',
    desc: 'Access isolated VPN environments for safe, legal security testing without touching production systems.',
  },
  {
    icon: DollarSign,
    title: 'Instant Wallet Payouts',
    desc: 'Earn competitive bounties that land directly in your Cypher wallet — no delays, no manual invoicing.',
  },
  {
    icon: FileText,
    title: 'Report Management',
    desc: 'Submit structured vulnerability reports, track triage status in real time, and communicate with organizations.',
  },
  {
    icon: BadgeCheck,
    title: 'Identity Verification',
    desc: 'Complete a one-time KYC check to unlock private programs and build a trusted, verifiable researcher profile.',
  },
  {
    icon: Award,
    title: 'Reputation System',
    desc: 'Your resolution rate, severity scores, and track record build a public reputation that unlocks higher-paying programs.',
  },
  {
    icon: Wallet,
    title: 'Withdrawals & History',
    desc: 'Manage your earnings, view full payout history, and withdraw funds through multiple payment channels.',
  },
  {
    icon: Shield,
    title: 'Dispute Resolution',
    desc: 'Fair, transparent dispute process if you disagree with a triage decision. Your work and your earnings are protected.',
  },
];

const journey = [
  {
    title: 'Register & Verify',
    desc: 'Create your account and complete the KYC identity verification to unlock full platform access.',
    icon: Fingerprint,
  },
  {
    title: 'Discover Programs',
    desc: 'Browse programs, filter by scope and reward range, and apply to private programs that match your skills.',
    icon: Search,
  },
  {
    title: 'Hunt & Report',
    desc: 'Use the VPN test environment to safely probe for vulnerabilities. Submit detailed, reproducible reports.',
    icon: Bug,
  },
  {
    title: 'Triage & Review',
    desc: 'Expert staff review and validate your findings within 24–48 hours, communicating throughout the process.',
    icon: Eye,
  },
  {
    title: 'Get Paid',
    desc: 'Validated vulnerabilities trigger automatic wallet payouts. Every finding builds your reputation.',
    icon: DollarSign,
  },
];

const severityLevels = [
  { level: 'Critical', range: '250,000 – 1,000,000+ EGP', color: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.25)' },
  { level: 'High',     range: '50,000 – 250,000 EGP',     color: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.25)' },
  { level: 'Medium',   range: '10,000 – 50,000 EGP',      color: '#eab308', bg: 'rgba(234,179,8,0.08)',  border: 'rgba(234,179,8,0.25)'  },
  { level: 'Low',      range: '2,500 – 10,000 EGP',       color: '#22c55e', bg: 'rgba(34,197,94,0.08)',  border: 'rgba(34,197,94,0.25)'  },
];

export default function ResearcherInfo() {
  useSEO({
    title: 'For Ethical Hackers & Security Researchers | Cypher',
    description: "Join Cypher's ethical hacker platform. Access AI powered bug bounty programs, test in isolated VPN environments, and receive instant payouts.",
    keywords: 'ethical hacker platform, security research platform, crowdsourced security testing, AI powered bug bounty platform, Cypher, responsible disclosure platform'
  });

  return (
    <PublicLayout>
      {/* ── Hero ── */}
      <section className="relative min-h-[88vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <ColorBends
            colors={['#5e6ad2', '#7170ff', '#4f46e5', '#312e81', '#6d28d9', '#4338ca']}
            rotation={125}
            speed={0.3}
            scale={1.2}
            frequency={0.8}
            warpStrength={1.0}
            transparent
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 80% 60% at 50% 40%, transparent 18%, rgba(8,9,10,0.72) 65%, rgba(8,9,10,0.97) 100%)',
            }}
          />
          <div
            className="absolute bottom-0 left-0 right-0 h-48"
            style={{ background: 'linear-gradient(to bottom, transparent, var(--bg))' }}
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-24 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <ScrollReveal once={false} delay={0.1} distance={24}>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border border-indigo-700/50 bg-indigo-900/30 text-indigo-300 mb-6">
                <Bug size={12} />
                Security Researcher
              </div>
              </ScrollReveal>
              <ScrollReveal once={false} delay={0.2} distance={30}>
              <h1 className="text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-6 tracking-tight">
                The Elite{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                  Hacker
                </span>
              </h1>
              </ScrollReveal>
              <ScrollReveal once={false} delay={0.3} distance={24}>
              <p className="text-lg leading-relaxed mb-8 max-w-lg" style={{ color: 'var(--text-3)' }}>
                Security researchers on Cypher are vetted ethical hackers who discover vulnerabilities across
                hundreds of programs — and get paid fairly for keeping the internet safe.
              </p>
              </ScrollReveal>
              <ScrollReveal once={false} delay={0.4} distance={20}>
              <div className="flex flex-wrap gap-4">
                <Link to="/register" className="btn-primary px-6 py-3 text-base">
                  Join as Researcher <ArrowRight size={18} />
                </Link>
                <Link to="/explore" className="btn-secondary px-6 py-3 text-base">
                  ← Compare Roles
                </Link>
              </div>

              {/* Social proof */}
              <div className="mt-10 flex items-center gap-5 flex-wrap">
                <div className="flex items-center gap-2.5 text-sm" style={{ color: 'var(--text-4)' }}>
                  <div className="w-8 h-8 rounded-lg bg-indigo-900/50 border border-indigo-800/40 flex items-center justify-center">
                    <Users size={15} className="text-indigo-400" />
                  </div>
                  4 Unified Roles (Admin, Triage, Org, Hunter)
                </div>
                <div className="flex items-center gap-2.5 text-sm" style={{ color: 'var(--text-4)' }}>
                  <div className="w-8 h-8 rounded-lg bg-indigo-900/50 border border-indigo-800/40 flex items-center justify-center">
                    <DollarSign size={15} className="text-indigo-400" />
                  </div>
                  100% Functional Escrow Wallets
                </div>
              </div>
              </ScrollReveal>
            </div>

            <div className="hidden lg:block">
              <TerminalWindow
                lines={[
                  { text: 'cypher researcher --profile', type: 'prompt' },
                  { text: '→ Loading researcher dashboard...', type: 'output' },
                  { text: '', type: 'output' },
                  { text: '[ PROFILE STATS ]', type: 'highlight' },
                  { text: '  Reports Submitted:    47', type: 'output' },
                  { text: '  Confirmed Findings:   31', type: 'success' },
                  { text: '  Total Earned:         622,500 EGP', type: 'success' },
                  { text: '  Reputation Score:     94 / 100', type: 'success' },
                  { text: '', type: 'output' },
                  { text: '[ ACTIVE PROGRAMS: 3 ]', type: 'highlight' },
                  { text: '  → FinTech Corp     [CRITICAL scope]', type: 'output' },
                  { text: '  → SecureCloud Inc  [HIGH reward]', type: 'output' },
                  { text: '  → BankGuard Ltd    [PRIVATE invite]', type: 'output' },
                ]}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── What is a Researcher ── */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-3">Your Role</p>
              <h2 className="text-4xl font-bold text-white mb-6">What is a Security Researcher?</h2>
              <div className="space-y-4 leading-relaxed" style={{ color: 'var(--text-3)' }}>
                <p>
                  A <span className="text-white font-medium">Security Researcher</span> on Cypher is an ethical
                  hacker — someone with deep technical expertise in cybersecurity who proactively finds
                  vulnerabilities before malicious actors do.
                </p>
                <p>
                  Unlike casual bug hunters, Cypher researchers are{' '}
                  <span className="text-indigo-300">identity-verified professionals</span> who operate within strict
                  responsible disclosure frameworks. Every program comes with a defined scope, clear rules of
                  engagement, and fair reward structures.
                </p>
                <p>
                  You're not just finding bugs — you're building a career. Each confirmed finding improves your
                  reputation score, unlocks higher-paying private programs, and establishes you as a trusted member
                  of the global security community.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'System Access', value: '4 Roles', icon: Users, color: '#7170ff' },
                { label: 'VPN Labs',   value: 'WireGuard',   icon: Lock,   color: '#ef4444' },
                { label: 'KYC Verification',        value: 'Biometric', icon: Fingerprint,      color: '#10b981' },
                { label: 'LLM Severity Analysis',      value: 'AI Triage',  icon: Zap,        color: '#f59e0b' },
              ].map(({ label, value, icon: Icon, color }) => (
                <div
                  key={label}
                  className="rounded-2xl p-5 text-center"
                  style={{ background: color + '0d', border: `1px solid ${color}25` }}
                >
                  <Icon size={22} className="mx-auto mb-2" style={{ color }} />
                  <p className="text-2xl font-bold text-white">{value}</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-4)' }}>{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section
        className="py-24"
        style={{
          backgroundColor: '#0d0e10',
          borderTop: '1px solid rgba(255,255,255,0.05)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
        }}
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-3">Platform Features</p>
            <h2 className="text-4xl font-bold text-white mb-4">Everything You Need to Hunt</h2>
            <p className="max-w-xl mx-auto" style={{ color: 'var(--text-3)' }}>
              Cypher is built around the researcher experience. Every feature is designed to help you find more
              bugs, get paid faster, and grow your reputation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {researcherFeatures.map(({ icon: Icon, title, desc }, i) => (
              <ScrollReveal key={title} delay={i * 0.06} once={false}>
              <div
                key={title}
                className="rounded-2xl p-5 group transition-all duration-200"
                style={{
                  background: 'rgba(94,106,210,0.05)',
                  border: '1px solid rgba(94,106,210,0.14)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(113,112,255,0.40)';
                  e.currentTarget.style.background = 'rgba(94,106,210,0.09)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(94,106,210,0.14)';
                  e.currentTarget.style.background = 'rgba(94,106,210,0.05)';
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                  style={{
                    background: 'rgba(113,112,255,0.12)',
                    border: '1px solid rgba(113,112,255,0.22)',
                  }}
                >
                  <Icon size={19} className="text-indigo-400" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-2">{title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-4)' }}>{desc}</p>
              </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Journey ── */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-3">The Process</p>
            <h2 className="text-4xl font-bold text-white mb-4">Your Researcher Journey</h2>
            <p className="max-w-xl mx-auto" style={{ color: 'var(--text-3)' }}>
              From signup to your first payout — here's what the path looks like on Cypher.
            </p>
          </div>

          <div className="relative">
            <div
              className="absolute left-8 top-0 bottom-0 w-px lg:hidden"
              style={{ background: 'linear-gradient(to bottom, transparent, rgba(113,112,255,0.4), transparent)' }}
            />
            <div
              className="absolute top-8 left-0 right-0 h-px hidden lg:block"
              style={{ background: 'linear-gradient(to right, transparent, rgba(113,112,255,0.3), transparent)' }}
            />
            <div className="space-y-8 lg:space-y-0 lg:grid lg:grid-cols-5 lg:gap-6">
              {journey.map(({ title, desc, icon: Icon }, i) => (
                <div
                  key={title}
                  className="relative flex lg:flex-col items-start lg:items-center lg:text-center gap-6 lg:gap-0 pl-14 lg:pl-0"
                >
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 lg:mb-5 relative z-10"
                    style={{
                      background: 'rgba(113,112,255,0.10)',
                      border: '1px solid rgba(113,112,255,0.24)',
                    }}
                  >
                    <Icon size={26} className="text-indigo-400" />
                    <span
                      className="absolute -top-2 -right-2 w-5 h-5 rounded-full flex items-center justify-center font-bold text-white font-mono"
                      style={{ background: '#7170ff', fontSize: '10px' }}
                    >
                      {i + 1}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white mb-1.5">{title}</h3>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-4)' }}>{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Earnings & Requirements ── */}
      <section
        className="py-24"
        style={{
          backgroundColor: '#0d0e10',
          borderTop: '1px solid rgba(255,255,255,0.05)',
        }}
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
            {/* Earnings */}
            <div>
              <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-3">Earnings</p>
              <h2 className="text-4xl font-bold text-white mb-6">What Can You Earn?</h2>
              <p className="leading-relaxed mb-8" style={{ color: 'var(--text-3)' }}>
                Bounty ranges are set by each organization based on vulnerability severity. Critical
                vulnerabilities — RCE, auth bypass, mass data exposure — command the highest rewards.
                Every valid finding pays.
              </p>
              <div className="space-y-3">
                {severityLevels.map(({ level, range, color, bg, border }) => (
                  <div
                    key={level}
                    className="flex items-center justify-between rounded-xl px-4 py-3"
                    style={{ background: bg, border: `1px solid ${border}` }}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-2 h-2 rounded-full" style={{ background: color }} />
                      <span className="text-sm font-semibold" style={{ color }}>
                        {level}
                      </span>
                    </div>
                    <span className="text-sm font-mono text-white">{range}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs mt-4" style={{ color: 'var(--text-4)' }}>
                * Ranges are indicative. Actual rewards set by individual organizations.
              </p>
            </div>

            {/* Requirements */}
            <div className="space-y-4">
              <div
                className="rounded-2xl p-6"
                style={{
                  background: 'rgba(94,106,210,0.07)',
                  border: '1px solid rgba(94,106,210,0.18)',
                }}
              >
                <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                  <CheckCircle size={16} className="text-indigo-400" />
                  Requirements to Participate
                </h3>
                <ul className="space-y-3">
                  {[
                    'Create a free Cypher account',
                    'Complete KYC identity verification',
                    'Accept platform rules of engagement',
                    'Apply to programs matching your skills',
                    'Follow responsible disclosure guidelines',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-3 text-sm" style={{ color: 'var(--text-3)' }}>
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div
                className="rounded-2xl p-5"
                style={{
                  background: 'rgba(16,185,129,0.06)',
                  border: '1px solid rgba(16,185,129,0.18)',
                }}
              >
                <p className="text-sm text-emerald-400 font-semibold mb-1">Free to Join</p>
                <p className="text-xs" style={{ color: 'var(--text-4)' }}>
                  Cypher is completely free for security researchers. We take a small platform fee
                  only when you receive a payout.
                </p>
              </div>

              <div
                className="rounded-2xl p-5"
                style={{
                  background: 'rgba(113,112,255,0.06)',
                  border: '1px solid rgba(113,112,255,0.18)',
                }}
              >
                <p className="text-sm text-indigo-400 font-semibold mb-2">Accepted Expertise</p>
                <div className="flex flex-wrap gap-2">
                  {['Web App', 'Mobile', 'API', 'Network', 'Cloud', 'Smart Contract', 'IoT', 'Crypto'].map(
                    (tag) => (
                      <span
                        key={tag}
                        className="text-xs px-2.5 py-1 rounded-lg"
                        style={{
                          background: 'rgba(113,112,255,0.12)',
                          color: '#a8aff8',
                          border: '1px solid rgba(113,112,255,0.2)',
                        }}
                      >
                        {tag}
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <ElectricBorder color="#7170ff" speed={0.7} chaos={0.09} borderRadius={16}>
            <div
              className="relative rounded-2xl overflow-hidden p-12 text-center"
              style={{ backgroundColor: '#0c0f22', border: '1px solid rgba(113,112,255,0.22)' }}
            >
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div
                  className="w-96 h-40 rounded-full blur-3xl"
                  style={{ backgroundColor: '#6366f1', opacity: 0.14 }}
                />
              </div>
              <div className="relative">
                <Bug size={40} className="text-indigo-400 mx-auto mb-5" />
                <h2 className="text-3xl font-bold text-white mb-4">Ready to Start Hunting?</h2>
                <p className="mb-8 max-w-md mx-auto" style={{ color: 'var(--text-3)' }}>
                  Create your researcher account today, complete verification, and start earning rewards
                  for your security expertise.
                </p>
                <div className="flex justify-center gap-4 flex-wrap">
                  <Link to="/register" className="btn-primary px-8 py-3 text-base">
                    Create Researcher Account
                  </Link>
                  <Link to="/explore/organization" className="btn-secondary px-8 py-3 text-base">
                    View Organization Role →
                  </Link>
                </div>
              </div>
            </div>
          </ElectricBorder>
        </div>
      </section>
    </PublicLayout>
  );
}
