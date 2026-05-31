import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Search, Shield, ArrowRight, MessageCircle } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import { ScrollReveal } from '../../components/animation';
import { fuzzyFilter } from '../../utils/fuzzySearch';
import useSEO from '../../utils/useSEO';

function GridBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <svg className="absolute inset-0 w-full h-full opacity-[0.03]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid-faq" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#6366f1" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid-faq)" />
      </svg>
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full opacity-[0.06] blur-3xl" style={{ backgroundColor: '#6366f1' }} />
    </div>
  );
}

const faqCategories = [
  {
    id: 'general',
    label: 'General',
    color: 'indigo',
    items: [
      {
        q: 'What is Cypher?',
        a: 'Cypher is a professional bug bounty and vulnerability disclosure platform that connects vetted security researchers with organizations that want to strengthen their cybersecurity posture. Researchers find and responsibly report vulnerabilities; organizations review, validate, and reward those findings.',
      },
      {
        q: 'Is Cypher free to use?',
        a: "Researchers can sign up and browse public programs for free. Organizations pay a platform fee based on program volume and payout size. There are no upfront costs — you only pay when researchers deliver value.",
      },
      {
        q: 'What makes Cypher different from other bug bounty platforms?',
        a: "Cypher stands out with its isolated VPN testing environments, expert triage team with 48-hour SLA, identity-verified researchers, real-time audit trails, and instant wallet payouts. We're built by security researchers who know what both sides need.",
      },
      {
        q: 'What organizations and researchers can use Cypher?',
        a: 'Cypher is a fully functional web-based platform designed to support security researchers and organizations globally. Its onboarding and validation frameworks, including automated KYC and bank-transfer simulation, are built to accommodate standard international profiles.',
      },
    ],
  },
  {
    id: 'researchers',
    label: 'For Researchers',
    color: 'purple',
    items: [
      {
        q: 'How do I become a researcher on Cypher?',
        a: 'Register for a free account, complete identity verification, and fill out your security profile — including your areas of expertise, certifications, and past experience. Once verified, you can apply to available programs.',
      },
      {
        q: 'How does the identity verification process work?',
        a: 'We use a combination of government-issued ID verification and a short technical skills assessment to confirm researcher identity and baseline competency. This process usually takes 1–2 business days.',
      },
      {
        q: 'How and when do I get paid?',
        a: 'Once your report is validated and a bounty is approved, the reward is deposited instantly into your Cypher wallet. You can withdraw to a bank account, PayPal, or cryptocurrency at any time with no minimum threshold.',
      },
      {
        q: 'Can I work on multiple programs simultaneously?',
        a: 'Yes! As long as you have been accepted into each program, you can hunt across multiple programs at the same time. There are no restrictions on concurrent program participation.',
      },
      {
        q: 'What testing tools are allowed?',
        a: 'Allowed tools vary by program scope. All active programs list their permitted testing tools in the program brief. Cypher provides a pre-configured VPN environment with common security testing tools pre-installed for eligible programs.',
      },
      {
        q: 'What if an organization disputes my report?',
        a: 'If there is a disagreement, our impartial triage team reviews the dispute using technical evidence from both sides. Researchers are always given a fair opportunity to present their findings. We aim to resolve all disputes within 5 business days.',
      },
    ],
  },
  {
    id: 'organizations',
    label: 'For Organizations',
    color: 'blue',
    items: [
      {
        q: 'How do I launch a bug bounty program?',
        a: 'Register as an organization, complete your company profile, then use our guided program builder to define scope, reward ranges, severity classifications, and testing rules. Most organizations have a program live within 24–48 hours.',
      },
      {
        q: 'How do I control who accesses my program?',
        a: 'You can choose between public programs (open to all vetted researchers) and private programs (invite-only). You also approve or reject each researcher application individually before they gain access to your program.',
      },
      {
        q: 'How much should I budget for a bug bounty program?',
        a: "Reward budgets vary by industry and scope. We recommend setting per-severity bounty ranges in Egyptian Pounds (for example, 5,000-25,000 EGP for Low and 50,000-250,000 EGP for Critical) and a monthly cap. Our team can help you benchmark against similar programs during onboarding.",
      },
      {
        q: 'Who validates the vulnerability reports?',
        a: 'Our in-house triage team — composed of experienced security engineers — reviews every report before it reaches you. We filter out duplicates, out-of-scope findings, and invalid submissions, so your team only reviews actionable, validated vulnerabilities.',
      },
      {
        q: 'Is my proprietary information safe?',
        a: 'Absolutely. Researchers sign a strict Non-Disclosure Agreement before accessing any private program. All testing is conducted in isolated VPN environments. Platform access logs are available to you at any time for auditing purposes.',
      },
      {
        q: 'Can I run a private program before going public?',
        a: 'Yes. We highly recommend starting with an invitation-only private program for a controlled rollout. Once you are comfortable with the process and have resolved any early findings, you can expand to a public program.',
      },
    ],
  },
  {
    id: 'triage',
    label: 'Triage & Reports',
    color: 'green',
    items: [
      {
        q: 'What is the triage process?',
        a: "When a researcher submits a report, Cypher's triage team reviews it within 48 hours. We verify reproducibility, assess severity (using CVSS), check for duplicates, and classify it. Both the researcher and the organization are notified at each stage.",
      },
      {
        q: 'What severity levels does Cypher use?',
        a: 'Cypher uses five severity levels: Critical, High, Medium, Low, and Informational. Severity is determined using CVSS 3.1 scoring combined with contextual impact assessment by our triage team.',
      },
      {
        q: 'What happens if the same bug is reported by two researchers?',
        a: 'The first valid, complete report takes precedence. If two reports are submitted within a short window (same day), partial rewards may be granted to both researchers at the organization\'s discretion. Our triage team manages this fairly.',
      },
      {
        q: 'How long does it take to resolve a report?',
        a: 'Initial triage takes up to 48 hours. Full resolution — including organization review, fix verification, and payout — typically happens within 7–21 days depending on vulnerability complexity and program responsiveness.',
      },
    ],
  },
  {
    id: 'security',
    label: 'Security & Privacy',
    color: 'orange',
    items: [
      {
        q: 'How does Cypher protect researcher and organization data?',
        a: 'All data is encrypted at rest (AES-256) and in transit (TLS 1.3). We conduct annual third-party penetration tests on our own platform and maintain SOC 2 Type II compliance. Personal data handling follows GDPR and CCPA standards.',
      },
      {
        q: 'What is responsible disclosure?',
        a: 'Responsible disclosure means reporting security vulnerabilities privately to the affected organization before any public disclosure, giving them a reasonable timeframe to patch. Cypher is built on this principle and enforces it for all programs.',
      },
      {
        q: 'Can I disclose a vulnerability publicly after it\'s fixed?',
        a: 'Yes, with conditions. Organizations set their own disclosure policies within program rules. Typically, researchers may publish write-ups 90 days after a vulnerability is patched, or earlier if the organization consents. Cypher supports coordinated disclosure timelines.',
      },
    ],
  },
];

const colorMap = {
  indigo: 'text-indigo-400 bg-indigo-900/30 border-indigo-800/50',
  purple: 'text-purple-400 bg-purple-900/30 border-purple-800/50',
  blue: 'text-blue-400 bg-blue-900/30 border-blue-800/50',
  green: 'text-green-400 bg-green-900/30 border-green-800/50',
  orange: 'text-orange-400 bg-orange-900/30 border-orange-800/50',
};

function AccordionItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`border rounded-xl overflow-hidden transition-all ${open ? 'border-indigo-700/50 bg-indigo-950/20' : 'border-gray-800 hover:border-gray-700'}`}>
      <button
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left group"
        onClick={() => setOpen(!open)}
      >
        <span className={`text-sm font-medium leading-snug transition-colors ${open ? 'text-white' : 'text-gray-300 group-hover:text-white'}`}>
          {q}
        </span>
        <ChevronDown
          size={18}
          className={`flex-shrink-0 text-gray-500 transition-transform duration-200 ${open ? 'rotate-180 text-indigo-400' : ''}`}
        />
      </button>
      {open && (
        <div className="px-5 pb-5">
          <div className="h-px bg-gray-800 mb-4" />
          <p className="text-sm text-gray-400 leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
}

export default function FAQ() {
  useSEO({
    title: 'FAQ & Support | Cypher Bug Bounty Platform',
    description: 'Find answers to security testing, biometric KYC, isolated VPNs, and AI powered security intelligence rewards on the Cypher platform.',
    keywords: 'Cypher, AI vulnerability management tool, vulnerability disclosure platform, ethical hacker platform, bug bounty management platform'
  });

  const [activeCategory, setActiveCategory] = useState('general');
  const [search, setSearch] = useState('');

  const activeItems = faqCategories.find(c => c.id === activeCategory)?.items ?? [];
  const searchItems = useMemo(
    () => faqCategories.flatMap(c => c.items.map(item => ({ ...item, category: c.label }))),
    []
  );
  const filteredItems = search.trim()
    ? fuzzyFilter(searchItems, search, { keys: ['q', 'a', 'category'] })
    : activeItems;

  return (
    <PublicLayout>
      {/* ── Hero ── */}
      <section className="relative py-24 overflow-hidden">
        <GridBackground />
        <div className="relative max-w-3xl mx-auto px-6 text-center">
          <ScrollReveal once={false} delay={0.1} distance={24}>
            <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-4">Support</p>
          </ScrollReveal>
          <ScrollReveal once={false} delay={0.2} distance={30}>
            <h1 className="text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-5 tracking-tight">
              Frequently Asked{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                Questions
              </span>
            </h1>
          </ScrollReveal>
          <ScrollReveal once={false} delay={0.3} distance={24}>
            <p className="text-lg text-gray-400 mb-10 leading-relaxed">
              Everything you need to know about Cypher — from getting started to understanding payouts.
            </p>
          </ScrollReveal>

          {/* Search */}
          <ScrollReveal once={false} delay={0.4} distance={20}>
            <div className="relative max-w-lg mx-auto">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Search questions..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="input pl-10 py-3 text-sm"
              />
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ── Content ── */}
      <section className="pb-24">
        <div className="max-w-5xl mx-auto px-6">
          {/* Category Tabs */}
          {!search.trim() && (
            <div className="flex flex-wrap gap-2 mb-10 justify-center">
              {faqCategories.map(({ id, label, color }) => (
                <button
                  key={id}
                  onClick={() => setActiveCategory(id)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
                    activeCategory === id
                      ? colorMap[color]
                      : 'text-gray-500 border-gray-800 hover:text-gray-300 hover:border-gray-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {/* Search Results Header */}
          {search.trim() && (
            <div className="mb-6 flex items-center justify-between">
              <p className="text-sm text-gray-400">
                <span className="text-white font-semibold">{filteredItems.length}</span> result{filteredItems.length !== 1 ? 's' : ''} for "{search}"
              </p>
              <button
                onClick={() => setSearch('')}
                className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                Clear search
              </button>
            </div>
          )}

          {/* FAQ Items */}
          {filteredItems.length > 0 ? (
            <div className="space-y-3">
              {filteredItems.map((item, i) => (
                <AccordionItem key={i} q={item.q} a={item.a} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="w-14 h-14 rounded-2xl bg-gray-900 border border-gray-800 flex items-center justify-center mx-auto mb-4">
                <Search size={24} className="text-gray-600" />
              </div>
              <p className="text-gray-400 font-medium mb-1">No results found</p>
              <p className="text-gray-600 text-sm">Try a different search term or browse categories above.</p>
            </div>
          )}

          {/* All Categories Summary when searching */}
          {!search.trim() && (
            <div className="mt-12 pt-12 border-t border-gray-800">
              <h3 className="text-lg font-semibold text-white mb-6 text-center">Browse All Topics</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {faqCategories.filter(c => c.id !== activeCategory).map(({ id, label, items, color }) => (
                  <button
                    key={id}
                    onClick={() => { setActiveCategory(id); window.scrollTo({ top: 300, behavior: 'smooth' }); }}
                    className="card border border-gray-800 p-4 text-left hover:border-gray-700 transition-all group"
                  >
                    <p className={`text-sm font-semibold mb-1 ${colorMap[color].split(' ')[0]}`}>{label}</p>
                    <p className="text-xs text-gray-500">{items.length} questions</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── Still have questions ── */}
      <section className="py-20" style={{ borderTop: '1px solid rgba(255,255,255,0.05)', backgroundColor: '#0f1011' }}>
        <ScrollReveal once={false}>
        <div className="max-w-3xl mx-auto px-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-900/40 border border-indigo-800/50 flex items-center justify-center mx-auto mb-6">
            <MessageCircle size={26} className="text-indigo-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">Still have questions?</h2>
          <p className="text-gray-400 mb-8 text-sm leading-relaxed">
            Our support team is made up of security professionals who understand your needs. We typically respond within 4 hours.
          </p>
          <div className="flex justify-center gap-4 flex-wrap">
            <Link to="/register" className="btn-primary px-6 py-3">
              Get Started <ArrowRight size={16} />
            </Link>
            <a href="mailto:support@cypher.io" className="btn-secondary px-6 py-3">
              Contact Support
            </a>
          </div>
        </div>
        </ScrollReveal>
      </section>
    </PublicLayout>
  );
}
