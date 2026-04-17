import { Link } from 'react-router-dom';
import {
  Shield, Bug, DollarSign, Lock, Users, ChevronRight,
  CheckCircle, Zap, Globe, ArrowRight, Star,
  FileText, Eye, Scale, Fingerprint, ShieldCheck, AlertTriangle,
  Terminal, Cpu, BadgeCheck
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import ColorBends from '../../components/ColorBends';
import ElectricBorder from '../../components/ElectricBorder';

/* ─── Hero background ─── */
function HeroBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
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
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse 80% 60% at 50% 40%, transparent 30%, rgba(8,9,10,0.55) 70%, rgba(8,9,10,0.92) 100%)',
        }}
      />
      <div className="absolute bottom-0 left-0 right-0 h-32" style={{ background: 'linear-gradient(to bottom, transparent, var(--bg))' }} />
    </div>
  );
}


/* ─── Floating shield illustration ─── */
function ShieldIllustration() {
  return (
    <div className="relative flex items-center justify-center w-full max-w-xs mx-auto">
      <div className="absolute w-64 h-64 sm:w-72 sm:h-72 rounded-full border border-indigo-800/40 animate-spin" style={{ animationDuration: '20s' }}>
        {[0, 90, 180, 270].map(deg => (
          <div key={deg} className="absolute w-2 h-2 rounded-full bg-indigo-500"
            style={{ top: '50%', left: '50%', transform: `rotate(${deg}deg) translateX(128px) translateY(-4px)` }} />
        ))}
      </div>
      <div className="absolute w-44 h-44 sm:w-52 sm:h-52 rounded-full border border-indigo-700/30 animate-spin" style={{ animationDuration: '15s', animationDirection: 'reverse' }} />
      <div className="relative w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-indigo-600/20 blur-xl" />
        <ElectricBorder color="#7170ff" speed={0.9} chaos={0.09} borderRadius={18} style={{ display: 'inline-flex' }}>
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-900 flex items-center justify-center shadow-2xl border border-indigo-500/30">
            <Shield size={48} className="text-white drop-shadow-lg sm:hidden" />
            <Shield size={56} className="text-white drop-shadow-lg hidden sm:block" />
          </div>
        </ElectricBorder>
      </div>
      <div className="absolute -top-2 right-4 sm:right-8 bg-gray-900 border border-green-700/50 rounded-xl px-3 py-2 flex items-center gap-2 shadow-lg">
        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        <span className="text-green-400 text-xs font-mono font-semibold">AUTHORIZED</span>
      </div>
      <div className="absolute bottom-2 -left-2 sm:-left-4 bg-gray-900 border border-indigo-700/50 rounded-xl px-3 py-2 flex items-center gap-2 shadow-lg">
        <Bug size={12} className="text-indigo-400" />
        <span className="text-indigo-300 text-xs font-mono font-semibold">ETHICAL HACKING</span>
      </div>
    </div>
  );
}

/* ─── Section label ─── */
function SectionLabel({ text, color = 'indigo' }) {
  const colors = {
    indigo: 'text-indigo-400 border-indigo-800/50 bg-indigo-900/20',
    emerald: 'text-emerald-400 border-emerald-800/50 bg-emerald-900/20',
    amber: 'text-amber-400 border-amber-800/50 bg-amber-900/20',
  };
  return (
    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border tracking-widest uppercase mb-3 ${colors[color]}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
      {text}
    </span>
  );
}

/* ─── Data ─── */
const stats = [
  { value: '2,400+', label: 'Registered Researchers', icon: Users },
  { value: '$4.2M+', label: 'Total Payouts', icon: DollarSign },
  { value: '380+',   label: 'Active Programs', icon: FileText },
  { value: '98.7%',  label: 'Resolution Rate', icon: CheckCircle },
];

const features = [
  { icon: ShieldCheck, title: 'KYC-Verified Researchers',  desc: 'Every researcher is identity-verified with biometric KYC before accessing any program — no anonymous hunters.', color: 'indigo' },
  { icon: Zap,         title: 'Expert Triage, Fast',        desc: 'Our security analysts validate and classify reports within 24–48 hours so vulnerabilities get fixed fast.', color: 'yellow' },
  { icon: Lock,        title: 'Isolated VPN Environments',  desc: 'Secure, sandboxed testing environments keep production systems safe during every engagement.', color: 'green' },
  { icon: DollarSign,  title: 'Instant Wallet Payouts',     desc: 'Approved reports trigger automatic reward transfers directly to researcher wallets — no delays.', color: 'emerald' },
  { icon: Eye,         title: 'Full Audit Transparency',    desc: 'Real-time analytics and immutable audit logs give organizations complete visibility into every activity.', color: 'blue' },
  { icon: Globe,       title: 'Global Elite Community',     desc: 'Access thousands of ethical hackers with expertise across web, mobile, cloud, and embedded systems.', color: 'purple' },
];

const colorMap = {
  indigo:  { bg: 'bg-indigo-900/20',  border: 'border-indigo-800/30',  icon: 'text-indigo-400' },
  yellow:  { bg: 'bg-yellow-900/20',  border: 'border-yellow-800/30',  icon: 'text-yellow-400' },
  green:   { bg: 'bg-green-900/20',   border: 'border-green-800/30',   icon: 'text-green-400' },
  emerald: { bg: 'bg-emerald-900/20', border: 'border-emerald-800/30', icon: 'text-emerald-400' },
  blue:    { bg: 'bg-blue-900/20',    border: 'border-blue-800/30',    icon: 'text-blue-400' },
  purple:  { bg: 'bg-purple-900/20',  border: 'border-purple-800/30',  icon: 'text-purple-400' },
};

const steps = [
  { step: '01', icon: FileText,    title: 'Organizations Launch Programs',  desc: 'Define scope, severity levels, and reward ranges for your bug bounty in minutes.' },
  { step: '02', icon: Fingerprint, title: 'Researchers Apply & Get Vetted', desc: 'KYC-verified researchers apply, sign NDAs, and access isolated testing environments.' },
  { step: '03', icon: ShieldCheck, title: 'Reports are Triaged',            desc: 'Expert analysts validate findings, classify severity, and communicate with both sides.' },
  { step: '04', icon: DollarSign,  title: 'Rewards are Paid Instantly',     desc: 'Confirmed vulnerabilities trigger automatic payouts to researcher wallets.' },
];

const ethicalRules = [
  { icon: Scale,        title: 'Legally Authorized Only',    desc: 'All testing is conducted under explicit written authorization from the target organization. Unauthorized testing is strictly prohibited and will result in immediate termination.' },
  { icon: Lock,         title: 'Scope-Bound Engagement',     desc: 'Researchers must stay within the defined program scope at all times. Out-of-scope testing is a violation of the platform terms and applicable law.' },
  { icon: ShieldCheck,  title: 'Responsible Disclosure',     desc: 'Vulnerabilities must be reported through Cypher — never disclosed publicly or exploited beyond proof-of-concept. We enforce a coordinated disclosure timeline.' },
  { icon: BadgeCheck,   title: 'NDA & Legal Protection',     desc: 'Researchers sign a mutual NDA before program access. Good-faith researchers are legally protected by our responsible disclosure agreement.' },
  { icon: Fingerprint,  title: 'Identity Verification',      desc: 'Biometric KYC is required before any program access. This protects organizations and establishes accountability for all testing activity.' },
  { icon: AlertTriangle,'title': 'Zero Tolerance Policy',     desc: 'Any malicious activity, data exfiltration, or violation of platform rules results in immediate account termination and potential legal action.' },
];

const testimonials = [
  {
    name: 'Sarah K.',
    role: 'Senior Security Researcher',
    stars: 5,
    text: 'Cypher has completely changed how I approach bug bounties. The legal framework and isolated environments mean I can hunt confidently without fear of overstepping.',
  },
  {
    name: 'Marcus T.',
    role: 'CTO, FinTech Startup',
    stars: 5,
    text: "We launched our first program in under an hour. The KYC-verified researchers and speed of triage is unlike anything we've experienced — and we feel genuinely protected.",
  },
  {
    name: 'Elena R.',
    role: 'Security Engineer',
    stars: 5,
    text: 'The ethical framework is what sets Cypher apart. Instant payouts, top-tier community, and a platform that takes legal compliance as seriously as we do.',
  },
];

export default function Home() {
  return (
    <PublicLayout>

      {/* ── Hero ── */}
      <section className="relative min-h-[90vh] flex items-center">
        <HeroBackground />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-28 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">

            {/* Left: Copy */}
            <div>
              {/* Legal badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border border-emerald-700/50 bg-emerald-900/20 text-emerald-300 mb-6">
                <Scale size={11} />
                <span>100% Authorized · Ethical · Legal</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-6 tracking-tight">
                The Legal Way to{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                  Hack Professionally
                </span>
              </h1>
              <p className="text-base sm:text-lg text-gray-400 leading-relaxed mb-8 max-w-lg">
                Cypher connects vetted ethical hackers with organizations under explicit legal authorization — responsible disclosure, real payouts, and zero legal risk for good-faith researchers.
              </p>

              <div className="flex flex-wrap gap-3 mb-10">
                <Link
                  to="/register"
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl font-semibold text-sm text-white transition-all hover:scale-105"
                  style={{
                    background: 'linear-gradient(135deg,#6366f1,#4f46e5)',
                    boxShadow: '0 0 30px rgba(99,102,241,0.35)',
                  }}
                >
                  Start Hunting Legally <ArrowRight size={16} />
                </Link>
                <Link to="/explore" className="flex items-center gap-2 px-6 py-3 rounded-2xl font-semibold text-sm text-gray-300 border border-white/10 hover:bg-white/5 transition-all">
                  Browse Programs <ChevronRight size={16} />
                </Link>
              </div>

              {/* Social proof */}
              <div className="flex flex-wrap items-center gap-4 sm:gap-6">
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
                  <p className="text-gray-500 text-xs">Trusted by 2,400+ researchers globally</p>
                </div>
              </div>
            </div>

            {/* Right: Illustration */}
            <div className="flex justify-center lg:justify-end mt-8 lg:mt-0">
              <ShieldIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats Bar ── */}
      <section style={{ borderTop: '1px solid rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)', backgroundColor: '#0f1011' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {stats.map(({ value, label, icon: Icon }) => (
              <div key={label} className="text-center group">
                <div className="flex justify-center mb-3">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-indigo-900/40 border border-indigo-800/40 flex items-center justify-center group-hover:bg-indigo-900/60 transition-colors">
                    <Icon size={18} className="text-indigo-400 sm:hidden" />
                    <Icon size={22} className="text-indigo-400 hidden sm:block" />
                  </div>
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-white mb-1">{value}</p>
                <p className="text-xs sm:text-sm text-gray-500">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Ethical Hacking Section ── */}
      <section className="py-20 sm:py-28 relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full blur-[120px] pointer-events-none" style={{ background: 'radial-gradient(ellipse, rgba(16,185,129,0.06), transparent)' }} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {/* Header */}
          <div className="text-center mb-14">
            <SectionLabel text="Legal Framework" color="emerald" />
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Ethical Hacking, Legally Protected</h2>
            <p className="text-gray-400 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
              Cypher operates under a strict legal and ethical framework. Every researcher, organization, and engagement is bound by law — protecting all parties and ensuring responsible security research.
            </p>
          </div>

          {/* Big callout banner */}
          <div
            className="relative rounded-2xl sm:rounded-3xl p-6 sm:p-10 mb-12 overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(6,95,70,0.05))',
              border: '1px solid rgba(16,185,129,0.2)',
            }}
          >
            <div className="absolute top-0 right-0 w-40 h-40 sm:w-64 sm:h-64 rounded-full blur-[80px] pointer-events-none" style={{ background: 'rgba(16,185,129,0.08)', transform: 'translate(40%, -40%)' }} />
            <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-6">
              <div className="shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)' }}>
                <Scale size={26} className="text-emerald-400" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-white mb-2">100% Authorized Security Testing</h3>
                <p className="text-gray-400 text-sm leading-relaxed max-w-2xl">
                  Unlike unethical hacking, every test on Cypher is performed under explicit written authorization from the organization. Researchers are legally protected under our Responsible Disclosure Agreement — making Cypher the safe and legitimate way to practice offensive security professionally.
                </p>
              </div>
            </div>
          </div>

          {/* Rules grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {ethicalRules.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="p-5 sm:p-6 rounded-2xl group hover:border-emerald-800/50 transition-all duration-200"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-colors group-hover:bg-emerald-900/30"
                  style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
                  <Icon size={18} className="text-emerald-400" />
                </div>
                <h4 className="text-sm font-semibold text-white mb-2">{title}</h4>
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>

          {/* Legal links */}
          <div className="mt-8 flex flex-wrap justify-center gap-4 text-xs text-gray-500">
            <Link to="/terms" className="flex items-center gap-1.5 hover:text-gray-300 transition-colors">
              <FileText size={12} /> Terms of Service
            </Link>
            <span className="text-gray-700">·</span>
            <Link to="/privacy" className="flex items-center gap-1.5 hover:text-gray-300 transition-colors">
              <Lock size={12} /> Privacy Policy
            </Link>
            <span className="text-gray-700">·</span>
            <Link to="/terms" className="flex items-center gap-1.5 hover:text-gray-300 transition-colors">
              <Scale size={12} /> Responsible Disclosure Agreement
            </Link>
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="py-20 sm:py-24 border-t border-white/5" style={{ backgroundColor: '#0d0e11' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <SectionLabel text="The Process" />
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">How Cypher Works</h2>
            <p className="text-gray-400 max-w-xl mx-auto text-sm sm:text-base">
              From program launch to payout, every step is fast, transparent, and legally sound.
            </p>
          </div>

          <div className="relative">
            <div className="absolute top-10 left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-800/40 to-transparent hidden lg:block" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
              {steps.map(({ step, icon: Icon, title, desc }) => (
                <div key={step} className="relative flex flex-col items-center text-center group">
                  <div
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center mb-5 relative z-10 transition-all duration-200 group-hover:border-indigo-700"
                    style={{ background: '#0f1011', border: '1px solid rgba(255,255,255,0.08)' }}
                  >
                    <span className="text-xl sm:text-2xl font-extrabold text-indigo-500 font-mono">{step}</span>
                  </div>
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-4" style={{ background: 'rgba(99,102,241,0.1)' }}>
                    <Icon size={16} className="text-indigo-400" />
                  </div>
                  <h3 className="text-sm font-semibold text-white mb-2">{title}</h3>
                  <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="py-20 sm:py-24 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <SectionLabel text="Platform Features" />
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Built for Security at Scale</h2>
            <p className="text-gray-400 max-w-xl mx-auto text-sm sm:text-base">
              Everything you need to run a world-class bug bounty program or launch a high-impact security career.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {features.map(({ icon: Icon, title, desc, color }) => {
              const c = colorMap[color];
              return (
                <div
                  key={title}
                  className={`p-5 sm:p-6 rounded-2xl group transition-all duration-200 hover:border-gray-700 ${c.bg} border ${c.border}`}
                >
                  <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl ${c.bg} border ${c.border} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                    <Icon size={18} className={c.icon} />
                  </div>
                  <h3 className="text-sm font-semibold text-white mb-2">{title}</h3>
                  <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">{desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── For Researchers vs Organizations ── */}
      <section className="py-20 sm:py-24 border-t border-white/5" style={{ backgroundColor: '#0d0e11' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <SectionLabel text="Who It's For" color="amber" />
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Two Sides, One Mission</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Researchers */}
            <div className="relative rounded-2xl sm:rounded-3xl p-6 sm:p-8 overflow-hidden group hover:border-indigo-700/50 transition-all"
              style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.15)' }}>
              <div className="absolute top-0 right-0 w-32 h-32 sm:w-48 sm:h-48 rounded-full blur-[80px]" style={{ background: 'rgba(99,102,241,0.08)', transform: 'translate(30%, -30%)' }} />
              <div className="relative">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5" style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}>
                  <Terminal size={22} className="text-indigo-400" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white mb-3">For Ethical Hackers</h3>
                <p className="text-gray-400 text-sm leading-relaxed mb-6">
                  Turn your security skills into a legitimate income. Get access to real targets, legal protection, and instant payouts — all on a platform that takes your reputation seriously.
                </p>
                <ul className="space-y-2.5 mb-8">
                  {['KYC-verified identity, legally protected', 'NDA-backed program access', 'Instant wallet payouts on approval', 'Build reputation across programs', 'Access private & public programs'].map(item => (
                    <li key={item} className="flex items-center gap-2.5 text-sm text-gray-300">
                      <CheckCircle size={14} className="text-indigo-400 shrink-0" /> {item}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white transition-all hover:scale-105"
                  style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 0 20px rgba(99,102,241,0.2)' }}
                >
                  Apply as Researcher <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            {/* Organizations */}
            <div className="relative rounded-2xl sm:rounded-3xl p-6 sm:p-8 overflow-hidden group hover:border-emerald-700/50 transition-all"
              style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.15)' }}>
              <div className="absolute top-0 right-0 w-32 h-32 sm:w-48 sm:h-48 rounded-full blur-[80px]" style={{ background: 'rgba(16,185,129,0.08)', transform: 'translate(30%, -30%)' }} />
              <div className="relative">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5" style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)' }}>
                  <Cpu size={22} className="text-emerald-400" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white mb-3">For Organizations</h3>
                <p className="text-gray-400 text-sm leading-relaxed mb-6">
                  Crowdsource your security testing with confidence. Vetted researchers, legally-binding agreements, and a managed triage process that keeps your team focused on fixing, not filtering.
                </p>
                <ul className="space-y-2.5 mb-8">
                  {['Access KYC-verified, elite researchers', 'NDA protection on every engagement', 'Managed triage — we validate reports', 'Pay only for confirmed vulnerabilities', 'Real-time program analytics'].map(item => (
                    <li key={item} className="flex items-center gap-2.5 text-sm text-gray-300">
                      <CheckCircle size={14} className="text-emerald-400 shrink-0" /> {item}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white transition-all hover:scale-105"
                  style={{ background: 'linear-gradient(135deg,#10b981,#059669)', boxShadow: '0 0 20px rgba(16,185,129,0.2)' }}
                >
                  Launch a Program <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="py-20 sm:py-24 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <SectionLabel text="Community" color="amber" />
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">What Our Community Says</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {testimonials.map(({ name, role, stars, text }) => (
              <div key={name} className="p-5 sm:p-6 rounded-2xl" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div className="flex gap-1 mb-4">
                  {[...Array(stars)].map((_, i) => <Star key={i} size={14} className="text-yellow-400 fill-yellow-400" />)}
                </div>
                <p className="text-gray-300 text-sm leading-relaxed mb-5">"{text}"</p>
                <div className="flex items-center gap-3 pt-4 border-t border-white/5">
                  <div className="w-9 h-9 rounded-full bg-indigo-700 flex items-center justify-center text-xs font-bold text-white shrink-0">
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
      <section className="py-16 sm:py-20 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <ElectricBorder color="#7170ff" speed={0.7} chaos={0.1} borderRadius={20}>
            <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden p-8 sm:p-12 text-center border border-indigo-800/30" style={{ backgroundColor: '#0f1225' }}>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-64 sm:w-96 h-32 sm:h-40 rounded-full blur-3xl opacity-20" style={{ backgroundColor: '#6366f1' }} />
              </div>
              <div className="relative">
                <div className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-2xl mb-6" style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}>
                  <Shield size={24} className="text-indigo-400" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">Ready to Hack the Right Way?</h2>
                <p className="text-gray-400 mb-8 max-w-md mx-auto text-sm sm:text-base">
                  Join thousands of ethical hackers and hundreds of organizations building a safer internet — legally, transparently, and together.
                </p>
                <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
                  <Link
                    to="/register"
                    className="flex items-center justify-center gap-2 px-6 sm:px-8 py-3 rounded-2xl font-semibold text-sm text-white transition-all hover:scale-105"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 0 30px rgba(99,102,241,0.3)' }}
                  >
                    Create Free Account <ArrowRight size={16} />
                  </Link>
                  <Link
                    to="/faq"
                    className="flex items-center justify-center gap-2 px-6 sm:px-8 py-3 rounded-2xl font-semibold text-sm text-gray-300 border border-white/10 hover:bg-white/5 transition-all"
                  >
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
