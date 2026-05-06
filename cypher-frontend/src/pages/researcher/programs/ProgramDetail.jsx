import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi, applicationsApi } from '../../../api';
import { EmptyState, StatusBadge } from '../../../components/common';
import { PremiumShimmer } from '../../../components/PremiumUI';
import {
    Shield, CheckCircle, ShieldAlert, Loader2, Mail, Lock, Globe,
    Code2, Smartphone, Wifi, Cloud, Database, Bug, Tag, Calendar,
    Users, AlertTriangle, FileText, ChevronLeft, Zap, X,
    ShieldCheck, BookOpen, Clock, ArrowRight, Search
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuthStore } from '../../../store/authStore';
import { motion } from 'framer-motion';
import {
    fadeUp, fadeIn, slideRight,
    staggerContainer, staggerItem, viewportOnce,
} from '../../../utils/motionVariants';

/* ─── Constants ────────────────────────────────────────────────────────────── */
const PROGRAM_TYPE_ICONS = {
    WEB:     { icon: Globe,      label: 'Web Application', color: 'text-sky-400',    bg: 'bg-sky-500/10',    border: 'border-sky-500/20'    },
    API:     { icon: Code2,      label: 'API / Backend',   color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
    MOBILE:  { icon: Smartphone, label: 'Mobile App',      color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/20' },
    NETWORK: { icon: Wifi,       label: 'Network / Infra', color: 'text-amber-400',  bg: 'bg-amber-500/10',  border: 'border-amber-500/20'  },
    CLOUD:   { icon: Cloud,      label: 'Cloud Services',  color: 'text-cyan-400',   bg: 'bg-cyan-500/10',   border: 'border-cyan-500/20'   },
    OTHER:   { icon: Bug,        label: 'Other',           color: 'text-gray-400',   bg: 'bg-gray-500/10',   border: 'border-gray-500/20'   },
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

function fmt(n) { return n != null ? `$${Number(n).toLocaleString()}` : '—'; }
function formatDate(d) {
    if (!d) return null;
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

/* ─── Invitation Panel ─────────────────────────────────────────────────────── */
function InvitationsPanel({ programId }) {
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
            variants={fadeUp}
            initial="hidden"
            animate="visible"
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
                    type="email"
                    value={email}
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
                        <div key={inv.invitation_id} className="flex items-center justify-between py-2 px-3 rounded-xl bg-white/3 border border-white/8">
                            <span className="text-gray-300 font-mono text-xs">{inv.invited_email}</span>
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
    const [query, setQuery] = useState('');
    const [result, setResult] = useState(null);

    const checkScope = () => {
        if (!query.trim()) {
            setResult(null);
            return;
        }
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
            if (isMatch(s.asset_identifier, q)) {
                setResult({ status: 'OUT_OF_SCOPE', matchedAsset: s.asset_identifier });
                return;
            }
        }
        for (const s of inScope) {
            if (isMatch(s.asset_identifier, q)) {
                setResult({ status: 'IN_SCOPE', matchedAsset: s.asset_identifier });
                return;
            }
        }
        setResult({ status: 'UNKNOWN', matchedAsset: null });
    };

    return (
        <div className="mt-6 p-4 rounded-xl bg-black/20 border border-white/5 space-y-4">
            <h3 className="text-xs font-semibold text-white flex items-center gap-2 uppercase tracking-widest">
                <Search size={14} className="text-violet-400" /> Test an Asset
            </h3>
            <p className="text-xs text-gray-400">
                Not sure if an endpoint is in scope? Enter it below to check against the program's rules.
            </p>
            <div className="flex gap-2">
                <input 
                    type="text" 
                    placeholder="e.g. api.target.com"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && checkScope()}
                    className="input flex-1 text-sm bg-white/5 border-white/10"
                />
                <button onClick={checkScope} className="px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 border border-violet-500/20 transition-all">
                    Check
                </button>
            </div>
            {result && (
                <div className={`p-3 rounded-lg flex items-start gap-2 text-sm border ${
                    result.status === 'IN_SCOPE' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' :
                    result.status === 'OUT_OF_SCOPE' ? 'bg-red-500/10 border-red-500/20 text-red-300' :
                    'bg-gray-500/10 border-gray-500/20 text-gray-300'
                }`}>
                    {result.status === 'IN_SCOPE' && <CheckCircle size={16} className="mt-0.5 text-emerald-400 shrink-0" />}
                    {result.status === 'OUT_OF_SCOPE' && <X size={16} className="mt-0.5 text-red-400 shrink-0" />}
                    {result.status === 'UNKNOWN' && <AlertTriangle size={16} className="mt-0.5 text-gray-400 shrink-0" />}
                    
                    <div>
                        <div className="font-semibold text-xs uppercase tracking-widest mb-1">
                            {result.status === 'IN_SCOPE' ? 'In Scope' : result.status === 'OUT_OF_SCOPE' ? 'Out of Scope' : 'Not Found in Scope'}
                        </div>
                        {result.matchedAsset && (
                            <div className="text-xs opacity-80 font-mono">Matched rule: {result.matchedAsset}</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

/* ─── Section wrapper for scroll reveal ───────────────────────────────────── */
function Section({ children, delay = 0 }) {
    return (
        <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={viewportOnce}
            transition={{ delay }}
        >
            {children}
        </motion.div>
    );
}

/* ─── Main ─────────────────────────────────────────────────────────────────── */
export default function ProgramDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [isApplying, setIsApplying] = useState(false);
    const [coverLetter, setCoverLetter] = useState('');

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
        staleTime: 60_000,
        retry: false,
    });

    if (isLoading) {
        return (
            <div className="space-y-6 max-w-5xl mx-auto pb-16">
                <PremiumShimmer className="h-8 w-48 rounded-xl" />
                <PremiumShimmer className="h-72 rounded-[32px]" />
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

    const handleApply = async (e) => {
        e.preventDefault();
        if (user?.user_type !== 'RESEARCHER') {
            toast.error('Only researchers can apply to programs');
            return;
        }
        try {
            setIsApplying(true);
            await applicationsApi.apply(id, { cover_letter: coverLetter });
            toast.success('Application submitted successfully!');
            navigate('/researcher/applications');
        } catch (err) {
            toast.error(err.userMessage || err.response?.data?.detail || 'Failed to submit application');
        } finally {
            setIsApplying(false);
        }
    };

    const typeInfo = PROGRAM_TYPE_ICONS[program.program_type] || PROGRAM_TYPE_ICONS.OTHER;
    const TypeIcon = typeInfo.icon;
    const rc       = program.reward_config;
    const inScope  = scopes.filter(s => s.is_in_scope);
    const outScope = scopes.filter(s => !s.is_in_scope);
    const hasScope = scopes.length > 0;
    const tags     = program.tags || [];
    const critMax  = rc?.critical?.[1] ?? 0;

    return (
        <div className="max-w-5xl mx-auto pb-16 space-y-5">

            {/* ── Back ─────────────────────────────────────────────────── */}
            <motion.button
                onClick={() => navigate(-1)}
                variants={fadeIn}
                initial="hidden"
                animate="visible"
                className="group flex items-center gap-1.5 text-sm text-gray-500 hover:text-white transition-colors"
            >
                <ChevronLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
                Back to Programs
            </motion.button>

            {/* ── Hero ─────────────────────────────────────────────────── */}
            <motion.div
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                className="relative rounded-[28px] p-7 sm:p-10 overflow-hidden"
                style={{ background: '#0b0d14', border: '1px solid rgba(255,255,255,0.08)' }}
            >
                <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/8 blur-[100px] pointer-events-none" />
                <div className={`absolute bottom-0 left-0 w-56 h-56 ${typeInfo.bg} blur-[90px] pointer-events-none opacity-35`} />

                <div className="relative z-10 flex flex-col sm:flex-row sm:items-start gap-6">
                    {/* Type icon */}
                    <div className={`h-14 w-14 rounded-2xl flex items-center justify-center shrink-0 border-2 shadow-lg ${typeInfo.bg} ${typeInfo.border}`}>
                        <TypeIcon size={26} className={typeInfo.color} />
                    </div>

                    <div className="flex-1 min-w-0">
                        {/* Badges */}
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                            <span className={`text-xs font-medium px-3 py-1 rounded-full border ${typeInfo.bg} ${typeInfo.border} ${typeInfo.color}`}>
                                {typeInfo.label}
                            </span>
                            <span className={`text-xs font-medium px-3 py-1 rounded-full border flex items-center gap-1 ${
                                program.visibility === 'PUBLIC'
                                    ? 'bg-emerald-500/15 border-emerald-500/25 text-emerald-300'
                                    : 'bg-amber-500/15 border-amber-500/25 text-amber-300'
                            }`}>
                                {program.visibility === 'PUBLIC'
                                    ? <><Globe size={10} /> Public</>
                                    : <><Lock size={10} /> Private</>
                                }
                            </span>
                            <StatusBadge status={program.status} />
                        </div>

                        {/* Title */}
                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight leading-tight mb-3">
                            {program.title}
                        </h1>

                        {/* Tags */}
                        {tags.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-3">
                                {tags.map((t, i) => (
                                    <span key={i} className="flex items-center gap-1.5 bg-indigo-500/15 border border-indigo-500/25 text-indigo-300 text-xs font-medium px-3 py-1 rounded-lg">
                                        <Tag size={10} />{t}
                                    </span>
                                ))}
                            </div>
                        )}

                        {/* Meta row */}
                        <div className="flex flex-wrap gap-x-6 gap-y-2.5 mt-5">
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
                            {program.setting?.reward_range && (
                                <div className="flex items-center gap-1.5 text-xs text-indigo-300 bg-indigo-500/10 px-3 py-1 rounded-lg border border-indigo-500/20">
                                    <Zap size={13} className="text-indigo-400" /> {program.setting.reward_range}
                                </div>
                            )}
                            {program.vpn_enabled && (
                                <div className="flex items-center gap-1.5 text-xs text-amber-300 bg-amber-500/10 px-3 py-1 rounded-lg border border-amber-500/20">
                                    <ShieldCheck size={13} className="text-amber-400" />
                                    VPN access required - {program.vpn_mode === 'CYPHER_MANAGED' ? 'Cypher-managed WireGuard' : 'Organization credentials'}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Description */}
                {program.description && (
                    <div className="relative z-10 mt-8 pt-7 border-t border-white/8">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                            <BookOpen size={13} /> Program Overview
                        </p>
                        <p className="text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">{program.description}</p>
                    </div>
                )}
            </motion.div>

            {/* ── Main grid ────────────────────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                {/* ── Left (2 cols) ─────────────────────────────────── */}
                <div className="lg:col-span-2 space-y-5">

                    {/* Bounty Rewards */}
                    <Section>
                        <div
                            className="rounded-2xl p-6 sm:p-7"
                            style={{ background: '#0b0d14', border: '1px solid rgba(255,255,255,0.08)' }}
                        >
                            <h2 className="text-sm font-semibold text-white mb-5 flex items-center gap-2">
                                <ShieldAlert size={15} className="text-amber-400" /> Bounty Rewards (USD)
                            </h2>

                            {rc ? (
                                <div className="space-y-5">
                                    {/* Tier cards */}
                                    <motion.div
                                        className="grid grid-cols-2 sm:grid-cols-4 gap-3"
                                        variants={staggerContainer}
                                        initial="hidden"
                                        whileInView="visible"
                                        viewport={viewportOnce}
                                    >
                                        {TIERS.map(({ key, label, color, bg, border }) => {
                                            const min = rc[key]?.[0];
                                            const max = rc[key]?.[1];
                                            if (min == null && max == null) return null;
                                            return (
                                                <motion.div
                                                    key={key}
                                                    variants={staggerItem}
                                                    className={`p-4 rounded-xl border text-center ${bg} ${border}`}
                                                >
                                                    <div className={`text-xs font-semibold uppercase tracking-wider mb-2 ${color}`}>{label}</div>
                                                    <div className="text-lg font-bold text-white">{fmt(min)}</div>
                                                    <div className="text-xs text-gray-500 mt-0.5">to {fmt(max)}</div>
                                                </motion.div>
                                            );
                                        })}
                                    </motion.div>

                                    {/* Visual bar chart */}
                                    {critMax > 0 && (
                                        <div
                                            className="p-5 rounded-xl space-y-3"
                                            style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}
                                        >
                                            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-4">Reward Structure</p>
                                            {TIERS.map(({ key, label, color, bar }) => {
                                                const max = Number(rc[key]?.[1] ?? 0);
                                                const pct = critMax > 0 ? Math.round((max / critMax) * 100) : 0;
                                                return (
                                                    <div key={key} className="flex items-center gap-4">
                                                        <span className={`text-xs font-medium w-14 shrink-0 ${color}`}>{label}</span>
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
                            ) : (
                                <p className="text-sm text-gray-500">Reward configuration not yet published.</p>
                            )}
                        </div>
                    </Section>

                    {/* Vulnerability Scope */}
                    <Section delay={0.04}>
                        <div
                            className="rounded-2xl p-6 sm:p-7"
                            style={{ background: '#0b0d14', border: '1px solid rgba(255,255,255,0.08)' }}
                        >
                            <h2 className="text-sm font-semibold text-white mb-5 flex items-center gap-2">
                                <CheckCircle size={15} className="text-emerald-400" /> Vulnerability Scope
                            </h2>

                            {isScopeLoading ? (
                                <div className="space-y-3">
                                    {Array(2).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-14 rounded-xl" />)}
                                </div>
                            ) : !hasScope ? (
                                <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/5 border border-amber-500/15">
                                    <AlertTriangle size={14} className="text-amber-400 shrink-0 mt-0.5" />
                                    <p className="text-sm text-amber-300/80 leading-relaxed">
                                        Detailed scope is available after your application is approved and NDA is signed.
                                    </p>
                                </div>
                            ) : (
                                <motion.div
                                    className="space-y-5"
                                    variants={staggerContainer}
                                    initial="hidden"
                                    whileInView="visible"
                                    viewport={viewportOnce}
                                >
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
                                                    <motion.div
                                                        key={i}
                                                        variants={staggerItem}
                                                        className="flex items-center gap-3 p-3.5 rounded-xl group hover:border-emerald-500/25 transition-all"
                                                        style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.12)' }}
                                                    >
                                                        <div className="w-8 h-8 rounded-lg bg-emerald-500/12 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                                                            <AssetIcon size={14} />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="text-sm font-mono font-medium text-white truncate">{s.asset_identifier}</div>
                                                            {noteText && <div className="text-xs text-gray-500 truncate mt-0.5">{noteText}</div>}
                                                        </div>
                                                        <span className="text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/18 px-2.5 py-0.5 rounded-full shrink-0">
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
                                                <motion.div
                                                    key={i}
                                                    variants={staggerItem}
                                                    className="flex items-center gap-3 p-3.5 rounded-xl"
                                                    style={{ background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.12)' }}
                                                >
                                                    <div className="w-8 h-8 rounded-lg bg-red-500/12 border border-red-500/20 flex items-center justify-center text-red-400 shrink-0">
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
                    {(program.setting?.disclosure_policy || program.setting?.testing_limitation || program.setting?.safe_harbor != null) && (
                        <Section delay={0.06}>
                            <div
                                className="rounded-2xl p-6 sm:p-7 space-y-5"
                                style={{ background: '#0b0d14', border: '1px solid rgba(255,255,255,0.08)' }}
                            >
                                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                                    <FileText size={15} className="text-violet-400" /> Program Policies
                                </h2>

                                {/* Policy chips */}
                                <motion.div
                                    className="flex flex-wrap gap-2"
                                    variants={staggerContainer}
                                    initial="hidden"
                                    whileInView="visible"
                                    viewport={viewportOnce}
                                >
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
                                        <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap rounded-xl p-4" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                            {program.setting.disclosure_policy}
                                        </p>
                                    </div>
                                )}

                                {program.setting?.testing_limitation && (
                                    <div>
                                        <p className="text-xs font-medium text-red-400/70 uppercase tracking-wider mb-2">Testing Limitations</p>
                                        <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap rounded-xl p-4" style={{ background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.10)' }}>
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

                    {/* Apply card */}
                    {user?.user_type === 'RESEARCHER' && (
                        <motion.div
                            variants={slideRight}
                            initial="hidden"
                            animate="visible"
                            className="relative rounded-2xl p-5 sticky top-6 overflow-hidden"
                            style={{
                                background: '#0b0d14',
                                border: '1px solid rgba(99,102,241,0.22)',
                                boxShadow: '0 0 40px rgba(99,102,241,0.04)',
                            }}
                        >
                            <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-500/5 blur-[70px] pointer-events-none" />

                            <div className="relative z-10">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="h-10 w-10 rounded-xl bg-indigo-500/12 border border-indigo-500/22 flex items-center justify-center text-indigo-400">
                                        <Shield size={18} />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-semibold text-white">Apply to Test</h3>
                                        <p className="text-xs text-indigo-400/60 mt-0.5">Submit your application</p>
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
                                            value={coverLetter}
                                            onChange={e => setCoverLetter(e.target.value)}
                                            rows={6}
                                            className="input w-full resize-none text-sm leading-relaxed"
                                            placeholder={"Briefly describe your experience and why you want to test this program...\n\nExample:\n- 3 years web application pentesting\n- CVE-2024-XXXX discoverer"}
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isApplying}
                                        className="btn btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50 group"
                                    >
                                        {isApplying
                                            ? <><Loader2 className="animate-spin" size={14} /> Submitting…</>
                                            : <><Shield size={14} /> Submit Application <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" /></>
                                        }
                                    </button>
                                </form>
                            </div>
                        </motion.div>
                    )}

                    {/* Org invitations */}
                    {user?.user_type === 'ORG_MEMBER' && program.visibility === 'PRIVATE' && (
                        <InvitationsPanel programId={id} />
                    )}

                    {/* Program Info */}
                    <motion.div
                        variants={fadeUp}
                        initial="hidden"
                        animate="visible"
                        transition={{ delay: 0.12 }}
                        className="rounded-2xl p-5"
                        style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}
                    >
                        <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-4">Program Info</h3>
                        {[
                            { label: 'Type',       value: typeInfo.label },
                            { label: 'Status',     value: program.status },
                            { label: 'Visibility', value: program.visibility },
                            { label: 'Started',    value: formatDate(program.start_date) || 'Immediate' },
                            { label: 'Ends',       value: formatDate(program.end_date)   || 'No expiry'  },
                        ].map(({ label, value }) => value && (
                            <div key={label} className="flex justify-between items-center py-2.5 border-b border-white/5 last:border-0">
                                <span className="text-xs font-medium text-gray-500">{label}</span>
                                <span className="text-xs text-gray-300">{value}</span>
                            </div>
                        ))}
                    </motion.div>
                </div>
            </div>

            {/* B7: Hall of Fame */}
            {hallOfFame.length > 0 && (
                <motion.div variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.2 }}
                    className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6">
                    <h2 className="text-sm font-semibold text-white mb-5 flex items-center gap-2">
                        🏆 Hall of Fame
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {hallOfFame.map((r, idx) => (
                            <div key={r.researcher_id || idx} className="flex flex-col items-center gap-2 p-4 bg-white/[0.02] border border-white/5 rounded-2xl text-center">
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
