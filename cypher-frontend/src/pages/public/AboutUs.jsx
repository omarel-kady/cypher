import { Link } from 'react-router-dom';
import {
  Shield, Target, Heart, Zap, Users, Globe, Award,
  CheckCircle, ArrowRight, Lock, Eye, TrendingUp, Linkedin
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import { ScrollReveal, FadeIn } from '../../components/animation';
import useSEO from '../../utils/useSEO';

function GridBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <svg className="absolute inset-0 w-full h-full opacity-[0.03]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid-about" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#6366f1" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid-about)" />
      </svg>
      <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full opacity-[0.07] blur-3xl" style={{ backgroundColor: '#6366f1' }} />
    </div>
  );
}

const values = [
  {
    icon: Shield,
    title: 'Security First',
    desc: 'Every decision we make is grounded in the belief that security is a right, not a luxury. We prioritize safety in every product feature and process.',
    color: 'indigo',
  },
  {
    icon: Eye,
    title: 'Radical Transparency',
    desc: 'We believe open communication builds trust. Researchers see program rules clearly. Organizations get full audit trails. No surprises.',
    color: 'blue',
  },
  {
    icon: Heart,
    title: 'Community Driven',
    desc: "Our platform exists because of our researchers. We listen, iterate, and build features that genuinely serve the people making the internet safer.",
    color: 'pink',
  },
  {
    icon: Zap,
    title: 'Move Fast',
    desc: "Vulnerabilities don't wait. Neither do we. Our triage system and payout automation are engineered for speed without sacrificing quality.",
    color: 'yellow',
  },
  {
    icon: Award,
    title: 'Excellence & Integrity',
    desc: 'We uphold the highest ethical standards. Researchers operate within defined scopes. Organizations receive only validated, actionable findings.',
    color: 'emerald',
  },
  {
    icon: Globe,
    title: 'Unified Collaboration',
    desc: 'Cypher connects security researchers and organizations within a structured ecosystem to streamline vulnerability disclosure, audit, and remediation.',
    color: 'purple',
  },
];

const colorMap = {
  indigo: { bg: 'bg-indigo-900/20', border: 'border-indigo-800/40', icon: 'text-indigo-400', iconBg: 'bg-indigo-900/40' },
  blue: { bg: 'bg-blue-900/20', border: 'border-blue-800/40', icon: 'text-blue-400', iconBg: 'bg-blue-900/40' },
  pink: { bg: 'bg-pink-900/20', border: 'border-pink-800/40', icon: 'text-pink-400', iconBg: 'bg-pink-900/40' },
  yellow: { bg: 'bg-yellow-900/20', border: 'border-yellow-800/40', icon: 'text-yellow-400', iconBg: 'bg-yellow-900/40' },
  emerald: { bg: 'bg-emerald-900/20', border: 'border-emerald-800/40', icon: 'text-emerald-400', iconBg: 'bg-emerald-900/40' },
  purple: { bg: 'bg-purple-900/20', border: 'border-purple-800/40', icon: 'text-purple-400', iconBg: 'bg-purple-900/40' },
};

const team = [
  {
    initials: 'OH',
    name: 'Omar Hassan Mohamed Hassan',
    role: 'Full-Stack Developer',
    color: '#6366f1',
    bio: 'Business Information Systems graduation project team member contributing equally across the full stack.',
    linkedin: 'https://www.linkedin.com/in/omarhassanelkady/',
  },
  {
    initials: 'FT',
    name: 'Farida Tamer Salah Elmaghraby',
    role: 'Full-Stack Developer',
    color: '#8b5cf6',
    bio: 'Business Information Systems graduation project team member contributing equally across the full stack.',
  },
  {
    initials: 'YW',
    name: 'Youssef Wael Mahmoud Farag',
    role: 'Full-Stack Developer',
    color: '#ec4899',
    bio: 'Business Information Systems graduation project team member contributing equally across the full stack.',
    linkedin: 'https://www.linkedin.com/in/youssef-wael-datascience/',
  },
  {
    initials: 'YK',
    name: 'Youssef Mahmoud Kamel',
    role: 'Full-Stack Developer',
    color: '#10b981',
    bio: 'Business Information Systems graduation project team member contributing equally across the full stack.',
  },
];

const milestones = [
  { year: 'Sep 2025', event: 'Project Initiation: Devised platform mission, vision, competitor benchmarking, SWOT, and strategic alignment.' },
  { year: 'Oct 2025', event: 'System Analysis & Design: Developed comprehensive UML models (Class, Sequence, Activity) mapping out full database & system boundaries.' },
  { year: 'Nov - Dec 2025', event: 'Backend Foundation: Formulated FastAPI architecture, JWT security protocols, and PostgreSQL relational schemas.' },
  { year: 'Jan - Feb 2026', event: 'Advanced Integrations: Configured WireGuard VPN tunnels, @vladmandic/face-api KYC liveness, and AI triage parsing.' },
  { year: 'Mar - May 2026', event: 'Workflow Polish: Built responsive dashboards, invoice tracking, LLM chatbot, automated escrow payout, and deployed on Vercel.' },
];

export default function AboutUs() {
  useSEO({
    title: 'About the Team & Platform — Cypher',
    description: 'Learn about Cypher, a crowdsourced bug bounty and vulnerability disclosure platform engineered as a graduation project by four full-stack developers. Discover our secure VPN, AI triage, and KYC features.',
    keywords: 'about cypher, bug bounty graduation project, cybersecurity team, full-stack developers, cypher platform team'
  });

  return (
    <PublicLayout>
      {/* ── Hero ── */}
      <section className="relative py-24 overflow-hidden">
        <GridBackground />
        <div className="relative max-w-7xl mx-auto px-6 text-center">
          <ScrollReveal once={false} delay={0.1} distance={24}>
            <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-4">About Cypher</p>
          </ScrollReveal>
          <ScrollReveal once={false} delay={0.2} distance={30}>
            <h1 className="text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-6 tracking-tight">
              A Next-Gen Platform for{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                Crowdsourced Security
              </span>
            </h1>
          </ScrollReveal>
          <ScrollReveal once={false} delay={0.3} distance={24}>
            <p className="text-lg text-gray-400 max-w-3xl mx-auto leading-relaxed mb-10">
              Cypher is a high-performance Bug Bounty and Vulnerability Disclosure Platform engineered as a graduation project by four Business Information Systems students. We built a production-ready ecosystem bridging organizations and security researchers through automated and secured operations.
            </p>
          </ScrollReveal>
          <ScrollReveal once={false} delay={0.4} distance={20}>
            <Link to="/register" className="btn-primary px-8 py-3 text-base inline-flex">
              Join the Mission <ArrowRight size={18} />
            </Link>
          </ScrollReveal>
        </div>
      </section>

      {/* ── Mission ── */}
      <section className="py-20" style={{ borderTop: '1px solid rgba(255,255,255,0.05)', backgroundColor: '#0f1011' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Visual */}
            <ScrollReveal direction="left" once={false}>
            <div className="relative flex justify-center">
              <div className="relative w-72 h-72">
                {/* Background circles */}
                <div className="absolute inset-0 rounded-full bg-indigo-900/10 border border-indigo-800/20" />
                <div className="absolute inset-8 rounded-full bg-indigo-900/20 border border-indigo-800/30" />
                <div className="absolute inset-16 rounded-full bg-indigo-900/30 border border-indigo-700/40 flex items-center justify-center">
                  <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-900 flex items-center justify-center shadow-2xl">
                    <Target size={44} className="text-white" />
                  </div>
                </div>
                {/* Floating stats */}
                <div className="absolute -top-4 -right-4 bg-gray-900 border border-gray-700 rounded-xl px-4 py-2 shadow-xl">
                  <p className="text-lg font-bold text-white">4 Roles</p>
                  <p className="text-xs text-gray-500">System Access</p>
                </div>
                <div className="absolute -bottom-4 -left-4 bg-gray-900 border border-gray-700 rounded-xl px-4 py-2 shadow-xl">
                  <p className="text-lg font-bold text-indigo-400">Secure</p>
                  <p className="text-xs text-gray-500">WireGuard VPN</p>
                </div>
              </div>
            </div>
            </ScrollReveal>

            {/* Copy */}
            <ScrollReveal direction="right" delay={0.15} once={false}>
            <div>
              <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-4">Our Technical Vision</p>
              <h2 className="text-3xl font-bold text-white mb-5">Solving Critical Cybersecurity Challenges</h2>
              <p className="text-gray-400 leading-relaxed mb-5">
                Modern vulnerability disclosure requires high trust, rapid response, and deep technical isolation. Cypher addresses these requirements by building a multi-role collaborative environment integrated with advanced system infrastructure:
              </p>
              <ul className="space-y-4">
                {[
                  { title: 'Isolated VPN Testing (WireGuard)', desc: 'Provides safe, isolated corporate testing targets with live compliance checks and anomaly logs.' },
                  { title: 'Biometric Face Liveness Verification', desc: 'Prevents sybil attacks through in-browser liveness detection powered by @vladmandic/face-api.' },
                  { title: 'AI-Assisted Automated Triage', desc: 'Utilizes Large Language Models to read incoming bug reports and classify severity ratings automatically.' },
                  { title: 'Safe Payout Escrow Mechanics', desc: 'Secures payment confidence with multi-party invoices, wallet balances, and transparent escrow.' },
                ].map(item => (
                  <li key={item.title} className="flex gap-3 text-sm">
                    <CheckCircle size={16} className="text-green-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-gray-200">{item.title}</strong>
                      <p className="text-gray-400 mt-0.5">{item.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ── Our Values ── */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal once={false}>
            <div className="text-center mb-16">
              <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-3">What Drives Us</p>
              <h2 className="text-4xl font-bold text-white mb-4">Our Core Values</h2>
              <p className="text-gray-400 max-w-xl mx-auto">
                These aren't just words on a wall. They shape every feature we build and every decision we make.
              </p>
            </div>
          </ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {values.map(({ icon: Icon, title, desc, color }, i) => {
              const c = colorMap[color];
              return (
                <ScrollReveal key={title} delay={i * 0.08} once={false}>
                  <div className={`rounded-xl p-6 border transition-all hover:translate-y-[-2px] ${c.bg} ${c.border}`}>
                    <div className={`w-11 h-11 rounded-xl ${c.iconBg} flex items-center justify-center mb-4`}>
                      <Icon size={22} className={c.icon} />
                    </div>
                    <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
                    <p className="text-sm text-gray-400 leading-relaxed">{desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Timeline ── */}
      <section className="py-24 border-t border-gray-800" style={{ backgroundColor: '#0d1220' }}>
        <div className="max-w-3xl mx-auto px-6">
          <ScrollReveal once={false}>
            <div className="text-center mb-16">
              <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-3">Our Journey</p>
              <h2 className="text-4xl font-bold text-white mb-4">From Idea to Impact</h2>
            </div>
          </ScrollReveal>
          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-6 top-0 bottom-0 w-px bg-gradient-to-b from-indigo-600 via-indigo-800 to-transparent" />
            <div className="space-y-10">
              {milestones.map(({ year, event }, i) => (
                <ScrollReveal key={year} direction="left" delay={i * 0.1} once={false}>
                  <div className="relative flex gap-8 pl-14">
                    {/* Dot */}
                    <div className="absolute left-[18px] top-1 w-3 h-3 rounded-full bg-indigo-500 border-2 border-indigo-900 z-10" />
                    <div className="flex-1">
                      <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest font-mono">{year}</span>
                      <p className="text-sm text-gray-300 mt-1 leading-relaxed">{event}</p>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Team ── */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal once={false}>
            <div className="text-center mb-16">
              <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-3">The People</p>
              <h2 className="text-4xl font-bold text-white mb-4">Meet the Team</h2>
              <p className="text-gray-400 max-w-xl mx-auto">
                We are a Business Information Systems graduation project team, with all four members contributing equally as full-stack developers.
              </p>
            </div>
          </ScrollReveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {team.map(({ initials, name, role, color, bio, linkedin }, i) => (
              <ScrollReveal key={name} delay={i * 0.1} direction="scale" once={false}>
              <div className="card relative border border-gray-800 p-6 text-center group hover:border-indigo-500/40 hover:-translate-y-1 transition-all duration-300 min-h-[340px] flex flex-col items-center">
                {linkedin && (
                  <a
                    href={linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute top-4 right-4 text-gray-500 hover:text-indigo-400 transition-all duration-300 transform hover:scale-110 p-1.5 bg-white/5 hover:bg-white/10 rounded-lg border border-white/5 hover:border-white/10"
                    title={`${name}'s LinkedIn Profile`}
                    aria-label={`${name}'s LinkedIn Profile`}
                  >
                    <Linkedin size={16} />
                  </a>
                )}
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold text-white mx-auto mb-4 shadow-lg"
                  style={{ backgroundColor: color }}
                >
                  {initials}
                </div>
                <div className="flex flex-col flex-1 w-full">
                  <h3 className="text-[1.05rem] font-semibold text-white leading-snug min-h-[56px] flex items-center justify-center mb-2">
                    {name}
                  </h3>
                  <p className="text-sm font-semibold text-indigo-400 mb-3">{role}</p>
                  <p className="text-sm text-gray-400 leading-relaxed mt-auto">{bio}</p>
                </div>
              </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal direction="scale" once={false}>
          <div className="rounded-2xl border border-indigo-800/40 p-12 text-center relative overflow-hidden" style={{ backgroundColor: '#0f1225' }}>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-96 h-40 rounded-full blur-3xl opacity-15" style={{ backgroundColor: '#6366f1' }} />
            </div>
            <div className="relative">
              <h2 className="text-3xl font-bold text-white mb-4">Be Part of Something Bigger</h2>
              <p className="text-gray-400 mb-8 max-w-md mx-auto">
                Whether you're a researcher protecting systems or an organization seeking to be protected — Cypher is built for you.
              </p>
              <div className="flex justify-center gap-4 flex-wrap items-center">
                <Link to="/register" className="btn-primary px-8 py-3 text-base">
                  Get Started Free
                </Link>
                <Link to="/faq" className="btn-secondary px-8 py-3 text-base">
                  Got Questions?
                </Link>
                <a
                  href="https://www.linkedin.com/company/cypherplatform"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 rounded-xl border border-white/10 hover:border-indigo-500/40 bg-white/5 hover:bg-white/10 text-white font-medium transition-all inline-flex items-center gap-2"
                  title="Follow Cypher Platform on LinkedIn"
                >
                  <Linkedin size={18} className="text-indigo-400" />
                  Follow Cypher
                </a>
              </div>
            </div>
          </div>
          </ScrollReveal>
        </div>
      </section>
    </PublicLayout>
  );
}
