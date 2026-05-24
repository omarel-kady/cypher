import { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi, applicationsApi } from '../../../api';
import { EmptyState, StatusBadge } from '../../../components/common';
import { PremiumShimmer } from '../../../components/PremiumUI';
import {
    Shield, CheckCircle, ShieldAlert, Loader2, Mail, Lock, Globe,
    Code2, Smartphone, Wifi, Cloud, Database, Bug, Tag, Calendar,
    Users, AlertTriangle, FileText, ChevronLeft, Zap, X,
    ShieldCheck, BookOpen, Clock, ArrowRight, Search, Building2,
    Trophy, Star, Target, Pencil, CheckSquare, Eye, TrendingUp,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { formatMoney } from '../../../utils/money';
import { useAuthStore } from '../../../store/authStore';
import { useThemeStore } from '../../../store/themeStore';
import { motion, AnimatePresence } from 'framer-motion';
import {
    fadeUp, fadeIn, slideRight,
    staggerContainer, staggerItem, viewportOnce,
} from '../../../utils/motionVariants';

/* ─── Constants ─────────────────────────────────────────────────────────────── */
const PROGRAM_TYPE_ICONS = {
    WEB:     { icon: Globe,      label: 'Web Application', color: 'text-sky-400',    bg: 'bg-sky-500/10',    border: 'border-sky-500/20',    glow: 'rgba(56,189,248,0.12)'    },
    API:     { icon: Code2,      label: 'API / Backend',   color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20', glow: 'rgba(99,102,241,0.12)'    },
    MOBILE:  { icon: Smartphone, label: 'Mobile App',      color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/20', glow: 'rgba(167,139,250,0.12)'   },
    NETWORK: { icon: Wifi,       label: 'Network / Infra', color: 'text-amber-400',  bg: 'bg-amber-500/10',  border: 'border-amber-500/20',  glow: 'rgba(251,191,36,0.12)'    },
    CLOUD:   { icon: Cloud,      label: 'Cloud Services',  color: 'text-cyan-400',   bg: 'bg-cyan-500/10',   border: 'border-cyan-500/20',   glow: 'rgba(34,211,238,0.12)'    },
    OTHER:   { icon: Bug,        label: 'Other',           color: 'text-gray-400',   bg: 'bg-gray-500/10',   border: 'border-gray-500/20',   glow: 'rgba(148,163,184,0.08)'   },
};

const PROGRAM_TYPE_ICONS_LIGHT = {
    WEB:     { icon: Globe,      label: 'Web Application', color: 'text-sky-700',    bg: 'bg-sky-600/10',    border: 'border-sky-600/20',    glow: 'rgba(2,132,199,0.08)'    },
    API:     { icon: Code2,      label: 'API / Backend',   color: 'text-indigo-700', bg: 'bg-indigo-600/10', border: 'border-indigo-600/20', glow: 'rgba(79,70,229,0.08)'    },
    MOBILE:  { icon: Smartphone, label: 'Mobile App',      color: 'text-violet-700', bg: 'bg-violet-600/10', border: 'border-violet-600/20', glow: 'rgba(124,58,237,0.08)'   },
    NETWORK: { icon: Wifi,       label: 'Network / Infra', color: 'text-amber-700',  bg: 'bg-amber-600/10',  border: 'border-amber-600/20',  glow: 'rgba(217,119,6,0.08)'    },
    CLOUD:   { icon: Cloud,      label: 'Cloud Services',  color: 'text-cyan-700',   bg: 'bg-cyan-600/10',   border: 'border-cyan-600/20',   glow: 'rgba(8,145,178,0.08)'    },
    OTHER:   { icon: Bug,        label: 'Other',           color: 'text-gray-700',   bg: 'bg-gray-600/10',   border: 'border-gray-600/20',   glow: 'rgba(71,85,105,0.08)'   },
};

const ASSET_TYPE_ICONS = {
    URL: Globe, WILDCARD: Globe, API: Code2, MOBILE: Smartphone,
    IP: Wifi, CLOUD: Cloud, SOURCE: Database, OTHER: Bug,
};

const TIERS = [
    { key: 'low',      label: 'Low',      color: 'text-sky-400',    bg: 'bg-sky-500/10',    border: 'border-sky-500/20',    bar: 'bg-sky-500'    },
    { key: 'medium',   label: 'Medium',   color: 'text-amber-400',  bg: 'bg-amber-500/10',  border: 'border-amber-500/20',  bar: 'bg-amber-500'  },
    { key: 'high',     label: 'High',     color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20', bar: 'bg-orange-500' },
    { key: 'critical', label: 'Critical', color: 'text-red-400',    bg: 'bg-red-500/10',    border: 'border-red-500/20',    bar: 'bg-red-500'    },
];

const APP_STATUS_CONFIG = {
    PENDING:  { color: 'amber',   label: 'Under Review',    icon: Clock,        desc: 'Your application is being reviewed by the organization.' },
    SELECTED: { color: 'indigo',  label: 'Selected',        icon: Star,         desc: 'Congratulations! Sign the NDA to activate your access.' },
    ACTIVE:   { color: 'emerald', label: 'Active Researcher', icon: ShieldCheck, desc: 'You are an approved researcher on this program.' },
    REJECTED: { color: 'red',     label: 'Not Accepted',    icon: X,            desc: 'Your application was not accepted for this program.' },
    WITHDRAWN:{ color: 'gray',    label: 'Withdrawn',       icon: X,            desc: 'You withdrew your application.' },
};

function fmt(n) { return n != null ? formatMoney(Number(n)) : '—'; }
function isNonZero(v) { return v != null && Number(v) > 0; }
function formatDate(d) {
    if (!d) return null;
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

/* ─── Invitation Panel ─────────────────────────────────────────────────────── */
function InvitationsPanel({ programId }) {
    const { theme } = useThemeStore();
    const isLight = theme === 'light';
    const [email, setEmail] = useState('');
    const [isSending, setIsSending] = useState(false);
    const queryClient = useQueryClient();

    const { data: invitations = [] } = useQuery({
        queryKey: ['programInvitations', programId],
        queryFn: async () => (await programsApi.listInvitations(programId)).data,
    });

    const handleSend = async () => {
        if (!email.trim()) return;
        try {
            setIsSending(true);
            await programsApi.sendInvitation(programId, { researcher_email: email });
            toast.success(`Invitation sent to ${email}`);
            setEmail('');
            queryClient.invalidateQueries({ queryKey: ['programInvitations', programId] });
        } catch (err) {
            toast.error(err.userMessage || 'Failed to send invitation');
        } finally {
            setIsSending(false);
        }
    };

    return (
        <motion.div
            variants={fadeUp} initial="hidden" animate="visible"
            className="rounded-2xl p-5 space-y-4"
            style={{ background: 'rgba(245,158,11,0.04)', border: '1px solid rgba(245,158,11,0.2)' }}
        >
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Lock size={14} className="text-amber-400" /> Private Invitations
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
                Invite researchers by email — they'll receive a notification to apply.
            </p>
            <div className="flex gap-2">
                <input
                    type="email" value={email}
                    onChange={e => setEmail(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSend()}
                    placeholder="researcher@example.com"
                    className="input flex-1 text-sm"
                />
                <button
                    onClick={handleSend}
                    disabled={isSending || !email.trim()}
                    className="btn btn-primary flex items-center gap-2 disabled:opacity-40"
                >
                    {isSending ? <Loader2 className="animate-spin" size={13} /> : <Mail size={13} />}
                    Invite
                </button>
            </div>
            {invitations.length > 0 && (
                <div className="space-y-2 pt-1">
                    {invitations.map(inv => (
                        <div key={inv.invitation_id} className={`flex items-center justify-between py-2 px-3 rounded-xl border ${isLight ? 'bg-black/5 border-black/10' : 'bg-white/3 border-white/8'}`}>
                            <span className={`font-mono text-xs ${isLight ? 'text-zinc-700' : 'text-gray-300'}`}>{inv.invited_email}</span>
                            <StatusBadge status={inv.status} />
                        </div>
                    ))}
                </div>
            )}
        </motion.div>
    );
}

/* ─── Scope Validator Widget ─────────────────────────────────────────────── */
function ScopeValidator({ inScope, outScope }) {
    const { theme } = useThemeStore();
    const isLight = theme === 'light';
    const [query, setQuery] = useState('');
    const [result, setResult] = useState(null);

    const checkScope = () => {
        if (!query.trim()) { setResult(null); return; }
        const q = query.trim().toLowerCase();
        const isMatch = (assetId, queryStr) => {
            if (!assetId) return false;
            const a = assetId.toLowerCase();
            if (a.startsWith('*.')) {
                const domain = a.slice(2);
                return queryStr === domain || queryStr.endsWith('.' + domain);
            }
            return a === queryStr || queryStr.includes(a);
        };
        for (const s of outScope) {
            if (isMatch(s.asset_identifier, q)) { setResult({ status: 'OUT_OF_SCOPE', matchedAsset: s.asset_identifier }); return; }
        }
        for (const s of inScope) {
            if (isMatch(s.asset_identifier, q)) { setResult({ status: 'IN_SCOPE', matchedAsset: s.asset_identifier }); return; }
        }
        setResult({ status: 'UNKNOWN', matchedAsset: null });
    };

    return (
        <div className="mt-6 p-4 rounded-xl space-y-4" style={{ 
            background: isLight ? 'rgba(0,0,0,0.02)' : 'rgba(255,255,255,0.02)', 
            border: isLight ? '1px solid rgba(0,0,0,0.08)' : '1px solid rgba(255,255,255,0.05)' 
        }}>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Search size={14} className={isLight ? 'text-violet-600' : 'text-violet-400'} /> Test an Asset
            </h3>
            <div className="flex gap-2">
                <input
                    type="text" placeholder="e.g. api.target.com"
                    value={query} onChange={e => setQuery(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && checkScope()}
                    className="input flex-1 text-sm"
                />
                <button onClick={checkScope}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all ${
                        isLight 
                            ? 'bg-violet-600/10 text-violet-700 hover:bg-violet-600/20 border border-violet-600/20' 
                            : 'bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 border border-violet-500/20'
                    }`}>
                    Check
                </button>
            </div>
            <AnimatePresence mode="wait">
                {result && (
                    <motion.div
                        key={result.status}
                        initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className={`p-3 rounded-lg flex items-start gap-2 text-sm border ${
                            result.status === 'IN_SCOPE'     ? (isLight ? 'bg-emerald-600/10 border-emerald-600/20 text-emerald-800' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300') :
                            result.status === 'OUT_OF_SCOPE' ? (isLight ? 'bg-red-600/10     border-red-600/20     text-red-800'     : 'bg-red-500/10     border-red-500/20     text-red-300')     :
                                                               (isLight ? 'bg-gray-600/10    border-gray-600/20    text-gray-800'    : 'bg-gray-500/10    border-gray-500/20    text-gray-300')
                        }`}
                    >
                        {result.status === 'IN_SCOPE'     && <CheckCircle   size={16} className={`mt-0.5 shrink-0 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />}
                        {result.status === 'OUT_OF_SCOPE' && <X             size={16} className={`mt-0.5 shrink-0 ${isLight ? 'text-red-600' : 'text-red-400'}`} />}
                        {result.status === 'UNKNOWN'      && <AlertTriangle size={16} className={`mt-0.5 shrink-0 ${isLight ? 'text-gray-600' : 'text-gray-400'}`} />}
                        <div>
                            <div className="font-semibold text-xs uppercase tracking-widest mb-1">
                                {result.status === 'IN_SCOPE' ? 'In Scope' : result.status === 'OUT_OF_SCOPE' ? 'Out of Scope' : 'Not Found in Scope'}
                            </div>
                            {result.matchedAsset && <div className="text-xs opacity-80 font-mono">Matched: {result.matchedAsset}</div>}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

/* ─── Apply / Status Sidebar Card ───────────────────────────────────────────── */
function ApplyCard({ programId, myApp, onApplySuccess }) {
    const { theme } = useThemeStore();
    const isLight = theme === 'light';
    const navigate = useNavigate();
    const [coverLetter, setCoverLetter] = useState('');
    const [isApplying, setIsApplying] = useState(false);

    const containsBlockedContactInfo = (value) => {
        const text = String(value || '');
        const patterns = [
            /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
            /(?:\+?\d[\d\s().-]{7,}\d)/,
            /\b(?:whatsapp|telegram|signal|discord|skype|gmail|outlook|hotmail|protonmail)\b/i,
            /\b(?:contact me|email me|message me|dm me|reach me|call me|text me)\b/i,
        ];
        return patterns.some((pattern) => pattern.test(text));
    };

    const handleApply = async (e) => {
        e.preventDefault();
        if (containsBlockedContactInfo(coverLetter)) {
            toast.error('Do not include email, phone number, or external contact details in your cover letter. Keep all coordination inside Cypher.');
            return;
        }
        try {
            setIsApplying(true);
            await applicationsApi.apply(programId, { cover_letter: coverLetter });
            toast.success('Application submitted!');
            onApplySuccess();
        } catch (err) {
            toast.error(err.userMessage || err.response?.data?.detail || 'Failed to submit application');
        } finally {
            setIsApplying(false);
        }
    };

    /* ── ACTIVE state ── */
    if (myApp?.status === 'ACTIVE') {
        return (
            <motion.div variants={slideRight} initial="hidden" animate="visible"
                className="rounded-2xl p-5"
                style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.25)' }}
            >
                <div className="text-center py-3 space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center">
                        <ShieldCheck size={22} className="text-emerald-400" />
                    </div>
                    <div>
                        <p className={`text-sm font-semibold ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>Approved Researcher</p>
                        <p className="text-xs text-gray-400 mt-1">You have active access to test this program.</p>
                    </div>
                    <button
                        onClick={() => navigate('/researcher/submit-report', { state: { programId } })}
                        className="btn btn-primary w-full flex items-center justify-center gap-2 mt-2"
                    >
                        <Bug size={14} /> Submit Bug Report
                    </button>
                    <button
                        onClick={() => navigate('/researcher/applications')}
                        className="btn btn-secondary w-full flex items-center justify-center gap-2 text-xs"
                    >
                        View My Application
                    </button>
                </div>
            </motion.div>
        );
    }

    /* ── SELECTED state (NDA pending) ── */
    if (myApp?.status === 'SELECTED') {
        return (
            <motion.div variants={slideRight} initial="hidden" animate="visible"
                className="rounded-2xl p-5"
                style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.28)' }}
            >
                <div className="text-center py-3 space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
                        <Star size={22} className="text-indigo-400" />
                    </div>
                    <div>
                        <p className={`text-sm font-semibold ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`}>You've Been Selected!</p>
                        <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                            Sign the NDA to activate your access and start testing.
                        </p>
                    </div>
                    <button
                        onClick={() => navigate('/researcher/applications')}
                        className="btn btn-primary w-full flex items-center justify-center gap-2"
                    >
                        <FileText size={14} /> Review &amp; Sign NDA <ArrowRight size={12} />
                    </button>
                </div>
            </motion.div>
        );
    }

    /* ── PENDING state ── */
    if (myApp?.status === 'PENDING') {
        return (
            <motion.div variants={slideRight} initial="hidden" animate="visible"
                className="rounded-2xl p-5"
                style={{ background: 'rgba(245,158,11,0.04)', border: '1px solid rgba(245,158,11,0.22)' }}
            >
                <div className="text-center py-3 space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center">
                        <Clock size={22} className="text-amber-400" />
                    </div>
                    <div>
                        <p className={`text-sm font-semibold ${isLight ? 'text-amber-700' : 'text-amber-300'}`}>Application Under Review</p>
                        <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                            The organization is reviewing your application. You'll be notified of their decision.
                        </p>
                    </div>
                    <div className={`flex items-center justify-center gap-2 py-2 px-4 rounded-xl ${isLight ? 'bg-amber-600/10 border border-amber-600/20' : 'bg-amber-500/8 border border-amber-500/15'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isLight ? 'bg-amber-600' : 'bg-amber-400'}`} />
                        <span className={`text-xs font-medium ${isLight ? 'text-amber-700' : 'text-amber-400'}`}>Pending Review</span>
                    </div>
                    <button
                        onClick={() => navigate('/researcher/applications')}
                        className="btn btn-secondary w-full flex items-center justify-center gap-2 text-xs"
                    >
                        <Eye size={13} /> View My Applications
                    </button>
                </div>
            </motion.div>
        );
    }

    /* ── REJECTED / WITHDRAWN — show "not accepted" ── */
    if (myApp?.status === 'REJECTED' || myApp?.status === 'WITHDRAWN') {
        return (
            <motion.div variants={slideRight} initial="hidden" animate="visible"
                className="rounded-2xl p-5"
                style={{ background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.18)' }}
            >
                <div className="text-center py-3 space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-red-500/15 border border-red-500/25 flex items-center justify-center">
                        <X size={22} className="text-red-400" />
                    </div>
                    <div>
                        <p className={`text-sm font-semibold ${isLight ? 'text-red-700' : 'text-red-300'}`}>Application Not Accepted</p>
                        <p className="text-xs text-gray-400 mt-1">This application was not approved.</p>
                    </div>
                </div>
            </motion.div>
        );
    }

    /* ── Default: not yet applied ── */
    return (
        <motion.div variants={slideRight} initial="hidden" animate="visible"
            className="rounded-2xl p-5 sticky top-6"
            style={{ 
                background: isLight ? '#ffffff' : '#0b0d14', 
                border: isLight ? '1px solid rgba(99,102,241,0.18)' : '1px solid rgba(99,102,241,0.22)' 
            }}
        >
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <div className="h-10 w-10 rounded-xl bg-indigo-500/12 border border-indigo-500/22 flex items-center justify-center text-indigo-400">
                        <Shield size={18} />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-white">Apply to Test</h3>
                        <p className={`text-xs mt-0.5 ${isLight ? 'text-indigo-600/70' : 'text-indigo-400/60'}`}>Submit your application</p>
                    </div>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed mb-5">
                    Submit an application to receive an NDA. Once signed, you'll be granted dedicated secure VPN access to test the in-scope assets.
                </p>
                <form onSubmit={handleApply} className="space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1.5">
                            Cover Letter <span className="text-gray-600">— optional</span>
                        </label>
                        <textarea
                            value={coverLetter} onChange={e => setCoverLetter(e.target.value)}
                            rows={5} className="input w-full resize-none text-sm leading-relaxed"
                            placeholder={"Briefly describe your experience...\n\nExample:\n- 3 years web application pentesting\n- CVE-2024-XXXX discoverer"}
                        />
                        <p className="mt-2 text-[11px] leading-5 text-gray-500">
                            Do not include email addresses, phone numbers, or external contact details. All coordination must stay inside Cypher.
                        </p>
                    </div>
                    <button type="submit" disabled={isApplying}
                        className="btn btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50 group">
                        {isApplying
                            ? <><Loader2 className="animate-spin" size={14} /> Submitting…</>
                            : <><Shield size={14} /> Submit Application <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" /></>
                        }
                    </button>
                </form>
            </div>
        </motion.div>
    );
}

/* ─── Section wrapper ────────────────────────────────────────────────────────── */
function Section({ children, delay = 0 }) {
    return (
        <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={viewportOnce} transition={{ delay }}>
            {children}
        </motion.div>
    );
}

/* ─── Main ──────────────────────────────────────────────────────────────────── */
export default function ProgramDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const { theme } = useThemeStore();
    const isLight = theme === 'light';

    /* ── Data fetching ── */
    const { data: program, isLoading } = useQuery({
        queryKey: ['program', id],
        queryFn: async () => (await programsApi.get(id)).data,
    });

    const { data: scopes = [], isLoading: isScopeLoading } = useQuery({
        queryKey: ['programScope', id],
        queryFn: async () => {
            try { return (await programsApi.getScope(id)).data || []; }
            catch { return []; }
        },
        retry: false,
    });

    const { data: hallOfFame = [] } = useQuery({
        queryKey: ['programHallOfFame', id],
        queryFn: () => programsApi.getHallOfFame(id).then(r => r.data || []),
        staleTime: 60_000, retry: false,
    });

    const { data: myApps = [] } = useQuery({
        queryKey: ['myApplications'],
        queryFn: async () => (await applicationsApi.myApplications()).data || [],
        enabled: user?.user_type === 'RESEARCHER',
        staleTime: 30_000,
    });

    const myApp = useMemo(
        () => Array.isArray(myApps) ? myApps.find(a => a.program_id === id) : undefined,
        [myApps, id]
    );

    /* ── Loading ── */
    if (isLoading) {
        return (
            <div className="space-y-6 max-w-5xl mx-auto pb-16">
                <PremiumShimmer className="h-8 w-48 rounded-xl" />
                <PremiumShimmer className="h-72 rounded-2xl" />
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <div className="lg:col-span-2 space-y-5">
                        <PremiumShimmer className="h-56 rounded-2xl" />
                        <PremiumShimmer className="h-48 rounded-2xl" />
                    </div>
                    <PremiumShimmer className="h-72 rounded-2xl" />
                </div>
            </div>
        );
    }

    if (!program) {
        return (
            <div className="max-w-5xl mx-auto">
                <EmptyState title="Program not found" description="This program does not exist or you don't have permission to view it." />
            </div>
        );
    }

    /* ── Derived values ── */
    const typeInfo = isLight
        ? (PROGRAM_TYPE_ICONS_LIGHT[program.program_type] || PROGRAM_TYPE_ICONS_LIGHT.OTHER)
        : (PROGRAM_TYPE_ICONS[program.program_type] || PROGRAM_TYPE_ICONS.OTHER);
    const TypeIcon = typeInfo.icon;
    const rc       = program.reward_config;
    const inScope  = scopes.filter(s => s.is_in_scope);
    const outScope = scopes.filter(s => !s.is_in_scope);
    const hasScope = scopes.length > 0;
    const tags     = program.tags || [];

    // Only non-zero tiers
    const activeTiers = rc ? TIERS.filter(({ key }) => isNonZero(rc[key]?.[0]) || isNonZero(rc[key]?.[1])) : [];
    const critMax = activeTiers.length > 0 ? Number(rc?.critical?.[1] ?? 0) : 0;
    const highestMax = rc ? Math.max(
        ...['low','medium','high','critical'].map(k => Number(rc[k]?.[1] ?? 0))
    ) : 0;
    const lowestNonZeroMin = rc ? (() => {
        const mins = ['low','medium','high','critical'].map(k => Number(rc[k]?.[0] ?? 0)).filter(n => n > 0);
        return mins.length > 0 ? Math.min(...mins) : 0;
    })() : 0;

    const isVDP = activeTiers.length === 0;
    const hasRewards = !!rc;
    const hasPolicies = program.setting?.disclosure_policy || program.setting?.testing_limitation || program.setting?.safe_harbor != null;

    const getTierColor = (key, isLightMode) => {
        if (isLightMode) {
            switch (key) {
                case 'low': return 'text-sky-700';
                case 'medium': return 'text-amber-700';
                case 'high': return 'text-orange-700';
                case 'critical': return 'text-red-700';
                default: return '';
            }
        } else {
            switch (key) {
                case 'low': return 'text-sky-400';
                case 'medium': return 'text-amber-400';
                case 'high': return 'text-orange-400';
                case 'critical': return 'text-red-400';
                default: return '';
            }
        }
    };

    return (
        <div className="max-w-5xl mx-auto pb-16 space-y-5">

            {/* ── Back ─────────────────────────────────────────────────── */}
            <motion.button
                onClick={() => navigate(-1)}
                variants={fadeIn} initial="hidden" animate="visible"
                className="group flex items-center gap-1.5 text-sm text-gray-500 hover:text-white transition-colors"
            >
                <ChevronLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
                Back to Programs
            </motion.button>

            {/* ── Hero ─────────────────────────────────────────────────── */}
            <motion.div
                variants={fadeUp} initial="hidden" animate="visible"
                className="relative rounded-[24px] p-6 sm:p-7 overflow-hidden"
                style={{ 
                    background: isLight ? '#ffffff' : '#0b0d14', 
                    border: isLight ? '1px solid rgba(94, 106, 210, 0.16)' : '1px solid rgba(255,255,255,0.08)' 
                }}
            >
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-start gap-6">
                    {/* Type icon */}
                    <div className={`h-16 w-16 rounded-2xl flex items-center justify-center shrink-0 border-2 shadow-xl ${typeInfo.bg} ${typeInfo.border}`}>
                        <TypeIcon size={28} className={typeInfo.color} />
                    </div>

                    <div className="flex-1 min-w-0">
                        {/* Badges row */}
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                            <span className={`text-xs font-medium px-3 py-1 rounded-full border ${typeInfo.bg} ${typeInfo.border} ${typeInfo.color}`}>
                                {typeInfo.label}
                            </span>
                            <span className={`text-xs font-medium px-3 py-1 rounded-full border flex items-center gap-1 ${
                                program.visibility === 'PUBLIC'
                                    ? 'bg-emerald-500/15 border-emerald-500/25 text-emerald-300'
                                    : 'bg-amber-500/15 border-amber-500/25 text-amber-300'
                            }`}>
                                {program.visibility === 'PUBLIC' ? <><Globe size={10} /> Public</> : <><Lock size={10} /> Private</>}
                            </span>
                            <StatusBadge status={program.status} />
                            {myApp && (
                                <span className={`text-xs font-medium px-3 py-1 rounded-full border flex items-center gap-1 ${
                                    myApp.status === 'ACTIVE'    ? 'bg-emerald-500/15 border-emerald-500/25 text-emerald-300' :
                                    myApp.status === 'PENDING'   ? 'bg-amber-500/15   border-amber-500/25   text-amber-300'   :
                                    myApp.status === 'SELECTED'  ? 'bg-indigo-500/15  border-indigo-500/25  text-indigo-300'  :
                                                                   'bg-red-500/15      border-red-500/25     text-red-300'
                                }`}>
                                    {myApp.status === 'ACTIVE'   && <ShieldCheck size={10} />}
                                    {myApp.status === 'PENDING'  && <Clock       size={10} />}
                                    {myApp.status === 'SELECTED' && <Star        size={10} />}
                                    {myApp.status === 'ACTIVE' ? 'Active Researcher' : myApp.status === 'SELECTED' ? 'NDA Pending' : myApp.status === 'PENDING' ? 'Applied' : 'Not Accepted'}
                                </span>
                            )}
                        </div>

                        {/* Title */}
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-[0.9] mb-4 uppercase"
                            style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                            {program.title}
                        </h1>

                        {/* Tags */}
                        {tags.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-3">
                                {tags.map((t, i) => (
                                    <button key={i}
                                        onClick={() => navigate('/researcher/programs', { state: { search: t } })}
                                        className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-lg transition-colors border ${
                                            isLight 
                                                ? 'bg-indigo-600/10 border-indigo-600/20 text-indigo-700 hover:bg-indigo-600/20' 
                                                : 'bg-indigo-500/15 border-indigo-500/25 text-indigo-300 hover:bg-indigo-500/25'
                                        }`}>
                                        <Tag size={10} />{t}
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Meta row */}
                        <div className="flex flex-wrap gap-x-5 gap-y-2.5 mt-5">
                            {program.start_date && (
                                <div className="flex items-center gap-1.5 text-xs text-gray-400">
                                    <Clock size={13} className="text-gray-500" /> Started {formatDate(program.start_date)}
                                </div>
                            )}
                            {program.end_date && (
                                <div className="flex items-center gap-1.5 text-xs text-gray-400">
                                    <Calendar size={13} className="text-gray-500" /> Ends {formatDate(program.end_date)}
                                </div>
                            )}
                            {/* Bounty badge */}
                            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border ${
                                isLight 
                                    ? 'text-indigo-700 bg-indigo-600/10 border-indigo-600/20' 
                                    : 'text-indigo-300 bg-indigo-500/10 border-indigo-500/20'
                            }`}>
                                <Zap size={14} className={isLight ? 'text-indigo-600' : 'text-indigo-400'} />
                                <span className="text-base tracking-tight" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                                    {isVDP
                                        ? 'VDP / Points Program'
                                        : `${formatMoney(lowestNonZeroMin)} – ${formatMoney(highestMax)}`
                                    }
                                </span>
                            </div>
                            {program.vpn_enabled && (
                                <div className={`flex items-center gap-1.5 text-xs px-3 py-1 rounded-lg border ${
                                    isLight 
                                        ? 'text-amber-700 bg-amber-600/10 border-amber-600/20' 
                                        : 'text-amber-300 bg-amber-500/10 border-amber-500/20'
                                }`}>
                                    <ShieldCheck size={13} className={isLight ? 'text-amber-600' : 'text-amber-400'} />
                                    VPN access required - {program.vpn_mode === 'CYPHER_MANAGED' ? 'Cypher-managed WireGuard' : 'Organization credentials'}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Description */}
                {program.description && (
                    <div className={`mt-6 pt-5 border-t ${isLight ? 'border-zinc-200' : 'border-white/8'}`}>
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                            <BookOpen size={13} /> Program Overview
                        </p>
                        <p className={`text-sm leading-relaxed whitespace-pre-wrap ${isLight ? 'text-zinc-800' : 'text-gray-200'}`}>{program.description}</p>
                    </div>
                )}
            </motion.div>

            {/* ── Main grid ────────────────────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                {/* ── Left (2 cols) ─────────────────────────────────── */}
                <div className="lg:col-span-2 space-y-5">

                    {/* Bounty Rewards */}
                    <Section>
                        <div className="rounded-2xl p-6 sm:p-7"
                            style={{ 
                                background: isLight ? '#ffffff' : '#0b0d14', 
                                border: isLight ? '1px solid rgba(94, 106, 210, 0.16)' : '1px solid rgba(255,255,255,0.08)' 
                            }}>
                            <h2 className="text-sm font-semibold text-white mb-5 flex items-center gap-2">
                                <ShieldAlert size={15} className="text-amber-400" /> Bounty Rewards (EGP)
                            </h2>

                            {!hasRewards ? (
                                <div className={`flex items-start gap-3 p-4 rounded-xl border ${isLight ? 'bg-black/2 border-black/5' : 'bg-white/[0.02] border-white/5'}`}>
                                    <AlertTriangle size={14} className="text-gray-500 shrink-0 mt-0.5" />
                                    <p className="text-sm text-gray-500">Reward configuration not yet published.</p>
                                </div>
                            ) : isVDP ? (
                                /* VDP / no bounty */
                                <div className="flex flex-col items-center justify-center py-8 space-y-3 rounded-xl"
                                    style={{ 
                                        background: isLight ? 'rgba(99,102,241,0.03)' : 'rgba(99,102,241,0.04)', 
                                        border: isLight ? '1px solid rgba(99,102,241,0.18)' : '1px solid rgba(99,102,241,0.12)' 
                                    }}>
                                    <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                                        <ShieldCheck size={22} className="text-indigo-400" />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-sm font-semibold text-white">Vulnerability Disclosure Program</p>
                                        <p className="text-xs text-gray-400 mt-1">This program offers recognition and credits instead of cash bounties.</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-5">
                                    {/* Tier cards — only non-zero tiers */}
                                    <motion.div
                                        className="grid grid-cols-2 sm:grid-cols-4 gap-3"
                                        variants={staggerContainer} initial="hidden" whileInView="visible" viewport={viewportOnce}
                                    >
                                        {activeTiers.map(({ key, label, color, bg, border }) => {
                                            const min = rc[key]?.[0];
                                            const max = rc[key]?.[1];
                                            const computedColor = getTierColor(key, isLight);
                                            return (
                                                <motion.div key={key} variants={staggerItem}
                                                    className={`p-4 rounded-xl border text-center ${bg} ${border}`}>
                                                    <div className={`text-xs font-semibold uppercase tracking-wider mb-2 ${computedColor}`}>{label}</div>
                                                    <div className="text-lg font-bold text-white">{fmt(min)}</div>
                                                    <div className="text-xs text-gray-500 mt-0.5">to {fmt(max)}</div>
                                                </motion.div>
                                            );
                                        })}
                                    </motion.div>

                                    {/* Visual bar chart — only when critical max > 0 */}
                                    {highestMax > 0 && (
                                        <div className="p-5 rounded-xl space-y-3"
                                            style={{ 
                                                background: isLight ? 'rgba(0,0,0,0.015)' : 'rgba(255,255,255,0.02)', 
                                                border: isLight ? '1px solid rgba(0,0,0,0.06)' : '1px solid rgba(255,255,255,0.06)' 
                                            }}>
                                            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-4">Reward Structure</p>
                                            {activeTiers.map(({ key, label, color, bar }) => {
                                                const max = Number(rc[key]?.[1] ?? 0);
                                                const pct = highestMax > 0 ? Math.round((max / highestMax) * 100) : 0;
                                                const computedColor = getTierColor(key, isLight);
                                                return (
                                                    <div key={key} className="flex items-center gap-4">
                                                        <span className={`text-xs font-medium w-14 shrink-0 ${computedColor}`}>{label}</span>
                                                        <div className="flex-1 h-4 bg-white/5 rounded-full overflow-hidden">
                                                            <motion.div
                                                                initial={{ width: 0 }}
                                                                whileInView={{ width: `${pct}%` }}
                                                                viewport={viewportOnce}
                                                                transition={{ duration: 0.9, ease: 'easeOut' }}
                                                                className={`h-full rounded-full ${bar}`}
                                                            />
                                                        </div>
                                                        <span className="text-xs font-mono text-gray-300 w-20 text-right shrink-0">
                                                            {max > 0 ? fmt(max) : '—'}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </Section>

                    {/* Vulnerability Scope */}
                    <Section delay={0.04}>
                        <div className="rounded-2xl p-6 sm:p-7"
                            style={{ 
                                background: isLight ? '#ffffff' : '#0b0d14', 
                                border: isLight ? '1px solid rgba(94, 106, 210, 0.16)' : '1px solid rgba(255,255,255,0.08)' 
                            }}>
                            <h2 className="text-sm font-semibold text-white mb-5 flex items-center gap-2">
                                <CheckCircle size={15} className="text-emerald-400" /> Vulnerability Scope
                            </h2>

                            {isScopeLoading ? (
                                <div className="space-y-3">
                                    {Array(2).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-14 rounded-xl" />)}
                                </div>
                            ) : !hasScope ? (
                                /* Locked scope — researcher not approved yet */
                                <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(245,158,11,0.18)' }}>
                                    <div className="flex flex-col items-center justify-center py-10 px-6 text-center space-y-4"
                                        style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.04), rgba(251,191,36,0.02))' }}>
                                        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                                            <Lock size={22} className="text-amber-400" />
                                        </div>
                                        <div>
                                            <p className={`text-sm font-semibold ${isLight ? 'text-amber-700' : 'text-amber-200'}`}>Scope Locked</p>
                                            <p className="text-xs text-gray-400 mt-2 leading-relaxed max-w-xs mx-auto">
                                                Full scope details are revealed after your application is approved and the NDA is signed.
                                            </p>
                                        </div>
                                        <div className="flex flex-col sm:flex-row gap-3 pt-1 w-full max-w-xs">
                                            <div className="flex-1 flex items-center gap-2 justify-center py-2.5 px-3 rounded-xl text-xs font-medium text-gray-400"
                                                style={{ 
                                                    background: isLight ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.03)', 
                                                    border: isLight ? '1px solid rgba(0,0,0,0.06)' : '1px solid rgba(255,255,255,0.06)' 
                                                }}>
                                                <CheckSquare size={12} className="text-amber-400" /> Apply
                                            </div>
                                            <div className="text-gray-600 hidden sm:flex items-center">→</div>
                                            <div className="flex-1 flex items-center gap-2 justify-center py-2.5 px-3 rounded-xl text-xs font-medium text-gray-400"
                                                style={{ 
                                                    background: isLight ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.03)', 
                                                    border: isLight ? '1px solid rgba(0,0,0,0.06)' : '1px solid rgba(255,255,255,0.06)' 
                                                }}>
                                                <FileText size={12} className="text-amber-400" /> Sign NDA
                                            </div>
                                            <div className="text-gray-600 hidden sm:flex items-center">→</div>
                                            <div className="flex-1 flex items-center gap-2 justify-center py-2.5 px-3 rounded-xl text-xs font-medium text-gray-400"
                                                style={{ 
                                                    background: isLight ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.03)', 
                                                    border: isLight ? '1px solid rgba(0,0,0,0.06)' : '1px solid rgba(255,255,255,0.06)' 
                                                }}>
                                                <Globe size={12} className="text-emerald-400" /> View Scope
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <motion.div className="space-y-5" variants={staggerContainer} initial="hidden" whileInView="visible" viewport={viewportOnce}>
                                    {inScope.length > 0 && (
                                        <div className="space-y-2">
                                            <p className="text-xs font-medium text-emerald-500 uppercase tracking-wider px-1 mb-2">
                                                In Scope ({inScope.length})
                                            </p>
                                            {inScope.map((s, i) => {
                                                const typeMatch = s.instruction_notes?.match(/^\[([A-Z]+)\]/);
                                                const assetType = typeMatch ? typeMatch[1] : 'OTHER';
                                                const AssetIcon = ASSET_TYPE_ICONS[assetType] ?? Shield;
                                                const noteText = s.instruction_notes?.replace(/^\[[A-Z]+\]\s?/, '') || '';
                                                return (
                                                    <motion.div key={i} variants={staggerItem}
                                                        className="flex items-center gap-3 p-3.5 rounded-xl group hover:border-emerald-500/25 transition-all"
                                                        style={{ 
                                                            background: isLight ? 'rgba(16,185,129,0.06)' : 'rgba(16,185,129,0.04)', 
                                                            border: isLight ? '1px solid rgba(16,185,129,0.2)' : '1px solid rgba(16,185,129,0.12)' 
                                                        }}>
                                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                                                            isLight ? 'bg-emerald-600/10 border-emerald-600/20 text-emerald-700' : 'bg-emerald-500/12 border-emerald-500/20 text-emerald-400'
                                                        }`}>
                                                            <AssetIcon size={14} />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="text-sm font-mono font-medium text-white truncate">{s.asset_identifier}</div>
                                                            {noteText && <div className="text-xs text-gray-500 truncate mt-0.5">{noteText}</div>}
                                                        </div>
                                                        <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full shrink-0 border ${
                                                            isLight ? 'text-emerald-700 bg-emerald-600/10 border-emerald-600/20' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/18'
                                                        }`}>
                                                            {assetType === 'OTHER' ? 'Asset' : assetType}
                                                        </span>
                                                    </motion.div>
                                                );
                                            })}
                                        </div>
                                    )}
                                    {outScope.length > 0 && (
                                        <div className="space-y-2">
                                            <p className="text-xs font-medium text-red-500 uppercase tracking-wider px-1 mb-2">
                                                Out of Scope ({outScope.length})
                                            </p>
                                            {outScope.map((s, i) => (
                                                <motion.div key={i} variants={staggerItem}
                                                    className="flex items-center gap-3 p-3.5 rounded-xl border"
                                                    style={{ 
                                                        background: isLight ? 'rgba(239,68,68,0.06)' : 'rgba(239,68,68,0.04)', 
                                                        border: isLight ? '1px solid rgba(239,68,68,0.2)' : '1px solid rgba(239,68,68,0.12)' 
                                                    }}>
                                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                                                        isLight ? 'bg-red-600/10 border-red-600/20 text-red-700' : 'bg-red-500/12 border-red-500/20 text-red-400'
                                                    }`}>
                                                        <X size={14} />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="text-sm font-mono font-medium text-white truncate">{s.asset_identifier}</div>
                                                        {s.instruction_notes && (
                                                            <div className="text-xs text-gray-500 truncate mt-0.5">
                                                                {s.instruction_notes.replace(/^\[[A-Z]+\]\s?/, '')}
                                                            </div>
                                                        )}
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </div>
                                    )}
                                </motion.div>
                            )}

                            {hasScope && <ScopeValidator inScope={inScope} outScope={outScope} />}
                        </div>
                    </Section>

                    {/* Policies */}
                    {hasPolicies && (
                        <Section delay={0.06}>
                            <div className="rounded-2xl p-6 sm:p-7 space-y-5"
                                style={{ 
                                    background: isLight ? '#ffffff' : '#0b0d14', 
                                    border: isLight ? '1px solid rgba(94, 106, 210, 0.16)' : '1px solid rgba(255,255,255,0.08)' 
                                }}>
                                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                                    <FileText size={15} className="text-violet-400" /> Program Policies
                                </h2>
                                <motion.div className="flex flex-wrap gap-2" variants={staggerContainer} initial="hidden" whileInView="visible" viewport={viewportOnce}>
                                    {program.setting?.safe_harbor && (
                                        <motion.div variants={staggerItem} className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                                            <ShieldCheck size={12} className="text-emerald-400" />
                                            <span className="text-xs font-medium text-emerald-400">Safe Harbor</span>
                                        </motion.div>
                                    )}
                                    {program.setting?.allow_duplicates && (
                                        <motion.div variants={staggerItem} className="flex items-center gap-2 px-3 py-1.5 bg-sky-500/10 border border-sky-500/20 rounded-xl">
                                            <CheckCircle size={12} className="text-sky-400" />
                                            <span className="text-xs font-medium text-sky-400">Duplicates Accepted</span>
                                        </motion.div>
                                    )}
                                    {program.setting?.allow_public_disclosure && (
                                        <motion.div variants={staggerItem} className="flex items-center gap-2 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                                            <Globe size={12} className="text-indigo-400" />
                                            <span className="text-xs font-medium text-indigo-400">Public Disclosure Allowed</span>
                                        </motion.div>
                                    )}
                                    {program.setting?.max_submissions_per_researcher && (
                                        <motion.div variants={staggerItem} className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                                            <Users size={12} className="text-amber-400" />
                                            <span className="text-xs font-medium text-amber-400">
                                                Max {program.setting.max_submissions_per_researcher} submissions
                                            </span>
                                        </motion.div>
                                    )}
                                </motion.div>
                                {program.setting?.disclosure_policy && (
                                    <div>
                                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Disclosure Policy</p>
                                        <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap rounded-xl p-4"
                                            style={{ 
                                                background: isLight ? 'rgba(0,0,0,0.02)' : 'rgba(255,255,255,0.02)', 
                                                border: isLight ? '1px solid rgba(0,0,0,0.06)' : '1px solid rgba(255,255,255,0.05)' 
                                            }}>
                                            {program.setting.disclosure_policy}
                                        </p>
                                    </div>
                                )}
                                {program.setting?.testing_limitation && (
                                    <div>
                                        <p className="text-xs font-medium text-red-400/70 uppercase tracking-wider mb-2">Testing Limitations</p>
                                        <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap rounded-xl p-4"
                                            style={{ background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.10)' }}>
                                            {program.setting.testing_limitation}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </Section>
                    )}
                </div>

                {/* ── Right sidebar ───────────────────────────────── */}
                <div className="space-y-4">

                    {/* Apply / Status card */}
                    {user?.user_type === 'RESEARCHER' && (
                        <ApplyCard
                            programId={id}
                            myApp={myApp}
                            onApplySuccess={() => queryClient.invalidateQueries({ queryKey: ['myApplications'] })}
                        />
                    )}

                    {/* Org invitations panel */}
                    {user?.user_type === 'ORG_MEMBER' && program.visibility === 'PRIVATE' && (
                        <InvitationsPanel programId={id} />
                    )}

                    {/* Program Info */}
                    <motion.div
                        variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.12 }}
                        className="rounded-2xl p-5"
                        style={{ 
                            background: isLight ? '#ffffff' : 'rgba(255,255,255,0.02)', 
                            border: isLight ? '1px solid rgba(94, 106, 210, 0.16)' : '1px solid rgba(255,255,255,0.06)' 
                        }}
                    >
                        <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-4">Program Info</h3>
                        {[
                            { label: 'Type',       value: typeInfo.label },
                            { label: 'Status',     value: program.status },
                            { label: 'Visibility', value: program.visibility },
                            { label: 'Started',    value: formatDate(program.start_date) || 'Immediate' },
                            { label: 'Ends',       value: formatDate(program.end_date)   || 'No expiry'  },
                            ...(program.setting?.sla_initial_response_days ? [{ label: 'Response SLA', value: `${program.setting.sla_initial_response_days}d` }] : []),
                            ...(program.setting?.sla_resolution_days ? [{ label: 'Resolution SLA', value: `${program.setting.sla_resolution_days}d` }] : []),
                        ].map(({ label, value }) => value && (
                            <div key={label} className={`flex justify-between items-center py-2.5 border-b last:border-0 ${isLight ? 'border-zinc-200' : 'border-white/5'}`}>
                                <span className="text-xs font-medium text-gray-500">{label}</span>
                                <span className="text-xs text-gray-300">{value}</span>
                            </div>
                        ))}
                    </motion.div>

                    {/* Researcher quick-guide (only for non-active researchers) */}
                    {user?.user_type === 'RESEARCHER' && (!myApp || myApp.status === 'REJECTED' || myApp.status === 'WITHDRAWN') && (
                        <motion.div
                            variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.2 }}
                            className="rounded-2xl p-5 space-y-3"
                            style={{ 
                                background: isLight ? 'rgba(99,102,241,0.05)' : 'rgba(99,102,241,0.03)', 
                                border: isLight ? '1px solid rgba(99,102,241,0.2)' : '1px solid rgba(99,102,241,0.12)' 
                            }}
                        >
                            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider">How It Works</h3>
                            {[
                                { num: '1', label: 'Apply', desc: 'Submit a short cover letter' },
                                { num: '2', label: 'Sign NDA', desc: 'Review and sign the NDA' },
                                { num: '3', label: 'Get VPN Access', desc: 'Secure tunnel to test assets' },
                                { num: '4', label: 'Report & Earn', desc: 'Submit bugs and get paid' },
                            ].map(({ num, label, desc }) => (
                                <div key={num} className="flex items-start gap-3">
                                    <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold shrink-0 mt-0.5 ${
                                        isLight ? 'bg-indigo-600/10 border border-indigo-600/20 text-indigo-700' : 'bg-indigo-500/20 border border-indigo-500/30 text-indigo-400'
                                    }`} style={{ fontSize: '10px' }}>{num}</div>
                                    <div>
                                        <p className="text-xs font-semibold text-white">{label}</p>
                                        <p className="text-xs text-gray-500">{desc}</p>
                                    </div>
                                </div>
                            ))}
                        </motion.div>
                    )}
                </div>
            </div>

            {/* Hall of Fame */}
            {hallOfFame.length > 0 && (
                <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.2 }}
                    className={`border rounded-[24px] p-6 ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0b0d14] border-white/10'}`}>
                    <h2 className="text-sm font-semibold text-white mb-5 flex items-center gap-2">
                        <Trophy size={15} className="text-yellow-400" /> Hall of Fame
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {hallOfFame.map((r, idx) => (
                            <div key={r.researcher_id || idx}
                                className={`flex flex-col items-center gap-2 p-4 rounded-2xl text-center hover:border-yellow-500/20 transition-colors border ${
                                    isLight ? 'bg-black/2 border-black/5' : 'bg-white/[0.02] border-white/5'
                                }`}>
                                <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/20 flex items-center justify-center text-indigo-300 font-semibold text-sm">
                                    {r.username?.[0]?.toUpperCase() || '?'}
                                </div>
                                <div className="text-xs font-medium text-white truncate w-full">@{r.username}</div>
                                {r.badge_tier && (
                                    <span className="text-xs font-medium text-yellow-400 bg-yellow-500/10 px-2 py-0.5 rounded-lg border border-yellow-500/20">
                                        {r.badge_tier}
                                    </span>
                                )}
                                <div className="text-xs text-zinc-500">{r.bugs_found_count || 0} bugs</div>
                            </div>
                        ))}
                    </div>
                </motion.div>
            )}
        </div>
    );
}
