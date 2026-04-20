import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi, applicationsApi } from '../../../api';
import { PageHeader, EmptyState, StatusBadge } from '../../../components/common';
import { PremiumCard, PremiumShimmer } from '../../../components/PremiumUI';
import {
    Shield, CheckCircle, ShieldAlert, Loader2, Mail, Lock, Globe,
    Code2, Smartphone, Wifi, Cloud, Database, Bug, Tag, Calendar,
    Users, AlertTriangle, FileText, ChevronLeft, Zap, X,
    ShieldCheck, BookOpen, Clock, ArrowRight
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuthStore } from '../../../store/authStore';
import { motion } from 'framer-motion';

/* ─── Constants ─────────────────────────────────────────────────────────────── */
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

/* ─── Invitation Panel (org view) ───────────────────────────────────────────── */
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
        <div className="bg-[#0b0d14] border border-amber-500/20 rounded-[24px] p-6 space-y-4">
            <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
                <Lock size={14} className="text-amber-400" /> Private Invitations
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">Invite researchers by email — they'll receive a notification to apply.</p>
            <div className="flex gap-3">
                <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSend()}
                    placeholder="researcher@example.com"
                    className="flex-1 bg-black/50 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-amber-400/50 placeholder:text-gray-600 transition-all font-medium"
                />
                <button onClick={handleSend} disabled={isSending || !email.trim()}
                    className="px-5 py-3 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 shadow-lg shadow-amber-600/20">
                    {isSending ? <Loader2 className="animate-spin" size={13} /> : <Mail size={13} />}
                    Invite
                </button>
            </div>
            {invitations.length > 0 && (
                <div className="space-y-2 pt-1">
                    {invitations.map(inv => (
                        <div key={inv.invitation_id} className="flex items-center justify-between py-2.5 px-4 rounded-xl bg-white/[0.03] border border-white/8">
                            <span className="text-gray-300 font-mono text-xs">{inv.invited_email}</span>
                            <StatusBadge status={inv.status} />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

/* ─── Main ──────────────────────────────────────────────────────────────────── */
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

    if (isLoading) {
        return (
            <div className="space-y-8 max-w-5xl mx-auto pb-20">
                <PremiumShimmer className="h-8 w-48 rounded-xl" />
                <PremiumShimmer className="h-72 rounded-[40px]" />
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-5">
                        <PremiumShimmer className="h-64 rounded-[32px]" />
                        <PremiumShimmer className="h-56 rounded-[32px]" />
                    </div>
                    <PremiumShimmer className="h-80 rounded-[32px]" />
                </div>
            </div>
        );
    }

    if (!program) {
        return (
            <div className="max-w-5xl mx-auto">
                <EmptyState title="Program Not Found" description="This program does not exist or you don't have permission to view it." />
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

    const typeInfo  = PROGRAM_TYPE_ICONS[program.program_type] || PROGRAM_TYPE_ICONS.OTHER;
    const TypeIcon  = typeInfo.icon;
    const rc        = program.reward_config;
    const inScope   = scopes.filter(s => s.is_in_scope);
    const outScope  = scopes.filter(s => !s.is_in_scope);
    const hasScope  = scopes.length > 0;
    const tags      = program.tags || [];
    const critMax   = rc?.critical?.[1] ?? 0;

    return (
        <div className="max-w-5xl mx-auto pb-20 space-y-6 leading-none">

            {/* ── Back ─────────────────────────────────────────────────── */}
            <button onClick={() => navigate(-1)}
                className="group flex items-center gap-2 text-[10px] font-black text-gray-600 hover:text-white uppercase tracking-widest transition-all">
                <ChevronLeft size={14} className="group-hover:-translate-x-1 transition-transform" /> Back to Programs
            </button>

            {/* ── Hero ─────────────────────────────────────────────────── */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative bg-[#0b0d14] border border-white/10 rounded-[40px] p-8 sm:p-10 overflow-hidden shadow-2xl"
            >
                {/* ambient glow */}
                <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 blur-[120px] pointer-events-none" />
                <div className={`absolute bottom-0 left-0 w-64 h-64 ${typeInfo.bg} blur-[100px] pointer-events-none opacity-40`} />

                <div className="relative z-10 flex flex-col sm:flex-row sm:items-start gap-6">
                    {/* Type icon */}
                    <div className={`h-16 w-16 rounded-[20px] flex items-center justify-center shrink-0 border-2 shadow-xl ${typeInfo.bg} ${typeInfo.border}`}>
                        <TypeIcon size={28} className={typeInfo.color} />
                    </div>

                    <div className="flex-1 min-w-0">
                        {/* Badges */}
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                            <span className={`text-[10px] font-black uppercase tracking-widest px-3.5 py-1.5 rounded-full border ${typeInfo.bg} ${typeInfo.border} ${typeInfo.color} shadow-sm`}>
                                {typeInfo.label}
                            </span>
                            <span className={`text-[10px] font-black uppercase tracking-widest px-3.5 py-1.5 rounded-full border flex items-center gap-1 shadow-sm ${
                                program.visibility === 'PUBLIC'
                                    ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300'
                                    : 'bg-amber-500/20 border-amber-500/30 text-amber-300'
                            }`}>
                                {program.visibility === 'PUBLIC'
                                    ? <><Globe size={10} />Public</>
                                    : <><Lock size={10} />Private</>
                                }
                            </span>
                            <StatusBadge status={program.status} />
                        </div>

                        {/* Title */}
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight drop-shadow-sm">
                            {program.title}
                        </h1>

                        {/* Tags */}
                        {tags.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-4">
                                {tags.map((t, i) => (
                                    <span key={i} className="flex items-center gap-1.5 bg-indigo-500/20 border border-indigo-500/30 text-indigo-200 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg shadow-sm">
                                        <Tag size={10} />{t}
                                    </span>
                                ))}
                            </div>
                        )}

                        {/* Meta row */}
                        <div className="flex flex-wrap gap-x-8 gap-y-3 mt-6">
                            {program.start_date && (
                                <div className="flex items-center gap-2 text-xs font-black text-gray-300 uppercase tracking-widest">
                                    <Clock size={14} className="text-gray-400" /> Started {formatDate(program.start_date)}
                                </div>
                            )}
                            {program.end_date && (
                                <div className="flex items-center gap-2 text-xs font-black text-gray-300 uppercase tracking-widest">
                                    <Calendar size={14} className="text-gray-400" /> Ends {formatDate(program.end_date)}
                                </div>
                            )}
                            {program.setting?.reward_range && (
                                <div className="flex items-center gap-2 text-xs font-black text-indigo-300 uppercase tracking-widest bg-indigo-500/10 px-3 py-1.5 rounded-lg border border-indigo-500/20">
                                    <Zap size={14} className="text-indigo-400" /> {program.setting.reward_range}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Description */}
                {program.description && (
                    <div className="relative z-10 mt-10 pt-8 border-t border-white/10">
                        <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <BookOpen size={14} /> Program Overview
                        </p>
                        <p className="text-base text-gray-200 leading-relaxed whitespace-pre-wrap">{program.description}</p>
                    </div>
                )}
            </motion.div>

            {/* ── Main grid ────────────────────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* ── Left (2 cols) ──────────────────────────────────── */}
                <div className="lg:col-span-2 space-y-6">

                    {/* Bounty Rewards */}
                    <div className="bg-[#0b0d14] border border-white/10 rounded-[32px] p-6 sm:p-8 shadow-xl">
                        <h2 className="text-sm font-black text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                            <ShieldAlert size={15} className="text-amber-400" /> Bounty Rewards (USD)
                        </h2>

                        {rc ? (
                            <div className="space-y-5">
                                {/* Tier cards */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    {TIERS.map(({ key, label, color, bg, border }) => {
                                        const min = rc[key]?.[0];
                                        const max = rc[key]?.[1];
                                        if (min == null && max == null) return null;
                                        return (
                                            <div key={key} className={`p-4 rounded-2xl border text-center ${bg} ${border}`}>
                                                <div className={`text-[9px] font-black uppercase tracking-widest mb-2 ${color}`}>{label}</div>
                                                <div className="text-lg font-black text-white">{fmt(min)}</div>
                                                <div className="text-[10px] text-gray-500 font-medium mt-0.5">to {fmt(max)}</div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Visual bar chart */}
                                {critMax > 0 && (
                                    <div className="p-5 bg-white/[0.02] border border-white/8 rounded-2xl space-y-3">
                                        <div className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-4">Reward Structure</div>
                                        {TIERS.map(({ key, label, color, bar }) => {
                                            const max = Number(rc[key]?.[1] ?? 0);
                                            const pct = critMax > 0 ? Math.round((max / critMax) * 100) : 0;
                                            return (
                                                <div key={key} className="flex items-center gap-4">
                                                    <span className={`text-[9px] font-black uppercase tracking-widest w-14 shrink-0 ${color}`}>{label}</span>
                                                    <div className="flex-1 h-5 bg-white/5 rounded-full overflow-hidden">
                                                        <motion.div
                                                            initial={{ width: 0 }}
                                                            animate={{ width: `${pct}%` }}
                                                            transition={{ duration: 0.8, ease: 'easeOut' }}
                                                            className={`h-full rounded-full ${bar}`}
                                                        />
                                                    </div>
                                                    <span className="text-[10px] font-mono font-black text-gray-300 w-20 text-right shrink-0">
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

                    {/* Vulnerability Scope */}
                    <div className="bg-[#0b0d14] border border-white/10 rounded-[32px] p-6 sm:p-8 shadow-xl">
                        <h2 className="text-sm font-black text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                            <CheckCircle size={15} className="text-emerald-400" /> Vulnerability Scope
                        </h2>

                        {isScopeLoading ? (
                            <div className="space-y-3">
                                {Array(2).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-16 rounded-2xl" />)}
                            </div>
                        ) : !hasScope ? (
                            <div className="flex items-start gap-3 p-4 bg-amber-500/5 border border-amber-500/15 rounded-2xl">
                                <AlertTriangle size={14} className="text-amber-400 shrink-0 mt-0.5" />
                                <p className="text-sm text-amber-300/80 leading-relaxed">
                                    Detailed scope is available after your application is approved and NDA is signed.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-5">
                                {inScope.length > 0 && (
                                    <div className="space-y-2">
                                        <div className="text-[9px] font-black text-emerald-500 uppercase tracking-widest px-1 mb-3">
                                            In Scope ({inScope.length})
                                        </div>
                                        {inScope.map((s, i) => {
                                            const typeMatch = s.instruction_notes?.match(/^\[([A-Z]+)\]/);
                                            const assetType = typeMatch ? typeMatch[1] : 'OTHER';
                                            const AssetIcon = ASSET_TYPE_ICONS[assetType] ?? Shield;
                                            const noteText = s.instruction_notes?.replace(/^\[[A-Z]+\]\s?/, '') || '';
                                            return (
                                                <div key={i} className="flex items-center gap-4 p-4 bg-emerald-500/5 border border-emerald-500/15 rounded-2xl group hover:border-emerald-500/30 transition-all">
                                                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
                                                        <AssetIcon size={15} />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="text-sm font-mono font-bold text-white truncate">{s.asset_identifier}</div>
                                                        {noteText && <div className="text-[10px] text-gray-500 truncate mt-0.5">{noteText}</div>}
                                                    </div>
                                                    <span className="text-[9px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full uppercase tracking-widest shrink-0">
                                                        {assetType === 'OTHER' ? 'Asset' : assetType}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                {outScope.length > 0 && (
                                    <div className="space-y-2">
                                        <div className="text-[9px] font-black text-red-500 uppercase tracking-widest px-1 mb-3">
                                            Out of Scope ({outScope.length})
                                        </div>
                                        {outScope.map((s, i) => (
                                            <div key={i} className="flex items-center gap-4 p-4 bg-red-500/5 border border-red-500/15 rounded-2xl">
                                                <div className="w-9 h-9 rounded-xl bg-red-500/15 border border-red-500/25 flex items-center justify-center text-red-400 shrink-0">
                                                    <X size={15} />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="text-sm font-mono font-bold text-white truncate">{s.asset_identifier}</div>
                                                    {s.instruction_notes && (
                                                        <div className="text-[10px] text-gray-500 truncate mt-0.5">
                                                            {s.instruction_notes.replace(/^\[[A-Z]+\]\s?/, '')}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Policies */}
                    {(program.setting?.disclosure_policy || program.setting?.testing_limitation || program.setting?.safe_harbor != null) && (
                        <div className="bg-[#0b0d14] border border-white/10 rounded-[32px] p-6 sm:p-8 shadow-xl space-y-6">
                            <h2 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
                                <FileText size={15} className="text-violet-400" /> Program Policies
                            </h2>

                            {/* Policy chips */}
                            <div className="flex flex-wrap gap-3">
                                {program.setting?.safe_harbor && (
                                    <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                                        <ShieldCheck size={13} className="text-emerald-400" />
                                        <span className="text-xs font-black text-emerald-400 uppercase tracking-widest">Safe Harbor</span>
                                    </div>
                                )}
                                {program.setting?.allow_duplicates && (
                                    <div className="flex items-center gap-2 px-4 py-2 bg-sky-500/10 border border-sky-500/20 rounded-xl">
                                        <CheckCircle size={13} className="text-sky-400" />
                                        <span className="text-xs font-black text-sky-400 uppercase tracking-widest">Duplicates Accepted</span>
                                    </div>
                                )}
                                {program.setting?.allow_public_disclosure && (
                                    <div className="flex items-center gap-2 px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                                        <Globe size={13} className="text-indigo-400" />
                                        <span className="text-xs font-black text-indigo-400 uppercase tracking-widest">Public Disclosure Allowed</span>
                                    </div>
                                )}
                                {program.setting?.max_submissions_per_researcher && (
                                    <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                                        <Users size={13} className="text-amber-400" />
                                        <span className="text-xs font-black text-amber-400 uppercase tracking-widest">
                                            Max {program.setting.max_submissions_per_researcher} submissions
                                        </span>
                                    </div>
                                )}
                            </div>

                            {program.setting?.disclosure_policy && (
                                <div>
                                    <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-3">Disclosure Policy</p>
                                    <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap bg-white/[0.02] border border-white/6 rounded-2xl p-4">
                                        {program.setting.disclosure_policy}
                                    </p>
                                </div>
                            )}

                            {program.setting?.testing_limitation && (
                                <div>
                                    <p className="text-[9px] font-black text-red-400/70 uppercase tracking-widest mb-3">Testing Limitations</p>
                                    <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap bg-red-500/5 border border-red-500/10 rounded-2xl p-4">
                                        {program.setting.testing_limitation}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* ── Right sidebar ─────────────────────────────────── */}
                <div className="space-y-5">

                    {/* Apply card */}
                    {user?.user_type === 'RESEARCHER' && (
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.1 }}
                            className="bg-[#0b0d14] border border-indigo-500/25 rounded-[32px] p-6 shadow-2xl shadow-indigo-500/5 sticky top-6 overflow-hidden relative"
                        >
                            <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 blur-[80px] pointer-events-none" />

                            <div className="relative z-10">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="h-12 w-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-400 shadow-lg">
                                        <Shield size={22} />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-black text-white uppercase tracking-widest">Apply to Test</h3>
                                        <p className="text-[10px] text-indigo-400/60 mt-0.5 font-black uppercase tracking-widest">Submit your application</p>
                                    </div>
                                </div>

                                <p className="text-xs text-gray-400 leading-relaxed mb-5">
                                    Submit an application to receive an NDA. Once signed, you'll be granted dedicated secure VPN access to test the assets within scope.
                                </p>

                                <form onSubmit={handleApply} className="space-y-4">
                                    <div>
                                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                                            Cover Letter <span className="text-gray-600 normal-case tracking-normal font-medium">— optional</span>
                                        </label>
                                        <textarea
                                            value={coverLetter}
                                            onChange={e => setCoverLetter(e.target.value)}
                                            rows={6}
                                            className="w-full bg-black/50 border border-white/10 rounded-2xl px-4 py-3.5 text-sm text-white outline-none focus:border-indigo-500/50 transition-all leading-relaxed resize-none placeholder:text-gray-600 font-medium"
                                            placeholder={"Briefly describe your experience and why you want to test this program...\n\nExample:\n- 3 years of web application pentesting\n- CVE-2024-XXXX discoverer"}
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isApplying}
                                        className="w-full flex items-center justify-center gap-2 py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/25 transition-all group"
                                    >
                                        {isApplying
                                            ? <><Loader2 className="animate-spin" size={14} /> SUBMITTING…</>
                                            : <><Shield size={14} /> SUBMIT APPLICATION <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" /></>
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
                    <div className="bg-[#0b0d14] border border-white/8 rounded-[24px] p-5 space-y-1">
                        <h3 className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-4">Program Info</h3>
                        {[
                            { label: 'Type',       value: typeInfo.label },
                            { label: 'Status',     value: program.status },
                            { label: 'Visibility', value: program.visibility },
                            { label: 'Started',    value: formatDate(program.start_date) || 'Immediate' },
                            { label: 'Ends',       value: formatDate(program.end_date)   || 'No expiry'  },
                        ].map(({ label, value }) => value && (
                            <div key={label} className="flex justify-between items-center py-2.5 border-b border-white/5 last:border-0">
                                <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest">{label}</span>
                                <span className="text-xs font-medium text-gray-300">{value}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
