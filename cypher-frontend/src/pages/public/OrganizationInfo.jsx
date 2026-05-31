import { Link } from 'react-router-dom';
import {
  Building2, Shield, DollarSign, Users, Zap, Eye, FileText,
  Settings, TrendingUp, Award, CheckCircle, ArrowRight,
  Globe, Bell, CreditCard, Bug, BarChart3
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import ElectricBorder from '../../components/ElectricBorder';
import ColorBends from '../../components/ColorBends';
import { ScrollReveal } from '../../components/animation';
import useSEO from '../../utils/useSEO';

function DashboardMockup() {
  const stats = [
    { label: 'Open Reports',    value: '12',     delta: '+3 today',       color: '#7170ff' },
    { label: 'Resolved',        value: '48',     delta: '98% rate',       color: '#10b981' },
    { label: 'Pending Payout',  value: '12,500 EGP', delta: '+2 reports',    color: '#f59e0b' },
    { label: 'Active Hunters',  value: '134',    delta: 'this week',      color: '#06b6d4' },
  ];

  const reports = [
    { id: '#REP-0091', title: 'SQL Injection in Auth API',  severity: 'critical', status: 'triaged'  },
    { id: '#REP-0090', title: 'Stored XSS in Comments',    severity: 'high',     status: 'pending'  },
    { id: '#REP-0089', title: 'IDOR in User Profile',      severity: 'medium',   status: 'resolved' },
  ];

  const severityColors = {
    critical: '#ef4444',
    high:     '#f97316',
    medium:   '#eab308',
    low:      '#22c55e',
  };

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: '#0c0d0e',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
      }}
    >
      {/* Header bar */}
      <div
        className="px-4 py-3 flex items-center justify-between"
        style={{ background: '#0f1011', borderBottom: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-6 h-6 rounded flex items-center justify-center"
            style={{ background: '#10b981' }}
          >
            <Building2 size={13} className="text-white" />
          </div>
          <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.5)' }}>
            Organization Dashboard
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-mono text-emerald-400">3 PROGRAMS ACTIVE</span>
        </div>
      </div>

      {/* Stat grid */}
      <div className="grid grid-cols-2 gap-2.5 p-4">
        {stats.map(({ label, value, delta, color }) => (
          <div
            key={label}
            className="rounded-xl p-3"
            style={{ background: color + '0c', border: `1px solid ${color}20` }}
          >
            <p className="text-lg font-bold text-white mb-0.5">{value}</p>
            <p className="text-xs font-medium" style={{ color }}>{label}</p>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>{delta}</p>
          </div>
        ))}
      </div>

      {/* Recent submissions */}
      <div className="px-4 pb-4">
        <p className="text-xs font-medium mb-2.5" style={{ color: 'rgba(255,255,255,0.25)', letterSpacing: '0.1em' }}>
          RECENT SUBMISSIONS
        </p>
        <div className="space-y-2">
          {reports.map(({ id, title, severity }) => (
            <div
              key={id}
              className="flex items-center justify-between rounded-lg px-3 py-2.5"
              style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.05)',
              }}
            >
              <div>
                <p className="text-xs text-white font-medium">{title}</p>
                <p className="text-xs mt-0.5 font-mono" style={{ color: 'rgba(255,255,255,0.28)' }}>
                  {id}
                </p>
              </div>
              <span
                className="text-xs px-2 py-0.5 rounded-full font-semibold"
                style={{
                  background: severityColors[severity] + '18',
                  color: severityColors[severity],
                  border: `1px solid ${severityColors[severity]}30`,
                  fontSize: '10px',
                }}
              >
                {severity}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const orgFeatures = [
  {
    icon: FileText,
    title: 'Program Management',
    desc: 'Create programs with custom scope, severity levels, and reward ranges. Update anytime without downtime.',
  },
  {
    icon: Users,
    title: 'Researcher Access',
    desc: 'Tap into KYC-verified researchers instantly. Invite specific researchers to private programs.',
  },
  {
    icon: Zap,
    title: 'Expert Triage Service',
    desc: 'Cypher triage staff validate and classify every submission within 24–48 hours, removing noise from your queue.',
  },
  {
    icon: Eye,
    title: 'Real-Time Analytics',
    desc: 'Full dashboard visibility into program activity, vulnerability trends, researcher engagement, and resolution rates.',
  },
  {
    icon: DollarSign,
    title: 'Wallet & Payments',
    desc: 'Manage your program budget, approve bounties, and track all financial transactions from one place.',
  },
  {
    icon: Shield,
    title: 'Document Management',
    desc: 'Securely store and share program documents, NDAs, and security policies with your researcher community.',
  },
  {
    icon: Bell,
    title: 'Instant Notifications',
    desc: 'Get real-time alerts for new submissions, triage decisions, researcher questions, and status changes.',
  },
  {
    icon: Award,
    title: 'Dispute Resolution',
    desc: 'Structured mediation with Cypher oversight ensures fair, transparent resolution for all parties.',
  },
];

const programSteps = [
  {
    title: 'Register Your Organization',
    desc: 'Create an org account, verify your organization identity, and complete the onboarding process.',
    icon: Building2,
  },
  {
    title: 'Design Your Program',
    desc: 'Define scope, set severity levels and reward ranges, configure rules of engagement, and set your budget.',
    icon: Settings,
  },
  {
    title: 'Launch & Attract Researchers',
    desc: 'Publish publicly or invite specific researchers. Cypher handles all researcher vetting automatically.',
    icon: Globe,
  },
  {
    title: 'Receive Validated Reports',
    desc: 'Triage staff filter submissions before they reach you. Review only confirmed, actionable vulnerabilities.',
    icon: FileText,
  },
  {
    title: 'Pay & Resolve',
    desc: 'Approve payouts from your program wallet, track remediation, and close findings with full audit trails.',
    icon: DollarSign,
  },
];

export default function OrganizationInfo() {
  useSEO({
    title: 'Cybersecurity Platform for Businesses | Cypher',
    description: 'Launch a bug bounty program or vulnerability disclosure platform (VDP) on Cypher. Leverage AI security operations, automated security risk assessment, and vetted researchers.',
    keywords: 'cybersecurity platform for businesses, bug bounty management platform, vulnerability management platform, security risk prioritization, Cypher, AI security operations'
  });

  return (
    <PublicLayout>
      {/* ── Hero ── */}
      <section className="relative min-h-[88vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <ColorBends
            colors={['#059669', '#10b981', '#047857', '#065f46', '#0d9488', '#0f766e']}
            rotation={115}
            speed={0.28}
            scale={1.2}
            frequency={0.75}
            warpStrength={0.9}
            transparent
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 80% 60% at 50% 40%, transparent 18%, rgba(8,9,10,0.78) 65%, rgba(8,9,10,0.97) 100%)',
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
              <div
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border text-emerald-300 mb-6"
                style={{
                  borderColor: 'rgba(16,185,129,0.45)',
                  background: 'rgba(16,185,129,0.12)',
                }}
              >
                <Building2 size={12} />
                Organization
              </div>
              </ScrollReveal>
              <ScrollReveal once={false} delay={0.2} distance={30}>
              <h1 className="text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-6 tracking-tight">
                Secure Your{' '}
                <span
                  className="text-transparent bg-clip-text"
                  style={{
                    backgroundImage: 'linear-gradient(90deg, #10b981, #34d399)',
                  }}
                >
                  Infrastructure
                </span>
              </h1>
              </ScrollReveal>
              <ScrollReveal once={false} delay={0.3} distance={24}>
              <p className="text-lg leading-relaxed mb-8 max-w-lg" style={{ color: 'var(--text-3)' }}>
                Organizations on Cypher run professional bug bounty programs that tap into a global
                network of elite security researchers — finding vulnerabilities before attackers do.
              </p>
              </ScrollReveal>
              <ScrollReveal once={false} delay={0.4} distance={20}>
              <div className="flex flex-wrap gap-4">
                <Link
                  to="/register"
                  className="btn-primary px-6 py-3 text-base"
                  style={{ background: '#059669', borderColor: '#059669' }}
                >
                  Launch Your Program <ArrowRight size={18} />
                </Link>
                <Link to="/explore" className="btn-secondary px-6 py-3 text-base">
                  ← Compare Roles
                </Link>
              </div>
              </ScrollReveal>

              <ScrollReveal once={false} delay={0.5} distance={20}>
              <div className="mt-10 flex items-center gap-5 flex-wrap">
                <div className="flex items-center gap-2.5 text-sm" style={{ color: 'var(--text-4)' }}>
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{
                      background: 'rgba(16,185,129,0.12)',
                      border: '1px solid rgba(16,185,129,0.25)',
                    }}
                  >
                    <Building2 size={15} className="text-emerald-400" />
                  </div>
                  Secure Multi-Tenant Programs
                </div>
                <div className="flex items-center gap-2.5 text-sm" style={{ color: 'var(--text-4)' }}>
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{
                      background: 'rgba(16,185,129,0.12)',
                      border: '1px solid rgba(16,185,129,0.25)',
                    }}
                  >
                    <TrendingUp size={15} className="text-emerald-400" />
                  </div>
                  KYC-Vetted Hunter Verification
                </div>
              </div>
              </ScrollReveal>
            </div>

            <div className="hidden lg:block">
              <DashboardMockup />
            </div>
          </div>
        </div>
      </section>

      {/* ── What is an Organization ── */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Monitoring Status', value: 'Live Status',    icon: Bug,          color: '#ef4444' },
                { label: 'Architecture',        value: 'Multi-Tenant',  icon: Building2,    color: '#10b981' },
                { label: 'Response Speed',     value: 'Auto-Triage', icon: Zap,          color: '#f59e0b' },
                { label: 'Vetted Hunters',      value: '100% Verified', icon: CheckCircle,  color: '#7170ff' },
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

            <div>
              <p className="text-emerald-400 text-sm font-semibold uppercase tracking-widest mb-3">Your Role</p>
              <h2 className="text-4xl font-bold text-white mb-6">What is an Organization?</h2>
              <div className="space-y-4 leading-relaxed" style={{ color: 'var(--text-3)' }}>
                <p>
                  An <span className="text-white font-medium">Organization</span> on Cypher is any company,
                  startup, or enterprise that wants to proactively secure their digital assets through a
                  structured bug bounty program.
                </p>
                <p>
                  You define what gets tested — APIs, web apps, mobile apps, infrastructure — and set the reward
                  structure. Our network of{' '}
                  <span className="text-emerald-300">vetted security researchers</span> does the testing, and our
                  triage team filters out the noise so your engineers only see real, validated vulnerabilities.
                </p>
                <p>
                  Cypher eliminates the overhead of running an in-house bug bounty program. No need to manage
                  researcher relationships, validate reports, or build payment infrastructure. We handle all of it.
                </p>
              </div>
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
            <p className="text-emerald-400 text-sm font-semibold uppercase tracking-widest mb-3">Platform Features</p>
            <h2 className="text-4xl font-bold text-white mb-4">Built for Security Teams</h2>
            <p className="max-w-xl mx-auto" style={{ color: 'var(--text-3)' }}>
              Everything your security team needs to run a world-class bug bounty program — from launch to
              payout, with full visibility throughout.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {orgFeatures.map(({ icon: Icon, title, desc }, i) => (
              <ScrollReveal key={title} delay={i * 0.06} once={false}>
              <div
                key={title}
                className="rounded-2xl p-5 transition-all duration-200"
                style={{
                  background: 'rgba(16,185,129,0.04)',
                  border: '1px solid rgba(16,185,129,0.12)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(16,185,129,0.38)';
                  e.currentTarget.style.background = 'rgba(16,185,129,0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(16,185,129,0.12)';
                  e.currentTarget.style.background = 'rgba(16,185,129,0.04)';
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                  style={{
                    background: 'rgba(16,185,129,0.10)',
                    border: '1px solid rgba(16,185,129,0.20)',
                  }}
                >
                  <Icon size={19} className="text-emerald-400" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-2">{title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-4)' }}>{desc}</p>
              </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Program Setup Journey ── */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-emerald-400 text-sm font-semibold uppercase tracking-widest mb-3">Getting Started</p>
            <h2 className="text-4xl font-bold text-white mb-4">Launch Your First Program</h2>
            <p className="max-w-xl mx-auto" style={{ color: 'var(--text-3)' }}>
              From account creation to your first validated vulnerability report — the process is fast and simple.
            </p>
          </div>

          <div className="relative">
            <div
              className="absolute left-8 top-0 bottom-0 w-px lg:hidden"
              style={{ background: 'linear-gradient(to bottom, transparent, rgba(16,185,129,0.4), transparent)' }}
            />
            <div
              className="absolute top-8 left-0 right-0 h-px hidden lg:block"
              style={{ background: 'linear-gradient(to right, transparent, rgba(16,185,129,0.28), transparent)' }}
            />
            <div className="space-y-8 lg:space-y-0 lg:grid lg:grid-cols-5 lg:gap-6">
              {programSteps.map(({ title, desc, icon: Icon }, i) => (
                <div
                  key={title}
                  className="relative flex lg:flex-col items-start lg:items-center lg:text-center gap-6 lg:gap-0 pl-14 lg:pl-0"
                >
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 lg:mb-5 relative z-10"
                    style={{
                      background: 'rgba(16,185,129,0.10)',
                      border: '1px solid rgba(16,185,129,0.22)',
                    }}
                  >
                    <Icon size={26} className="text-emerald-400" />
                    <span
                      className="absolute -top-2 -right-2 w-5 h-5 rounded-full flex items-center justify-center font-bold text-white font-mono"
                      style={{ background: '#10b981', fontSize: '10px' }}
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

      {/* ── Why Cypher ── */}
      <section
        className="py-24"
        style={{
          backgroundColor: '#0d0e10',
          borderTop: '1px solid rgba(255,255,255,0.05)',
        }}
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
            <div>
              <p className="text-emerald-400 text-sm font-semibold uppercase tracking-widest mb-3">Why Cypher?</p>
              <h2 className="text-4xl font-bold text-white mb-6">What Makes Us Different</h2>
              <div className="space-y-5">
                {[
                  {
                    title: 'Pre-validated Reports Only',
                    desc: "You never see unvalidated noise. Our triage team filters everything before it reaches your engineers.",
                    icon: Shield,
                  },
                  {
                    title: 'Researcher Quality Guarantee',
                    desc: 'Every researcher on Cypher is KYC-verified. No anonymous submissions, no low-effort spam.',
                    icon: Award,
                  },
                  {
                    title: 'Immutable Audit Trail',
                    desc: 'Every interaction — submission, triage, payout — is logged with timestamps and cannot be altered.',
                    icon: Eye,
                  },
                  {
                    title: 'Integrated Payments',
                    desc: 'Fund your wallet and pay researchers in one click. No manual bank transfers, no invoicing headaches.',
                    icon: CreditCard,
                  },
                ].map(({ title, desc, icon: Icon }) => (
                  <div key={title} className="flex gap-4">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{
                        background: 'rgba(16,185,129,0.10)',
                        border: '1px solid rgba(16,185,129,0.20)',
                      }}
                    >
                      <Icon size={18} className="text-emerald-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white mb-1">{title}</h3>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--text-4)' }}>{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div
                className="rounded-2xl p-6"
                style={{
                  background: 'rgba(16,185,129,0.06)',
                  border: '1px solid rgba(16,185,129,0.15)',
                }}
              >
                <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                  <CheckCircle size={16} className="text-emerald-400" />
                  What You Get as an Organization
                </h3>
                <ul className="space-y-3">
                  {[
                    'Access to vetted security researchers',
                    'Expert triage — only validated reports reach you',
                    'Real-time analytics and program dashboard',
                    'Integrated wallet and payment management',
                    'Full audit logs for compliance & reporting',
                    'Dedicated account support',
                    'Custom program scope and reward configuration',
                    'Team management and role-based access',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-3 text-sm" style={{ color: 'var(--text-3)' }}>
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div
                className="rounded-2xl p-5"
                style={{
                  background: 'rgba(94,106,210,0.06)',
                  border: '1px solid rgba(94,106,210,0.15)',
                }}
              >
                <p className="text-sm text-indigo-400 font-semibold mb-1">No Lock-in</p>
                <p className="text-xs" style={{ color: 'var(--text-4)' }}>
                  Start with a free program and upgrade when you're ready. Cancel anytime — your program
                  data is always yours to export.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <ElectricBorder color="#10b981" speed={0.7} chaos={0.09} borderRadius={16}>
            <div
              className="relative rounded-2xl overflow-hidden p-12 text-center"
              style={{ backgroundColor: '#041a10', border: '1px solid rgba(16,185,129,0.18)' }}
            >
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div
                  className="w-96 h-40 rounded-full blur-3xl"
                  style={{ backgroundColor: '#10b981', opacity: 0.12 }}
                />
              </div>
              <div className="relative">
                <Building2 size={40} className="text-emerald-400 mx-auto mb-5" />
                <h2 className="text-3xl font-bold text-white mb-4">Ready to Secure Your Platform?</h2>
                <p className="mb-8 max-w-md mx-auto" style={{ color: 'var(--text-3)' }}>
                  Join vetted organizations already using Cypher to find and fix vulnerabilities before
                  attackers do.
                </p>
                <div className="flex justify-center gap-4 flex-wrap">
                  <Link
                    to="/register"
                    className="btn-primary px-8 py-3 text-base"
                    style={{ background: '#059669', borderColor: '#059669' }}
                  >
                    Launch Your Program
                  </Link>
                  <Link to="/explore/researcher" className="btn-secondary px-8 py-3 text-base">
                    View Researcher Role →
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
