import { Link } from 'react-router-dom';
import {
  Shield, Bug, DollarSign, Lock, Users, ChevronRight,
  CheckCircle, Zap, Globe, Award, ArrowRight, Star,
  TrendingUp, Eye, FileText, Search
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import ColorBends from '../../components/ColorBends';
import ElectricBorder from '../../components/ElectricBorder';

/* ─── ColorBends hero background wrapper ─── */
function HeroBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* WebGL shader fills the hero */}
      <ColorBends
        colors={['#5e6ad2', '#7170ff', '#4f46e5', '#312e81', '#0ea5e9', '#6d28d9']}
        rotation={110}
        speed={0.38}
        scale={1.1}
        frequency={0.9}
        warpStrength={1.2}
        mouseInfluence={0.6}
        parallax={0.35}
        noise={0.08}
        iterations={2}
        intensity={1.2}
        bandWidth={3.5}
        transparent
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      />
      {/* Dark radial vignette — keeps text readable */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 40%, transparent 30%, rgba(8,9,10,0.55) 70%, rgba(8,9,10,0.92) 100%)',
        }}
      />
      {/* Bottom fade into page */}
      <div
        className="absolute bottom-0 left-0 right-0 h-32"
        style={{ background: 'linear-gradient(to bottom, transparent, var(--bg))' }}
      />
    </div>
  );
}

/* ─── Shield SVG illustration ─── */
function ShieldIllustration() {
  return (
    <div className="relative flex items-center justify-center">
      {/* Outer rotating ring */}
      <div className="absolute w-72 h-72 rounded-full border border-indigo-800/40 animate-spin" style={{ animationDuration: '20s' }}>
        {[0, 90, 180, 270].map(deg => (
          <div
            key={deg}
            className="absolute w-2 h-2 rounded-full bg-indigo-500"
            style={{ top: '50%', left: '50%', transform: `rotate(${deg}deg) translateX(134px) translateY(-4px)` }}
          />
        ))}
      </div>
      {/* Middle ring */}
      <div className="absolute w-52 h-52 rounded-full border border-indigo-700/30 animate-spin" style={{ animationDuration: '15s', animationDirection: 'reverse' }} />
      {/* Central shield */}
      <div className="relative w-40 h-40 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-indigo-600/20 blur-xl" />
        <ElectricBorder
          color="#7170ff"
          speed={0.9}
          chaos={0.09}
          borderRadius={18}
          style={{ display: 'inline-flex' }}
        >
          <div className="relative w-32 h-32 rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-900 flex items-center justify-center shadow-2xl border border-indigo-500/30">
            <Shield size={56} className="text-white drop-shadow-lg" />
          </div>
        </ElectricBorder>
      </div>
      {/* Floating badges */}
      <div className="absolute -top-2 right-8 bg-gray-900 border border-green-700/50 rounded-xl px-3 py-2 flex items-center gap-2 shadow-lg">
        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        <span className="text-green-400 text-xs font-mono font-semibold">SECURE</span>
      </div>
      <div className="absolute bottom-2 -left-4 bg-gray-900 border border-indigo-700/50 rounded-xl px-3 py-2 flex items-center gap-2 shadow-lg">
        <Bug size={12} className="text-indigo-400" />
        <span className="text-indigo-300 text-xs font-mono font-semibold">BUG BOUNTY</span>
      </div>
    </div>
  );
}

const stats = [
  { value: '2,400+', label: 'Registered Researchers', icon: Users },
  { value: '$4.2M+', label: 'Total Payouts', icon: DollarSign },
  { value: '380+', label: 'Active Programs', icon: FileText },
  { value: '98.7%', label: 'Resolution Rate', icon: CheckCircle },
];

const features = [
  {
    icon: Shield,
    title: 'Vetted Researchers',
    desc: 'Every security researcher is identity-verified and background-checked before accessing private programs.',
    color: 'indigo',
  },
  {
    icon: Zap,
    title: 'Fast Triage',
    desc: 'Our expert triage team reviews and validates reports within 24–48 hours, keeping programs moving fast.',
    color: 'yellow',
  },
  {
    icon: Lock,
    title: 'Private VPN Testing',
    desc: 'Isolated VPN environments ensure researchers can safely test without impacting production systems.',
    color: 'green',
  },
  {
    icon: DollarSign,
    title: 'Instant Payouts',
    desc: 'Automated wallet system delivers rewards the moment a report is validated and approved.',
    color: 'emerald',
  },
  {
    icon: Eye,
    title: 'Full Transparency',
    desc: 'Real-time program analytics and audit trails give organizations complete visibility into every report.',
    color: 'blue',
  },
  {
    icon: Globe,
    title: 'Global Community',
    desc: 'Access a worldwide network of ethical hackers with expertise across every industry and technology.',
    color: 'purple',
  },
];

const colorMap = {
  indigo: { bg: 'bg-indigo-900/30', border: 'border-indigo-800/40', icon: 'text-indigo-400' },
  yellow: { bg: 'bg-yellow-900/20', border: 'border-yellow-800/30', icon: 'text-yellow-400' },
  green: { bg: 'bg-green-900/20', border: 'border-green-800/30', icon: 'text-green-400' },
  emerald: { bg: 'bg-emerald-900/20', border: 'border-emerald-800/30', icon: 'text-emerald-400' },
  blue: { bg: 'bg-blue-900/20', border: 'border-blue-800/30', icon: 'text-blue-400' },
  purple: { bg: 'bg-purple-900/20', border: 'border-purple-800/30', icon: 'text-purple-400' },
};

const steps = [
  { step: '01', title: 'Organizations Launch Programs', desc: 'Define scope, severity levels, and reward ranges for your bug bounty program in minutes.' },
  { step: '02', title: 'Researchers Apply & Test', desc: 'Vetted researchers discover programs, apply for access, and begin ethical testing in isolated environments.' },
  { step: '03', title: 'Reports are Triaged', desc: 'Expert triage analysts validate findings, classify severity, and communicate with both parties.' },
  { step: '04', title: 'Rewards are Paid', desc: 'Confirmed vulnerabilities trigger automatic payouts directly to researcher wallets.' },
];

const testimonials = [
  {
    name: 'Sarah K.',
    role: 'Senior Security Researcher',
    stars: 5,
    text: 'Cypher has completely changed how I approach bug bounties. The private VPN environments and fast triage mean I spend more time hunting and less time waiting.',
  },
  {
    name: 'Marcus T.',
    role: 'CTO, FinTech Startup',
    stars: 5,
    text: "We launched our first bug bounty in under an hour. The quality of researchers and the speed of triage is unlike anything we've experienced before.",
  },
  {
    name: 'Elena R.',
    role: 'Security Engineer',
    stars: 5,
    text: 'The platform is clean, the payouts are instant, and the community is genuinely top-tier. Cypher is now my primary platform for responsible disclosure.',
  },
];

export default function Home() {
  return (
    <PublicLayout>
      {/* ── Hero ── */}
      <section className="relative min-h-[92vh] flex items-center">
        <HeroBackground />
        <div className="relative max-w-7xl mx-auto px-6 py-24 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Left: Copy */}
            <div className="animate-fadeIn">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border border-indigo-700/50 bg-indigo-900/30 text-indigo-300 mb-8">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                Trusted by 380+ organizations worldwide
              </div>
              <h1 className="text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-6 tracking-tight">
                Where Elite Hackers{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                  Protect
                </span>{' '}
                the Digital World
              </h1>
              <p className="text-lg text-gray-400 leading-relaxed mb-10 max-w-lg">
                Cypher is the next-generation bug bounty platform that connects elite security researchers with organizations that need them most — safely, transparently, and at scale.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link to="/register" className="btn-primary px-6 py-3 text-base">
                  Start Hunting <ArrowRight size={18} />
                </Link>
                <Link to="/explore" className="btn-secondary px-6 py-3 text-base">
                  Explore the Platform
                </Link>
              </div>
              <div className="mt-10 flex items-center gap-6">
                <div className="flex -space-x-2">
                  {['RK', 'AM', 'JL', 'SV'].map((initials, i) => (
                    <div
                      key={initials}
                      className="w-9 h-9 rounded-full border-2 border-gray-900 flex items-center justify-center text-xs font-bold text-white"
                      style={{ backgroundColor: ['#6366f1', '#8b5cf6', '#ec4899', '#10b981'][i] }}
                    >
                      {initials}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex items-center gap-1 mb-0.5">
                    {[...Array(5)].map((_, i) => <Star key={i} size={13} className="text-yellow-400 fill-yellow-400" />)}
                  </div>
                  <p className="text-gray-500 text-xs">Trusted by 2,400+ researchers</p>
                </div>
              </div>
            </div>

            {/* Right: Illustration */}
            <div className="hidden lg:flex justify-center">
              <ShieldIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section style={{ borderTop: '1px solid rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)', backgroundColor: '#0f1011' }}>
        <div className="max-w-7xl mx-auto px-6 py-14">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map(({ value, label, icon: Icon }) => (
              <div key={label} className="text-center group">
                <div className="flex justify-center mb-3">
                  <div className="w-12 h-12 rounded-xl bg-indigo-900/40 border border-indigo-800/40 flex items-center justify-center group-hover:bg-indigo-900/60 transition-colors">
                    <Icon size={22} className="text-indigo-400" />
                  </div>
                </div>
                <p className="text-3xl font-extrabold text-white mb-1">{value}</p>
                <p className="text-sm text-gray-500">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-3">The Process</p>
            <h2 className="text-4xl font-bold text-white mb-4">How Cypher Works</h2>
            <p className="text-gray-400 max-w-xl mx-auto">
              From program launch to payout, every step is designed to be fast, transparent, and secure.
            </p>
          </div>

          <div className="relative">
            {/* Connector line */}
            <div className="absolute top-10 left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-800/50 to-transparent hidden lg:block" />
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {steps.map(({ step, title, desc }) => (
                <div key={step} className="relative flex flex-col items-center text-center group">
                  <div className="w-20 h-20 rounded-2xl bg-gray-900 border border-gray-800 flex items-center justify-center mb-6 group-hover:border-indigo-700 transition-colors relative z-10">
                    <span className="text-2xl font-extrabold text-indigo-500 font-mono">{step}</span>
                  </div>
                  <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="py-24 border-t border-gray-800" style={{ backgroundColor: '#0d1220' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-3">Platform Features</p>
            <h2 className="text-4xl font-bold text-white mb-4">Built for Security at Scale</h2>
            <p className="text-gray-400 max-w-xl mx-auto">
              Everything you need to run a world-class bug bounty program or launch a high-impact security career.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc, color }) => {
              const c = colorMap[color];
              return (
                <div key={title} className={`card p-6 group hover:border-gray-700 transition-all duration-200 ${c.bg} ${c.border} border`}>
                  <div className={`w-11 h-11 rounded-xl ${c.bg} border ${c.border} flex items-center justify-center mb-4`}>
                    <Icon size={22} className={c.icon} />
                  </div>
                  <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-3">Community</p>
            <h2 className="text-4xl font-bold text-white mb-4">What Our Users Say</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map(({ name, role, stars, text }) => (
              <div key={name} className="card p-6 border-gray-800 border">
                <div className="flex gap-1 mb-4">
                  {[...Array(stars)].map((_, i) => <Star key={i} size={14} className="text-yellow-400 fill-yellow-400" />)}
                </div>
                <p className="text-gray-300 text-sm leading-relaxed mb-5">"{text}"</p>
                <div className="flex items-center gap-3 pt-4 border-t border-gray-800">
                  <div className="w-9 h-9 rounded-full bg-indigo-700 flex items-center justify-center text-xs font-bold text-white">
                    {name.slice(0, 2)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{name}</p>
                    <p className="text-xs text-gray-500">{role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="py-20 border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-6">
          <ElectricBorder
            color="#7170ff"
            speed={0.7}
            chaos={0.1}
            borderRadius={16}
          >
            <div className="relative rounded-2xl overflow-hidden p-12 text-center border border-indigo-800/40" style={{ backgroundColor: '#0f1225' }}>
              {/* Glow */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-96 h-40 rounded-full blur-3xl opacity-20" style={{ backgroundColor: '#6366f1' }} />
              </div>
              <div className="relative">
                <Shield size={40} className="text-indigo-400 mx-auto mb-6" />
                <h2 className="text-3xl font-bold text-white mb-4">Ready to Secure the Web Together?</h2>
                <p className="text-gray-400 mb-8 max-w-md mx-auto">
                  Join thousands of researchers and hundreds of organizations already building a safer internet on Cypher.
                </p>
                <div className="flex justify-center gap-4 flex-wrap">
                  <Link to="/register" className="btn-primary px-8 py-3 text-base">
                    Create Free Account
                  </Link>
                  <Link to="/faq" className="btn-secondary px-8 py-3 text-base">
                    Read the FAQ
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
