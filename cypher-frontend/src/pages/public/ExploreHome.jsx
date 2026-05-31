import { useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Bug, Building2, ArrowRight, Shield, DollarSign,
  Search, Zap, Lock, FileText, Users, TrendingUp, ChevronRight
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import { ScrollReveal, FadeIn } from '../../components/animation';
import useSEO from '../../utils/useSEO';

const PATHS = [
  {
    id: 'researcher',
    href: '/explore/researcher',
    title: 'Security Researcher',
    subtitle: 'Hunt vulnerabilities. Earn rewards.',
    description:
      'Join an elite community of ethical hackers who discover and report security vulnerabilities in exchange for competitive bounties.',
    icon: Bug,
    accentColor: '#7170ff',
    shadowColor: 'rgba(113,112,255,0.35)',
    gradientFrom: 'rgba(94,106,210,0.13)',
    gradientTo: 'rgba(94,106,210,0.02)',
    borderColor: 'rgba(113,112,255,0.18)',
    tag: 'For Ethical Hackers',
    features: [
      { icon: Search, text: 'Discover private & public programs' },
      { icon: Lock, text: 'Test in isolated VPN environments' },
      { icon: DollarSign, text: 'Get instant wallet payouts' },
      { icon: Shield, text: 'Build your verified reputation' },
    ],
  },
  {
    id: 'organization',
    href: '/explore/organization',
    title: 'Organization',
    subtitle: 'Secure your assets. At scale.',
    description:
      'Launch and manage professional bug bounty programs that attract top-tier security researchers to find vulnerabilities before attackers do.',
    icon: Building2,
    accentColor: '#10b981',
    shadowColor: 'rgba(16,185,129,0.35)',
    gradientFrom: 'rgba(16,185,129,0.10)',
    gradientTo: 'rgba(16,185,129,0.02)',
    borderColor: 'rgba(16,185,129,0.18)',
    tag: 'For Companies',
    features: [
      { icon: FileText, text: 'Launch programs in minutes' },
      { icon: Users, text: 'Access 2,400+ vetted researchers' },
      { icon: Zap, text: '24–48hr expert triage' },
      { icon: TrendingUp, text: 'Real-time analytics dashboard' },
    ],
  },
];

function DotGrid() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ opacity: 0.12 }}>
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="dotgrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <circle cx="20" cy="20" r="1.2" fill="rgba(94,106,210,0.9)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dotgrid)" />
      </svg>
    </div>
  );
}

function PathCard({ path, index }) {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [glow, setGlow] = useState({ x: 50, y: 50 });
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = useCallback((e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const dx = e.clientX - rect.left - cx;
    const dy = e.clientY - rect.top - cy;
    setTilt({ x: -(dy / cy) * 10, y: (dx / cx) * 10 });
    setGlow({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setHovered(false);
    setTilt({ x: 0, y: 0 });
    setGlow({ x: 50, y: 50 });
  }, []);

  const Icon = path.icon;

  return (
    <ScrollReveal
      direction="up"
      delay={index * 0.12}
      duration={0.7}
      distance={50}
      once={false}
      style={{
        perspective: '1200px',
        flex: 1,
        minWidth: 0,
      }}
    >
      <Link
        to={path.href}
        ref={cardRef}
        className="relative block rounded-3xl overflow-hidden select-none"
        style={{
          height: '560px',
          background: `linear-gradient(145deg, ${path.gradientFrom}, ${path.gradientTo})`,
          border: `1px solid ${hovered ? path.accentColor + '70' : path.borderColor}`,
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(${hovered ? 1.025 : 1})`,
          transition: hovered
            ? 'transform 0.07s linear, border-color 0.35s ease, box-shadow 0.35s ease'
            : 'transform 0.7s cubic-bezier(0.23, 1, 0.32, 1), border-color 0.4s ease, box-shadow 0.4s ease',
          boxShadow: hovered
            ? `0 0 90px ${path.shadowColor}, 0 35px 90px rgba(0,0,0,0.55)`
            : '0 4px 32px rgba(0,0,0,0.25)',
          textDecoration: 'none',
        }}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={handleMouseLeave}
      >
        {/* Mouse glow spot */}
        <div
          className="absolute pointer-events-none"
          style={{
            width: '420px',
            height: '420px',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${path.accentColor}1a 0%, transparent 65%)`,
            left: `${glow.x}%`,
            top: `${glow.y}%`,
            transform: 'translate(-50%, -50%)',
            opacity: hovered ? 1 : 0,
            transition: 'opacity 0.3s ease',
          }}
        />

        {/* Corner glow */}
        <div
          className="absolute top-0 right-0 w-48 h-48 pointer-events-none"
          style={{
            background: `radial-gradient(circle at top right, ${path.accentColor}12 0%, transparent 70%)`,
          }}
        />
        <div
          className="absolute bottom-0 left-0 w-48 h-48 pointer-events-none"
          style={{
            background: `radial-gradient(circle at bottom left, ${path.accentColor}08 0%, transparent 70%)`,
          }}
        />

        <div className="relative h-full flex flex-col p-8">
          {/* Tag + Arrow */}
          <div className="flex items-center justify-between">
            <span
              className="text-xs font-semibold px-3 py-1.5 rounded-full"
              style={{
                background: path.accentColor + '18',
                color: path.accentColor,
                border: `1px solid ${path.accentColor}40`,
              }}
            >
              {path.tag}
            </span>
            <div
              style={{
                color: path.accentColor,
                transform: hovered ? 'translateX(6px) scale(1.15)' : 'translateX(0) scale(1)',
                transition: 'transform 0.35s cubic-bezier(0.23, 1, 0.32, 1)',
                opacity: hovered ? 1 : 0.45,
              }}
            >
              <ArrowRight size={20} />
            </div>
          </div>

          {/* Icon */}
          <div className="flex justify-center my-8">
            <div
              className="relative w-28 h-28 rounded-3xl flex items-center justify-center"
              style={{
                background: path.accentColor + '10',
                border: `1.5px solid ${path.accentColor}28`,
                boxShadow: hovered
                  ? `0 0 55px ${path.accentColor}28, 0 0 22px ${path.accentColor}14`
                  : 'none',
                transition: 'box-shadow 0.4s ease',
              }}
            >
              <Icon
                size={52}
                style={{
                  color: path.accentColor,
                  transform: hovered ? 'scale(1.18) rotate(-6deg)' : 'scale(1) rotate(0)',
                  transition: 'transform 0.45s cubic-bezier(0.23, 1, 0.32, 1)',
                }}
              />
            </div>
          </div>

          {/* Text */}
          <div className="text-center mb-6">
            <h2 className="text-3xl font-bold text-white mb-2">{path.title}</h2>
            <p
              className="text-sm font-semibold"
              style={{ color: path.accentColor }}
            >
              {path.subtitle}
            </p>
          </div>

          {/* Description / Features toggle */}
          <div className="relative flex-1" style={{ minHeight: '128px' }}>
            {/* Description */}
            <div
              className="absolute inset-0 flex items-start justify-center px-2"
              style={{
                opacity: hovered ? 0 : 1,
                transform: hovered ? 'translateY(-14px)' : 'translateY(0)',
                transition: 'opacity 0.28s ease, transform 0.38s ease',
                pointerEvents: 'none',
              }}
            >
              <p
                className="text-sm text-center leading-relaxed"
                style={{ color: 'rgba(255,255,255,0.42)' }}
              >
                {path.description}
              </p>
            </div>

            {/* Features */}
            <div
              className="absolute inset-0 flex flex-col justify-center gap-3 px-2"
              style={{
                opacity: hovered ? 1 : 0,
                transform: hovered ? 'translateY(0)' : 'translateY(14px)',
                transition: 'opacity 0.28s ease, transform 0.38s ease',
                pointerEvents: 'none',
              }}
            >
              {path.features.map(({ icon, text }, i) => {
                const FeatureIcon = icon;

                return (
                  <div
                    key={text}
                    className="flex items-center gap-3"
                    style={{
                      transform: hovered ? 'translateX(0)' : 'translateX(-10px)',
                      opacity: hovered ? 1 : 0,
                      transition: `transform 0.4s ease ${0.04 + i * 0.065}s, opacity 0.4s ease ${0.04 + i * 0.065}s`,
                    }}
                  >
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{
                        background: path.accentColor + '16',
                        border: `1px solid ${path.accentColor}30`,
                      }}
                    >
                      <FeatureIcon size={14} style={{ color: path.accentColor }} />
                    </div>
                    <span className="text-sm" style={{ color: 'rgba(255,255,255,0.72)' }}>
                      {text}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom CTA */}
          <div
            className="mt-auto pt-4"
            style={{ borderTop: `1px solid ${path.accentColor}16` }}
          >
            <div
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold"
              style={{
                background: hovered ? path.accentColor + '16' : 'transparent',
                color: path.accentColor,
                border: `1px solid ${hovered ? path.accentColor + '38' : 'transparent'}`,
                transition: 'background 0.3s ease, border-color 0.3s ease',
              }}
            >
              Explore {path.title}
              <ChevronRight
                size={15}
                style={{
                  transform: hovered ? 'translateX(4px)' : 'translateX(0)',
                  transition: 'transform 0.3s ease',
                }}
              />
            </div>
          </div>
        </div>
      </Link>
    </ScrollReveal>
  );
}

export default function ExploreHome() {
  useSEO({
    title: 'Explore AI Bug Bounty Programs & VDP | Cypher',
    description: 'Browse active bug bounty programs and crowdsourced security testing initiatives on Cypher, the premier AI vulnerability intelligence platform.',
    keywords: 'AI Bug Bounty Platform, Bug Bounty Management Platform, bug bounty program, crowdsourced security testing, security research platform, Cypher'
  });

  return (
    <PublicLayout>
      <div className="relative min-h-screen" style={{ backgroundColor: 'var(--bg)' }}>
        <DotGrid />

        {/* Top ambient glow */}
        <div
          className="absolute top-0 left-0 right-0 pointer-events-none"
          style={{
            height: '500px',
            background:
              'radial-gradient(ellipse 80% 50% at 50% 0%, rgba(94,106,210,0.10) 0%, transparent 70%)',
          }}
        />

        <div className="relative max-w-6xl mx-auto px-6 py-20">
          {/* Header */}
          <div className="text-center mb-16">
            <FadeIn delay={0.05}>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border border-indigo-700/50 bg-indigo-900/20 text-indigo-300 mb-6">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                Discover your role on the platform
              </div>
            </FadeIn>

            <FadeIn delay={0.15}>
              <h1 className="text-5xl lg:text-6xl font-extrabold text-white mb-5 tracking-tight leading-tight">
                Who Are{' '}
                <span
                  className="text-transparent bg-clip-text"
                  style={{
                    backgroundImage:
                      'linear-gradient(90deg, #7170ff 0%, #a78bfa 40%, #10b981 100%)',
                  }}
                >
                  You?
                </span>
              </h1>
            </FadeIn>

            <FadeIn delay={0.3}>
              <p className="text-lg leading-relaxed max-w-lg mx-auto" style={{ color: 'var(--text-3)' }}>
                Cypher serves two distinct groups. Select your path below to see exactly what the
                platform offers for you.
              </p>
            </FadeIn>
          </div>

          {/* Cards */}
          <div className="flex flex-col lg:flex-row gap-6">
            {PATHS.map((path, i) => (
              <PathCard key={path.id} path={path} index={i} />
            ))}
          </div>

          {/* Bottom note */}
          <ScrollReveal delay={0.2} once={false}>
            <div className="text-center mt-14">
              <p className="text-sm" style={{ color: 'var(--text-4)' }}>
                Not sure which fits you?{' '}
                <Link
                  to="/about"
                  className="transition-colors"
                  style={{ color: '#828fff' }}
                  onMouseEnter={(e) => (e.target.style.color = '#a8aff8')}
                  onMouseLeave={(e) => (e.target.style.color = '#828fff')}
                >
                  Learn more about Cypher →
                </Link>
              </p>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </PublicLayout>
  );
}
