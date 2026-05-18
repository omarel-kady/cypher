import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi, applicationsApi, usersApi, orgsApi } from '../../../api';
import { PageHeader, EmptyState } from '../../../components/common';
import {
    Users, CheckCircle, XCircle, Star, Bug, Target, Mail, UserPlus,
    ChevronLeft, ChevronRight, Lock, Fingerprint, Loader2, ChevronDown,
    Plus, X, ShieldCheck, Search, Filter, Clock,
    ArrowRight, Eye, CreditCard, Activity, Shield
} from 'lucide-react';
import { toast } from 'react-toastify';
import { PremiumCard, PremiumShimmer, PremiumDropdown } from '../../../components/PremiumUI';
import { ScrollReveal } from '../../../components/animation';
import { Link, useSearchParams } from 'react-router-dom';
import { fuzzyFilter } from '../../../utils/fuzzySearch';

// ---------------------------------------------------------------------------
// Next-action config per application status
// ---------------------------------------------------------------------------
const NEXT_ACTION = {
    PENDING: {
        label: 'Review',
        dot: 'bg-indigo-400',
        color: 'text-indigo-400',
        bg: 'bg-indigo-500/10 border-indigo-500/20',
        icon: Eye,
        urgent: false,
    },
    SELECTED: {
        label: 'Awaiting',
        dot: 'bg-amber-400',
        color: 'text-amber-400',
        bg: 'bg-amber-500/10 border-amber-500/20',
        icon: Clock,
        urgent: false,
    },
    ACCEPTED: {
        label: 'NDA Sign',
        dot: 'bg-blue-400',
        color: 'text-blue-400',
        bg: 'bg-blue-500/10 border-blue-500/20',
        icon: Shield,
        urgent: false,
    },
    PENDING_ESCROW: {
        label: 'Pay Now',
        dot: 'bg-red-500',
        color: 'text-red-400',
        bg: 'bg-red-500/10 border-red-500/30',
        icon: CreditCard,
        urgent: true,
    },
    ACTIVE: {
        label: 'Active',
        dot: 'bg-emerald-400',
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10 border-emerald-500/20',
        icon: Activity,
        urgent: false,
    },
    REJECTED: {
        label: 'Closed',
        dot: 'bg-gray-600',
        color: 'text-gray-500',
        bg: 'bg-white/[0.02] border-white/5',
        icon: XCircle,
        urgent: false,
    },
    WITHDRAWN: {
        label: 'Withdrawn',
        dot: 'bg-gray-600',
        color: 'text-gray-500',
        bg: 'bg-white/[0.02] border-white/5',
        icon: XCircle,
        urgent: false,
    },
};

// ---------------------------------------------------------------------------
// Summary action box
// ---------------------------------------------------------------------------
function ActionBox({ icon: Icon, label, count, color, bgColor, borderColor, onClick, urgent }) {
    return (
        <button
            onClick={onClick}
            className={`relative w-full text-left p-5 rounded-[24px] border ${borderColor} ${bgColor} transition-all group overflow-hidden hover:scale-[1.02] active:scale-[0.98]`}
        >
            {urgent && count > 0 && (
                <span className="absolute top-3 right-3 h-2 w-2 rounded-full bg-red-500 animate-ping" />
            )}
            <div className={`h-10 w-10 rounded-2xl flex items-center justify-center mb-3 ${bgColor} border ${borderColor}`}>
                <Icon size={18} className={color} />
            </div>
            <div className={`text-2xl font-semibold ${color} mb-1`}>{count}</div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-widest">{label}</div>
            <ArrowRight size={12} className={`absolute bottom-4 right-4 ${color} opacity-0 group-hover:opacity-60 transition-opacity`} />
        </button>
    );
}

// ---------------------------------------------------------------------------
// Stat pill
// ---------------------------------------------------------------------------
function StatPill({ label, value, color = 'text-indigo-400' }) {
    return (
        <div className="flex items-center gap-1.5 px-3 py-1 bg-white/[0.03] border border-white/5 rounded-full">
            <span className="text-xs font-semibold text-gray-400/80 uppercase tracking-widest">{label}:</span>
            <span className={`text-xs font-semibold uppercase tracking-widest ${color}`}>{value ?? '—'}</span>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Application card — grid card design
// ---------------------------------------------------------------------------
function ApplicationCard({ app, onSelect, onReject, onCancelSelection, onCancelEscrow }) {
    const r = app.researcher || {};
    const status = typeof app.status === 'object' ? app.status?.value ?? String(app.status) : String(app.status);
    const revealed = app.identity_revealed && (status === 'ACTIVE' || status === 'COMPLETED');
    const next = NEXT_ACTION[status] || NEXT_ACTION.REJECTED;
    const coverLetter = String(app.cover_letter || '').trim();

    return (
        <div className="reveal-up group relative bg-[#111214] border border-white/5 p-6 rounded-[32px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] flex flex-col h-full">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 blur-[40px] group-hover:bg-indigo-500/10 transition-all pointer-events-none" />

            {/* Top row: avatar + status badge */}
            <div className="flex justify-between items-start mb-5 relative z-10">
                <div className="relative shrink-0">
                    {revealed && r.profile_pic_url ? (
                        <img src={r.profile_pic_url} alt={r.real_name}
                            className="w-12 h-12 rounded-[20px] object-cover border border-indigo-500/20 shadow-lg" />
                    ) : (
                        <div className={`w-12 h-12 rounded-[20px] flex items-center justify-center border transition-all shadow-lg ${revealed ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-zinc-500/10 text-zinc-500 border-white/10'}`}>
                            {revealed
                                ? <span className="text-base font-semibold text-white">{r.real_name?.[0] ?? '?'}</span>
                                : <Fingerprint size={20} />
                            }
                        </div>
                    )}
                    {revealed && (
                        <div className="absolute -bottom-1 -right-1 p-0.5 bg-[#111214] rounded-full border border-white/10">
                            <ShieldCheck className="text-emerald-500" size={10} />
                        </div>
                    )}
                </div>

                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border whitespace-nowrap ${next.bg}`}>
                    <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${next.urgent ? 'animate-ping' : (next.label === 'Active' ? 'animate-pulse' : '')} ${next.dot}`} />
                    <span className={`text-[10px] font-bold uppercase tracking-[0.12em] ${next.color}`}>{next.label}</span>
                </div>
            </div>

            {/* Identity */}
            <div className="relative z-10 mb-4">
                <h3 className="text-lg font-semibold text-white tracking-tighter uppercase group-hover:text-indigo-400 transition-colors leading-none mb-1 truncate">
                    {revealed ? (r.real_name || r.hacker_alias) : (r.hacker_alias || 'Unknown')}
                </h3>
                <div className="text-xs text-indigo-400/60 font-semibold uppercase tracking-widest truncate flex items-center gap-1.5">
                    {revealed
                        ? <><Mail size={9} className="shrink-0" />{r.real_email}</>
                        : <><Lock size={9} className="shrink-0" />Identity Hidden</>
                    }
                </div>
            </div>

            {/* REP · BUGS · ACC — single inline stat bar */}
            <div className="flex items-center relative z-10 mb-5 py-3 border-y border-white/5">
                <div className="flex-1 text-center">
                    <div className="text-[9px] font-bold uppercase tracking-[0.15em] text-gray-500 mb-1 flex items-center justify-center gap-1"><Star size={9} /> Rep</div>
                    <div className="text-sm font-bold text-amber-400 font-mono">{r.reputation_score ?? 0}</div>
                </div>
                <div className="w-px h-8 bg-white/5 shrink-0" />
                <div className="flex-1 text-center">
                    <div className="text-[9px] font-bold uppercase tracking-[0.15em] text-gray-500 mb-1 flex items-center justify-center gap-1"><Bug size={9} /> Bugs</div>
                    <div className="text-sm font-bold text-emerald-400 font-mono">{r.bugs_found ?? 0}</div>
                </div>
                <div className="w-px h-8 bg-white/5 shrink-0" />
                <div className="flex-1 text-center">
                    <div className="text-[9px] font-bold uppercase tracking-[0.15em] text-gray-500 mb-1 flex items-center justify-center gap-1"><Target size={9} /> Acc</div>
                    <div className="text-sm font-bold text-blue-400 font-mono">
                        {r.cvss_accuracy_pct != null ? `${r.cvss_accuracy_pct}%` : '—'}
                    </div>
                </div>
            </div>

            {/* Program + Applied */}
            <div className="space-y-3 relative z-10 mb-6">
                <div className="py-2.5 border-b border-white/5">
                    <div className="text-[9px] font-bold uppercase tracking-[0.15em] text-gray-500 mb-1.5 flex items-center gap-1.5"><Target size={9} /> Program</div>
                    <Link
                        to={`/org/applications?program=${app.program_id}`}
                        onClick={e => e.stopPropagation()}
                        className="text-xs font-semibold text-zinc-300 uppercase font-mono truncate block hover:text-indigo-400 transition-colors"
                    >
                        {app.program_title || '—'}
                    </Link>
                </div>
                <div className="flex justify-between items-center py-2.5 border-b border-white/5">
                    <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-gray-500 flex items-center gap-1.5"><Clock size={9} /> Applied</span>
                    <span className="text-xs font-semibold text-zinc-300 uppercase font-mono">{new Date(app.created_at).toLocaleDateString()}</span>
                </div>
                <div className="py-2.5 border-b border-white/5">
                    <div className="text-[9px] font-bold uppercase tracking-[0.15em] text-gray-500 mb-1.5 flex items-center gap-1.5"><Eye size={9} /> Application Note</div>
                    <p className="text-xs leading-5 text-zinc-300 line-clamp-4 min-h-[5rem]">
                        {coverLetter || 'No cover letter provided.'}
                    </p>
                </div>
            </div>

            {/* Action buttons */}
            <div className="mt-auto flex gap-1.5 relative z-10">
                {status === 'PENDING' && (
                    <>
                        <button onClick={() => onSelect(app.application_id)}
                            className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold uppercase tracking-widest transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-1.5">
                            <CheckCircle size={13} /> Accept
                        </button>
                        <button onClick={() => onReject(app.application_id)}
                            className="flex-1 py-3 bg-white/5 hover:bg-red-500/10 text-red-500/50 hover:text-red-400 rounded-xl transition-all border border-white/5 flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-widest">
                            <XCircle size={13} /> Reject
                        </button>
                    </>
                )}
                {status === 'SELECTED' && (
                    <>
                        <div className="flex-1 py-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" /> Pending
                        </div>
                        <button onClick={() => onCancelSelection(app.application_id)}
                            className="flex-1 py-3 bg-white/5 hover:bg-red-500/10 text-red-500/40 hover:text-red-500 rounded-xl transition-all border border-white/5 flex items-center justify-center text-xs font-semibold uppercase tracking-widest">
                            Cancel
                        </button>
                    </>
                )}
                {status === 'ACCEPTED' && (
                    <div className="flex-1 py-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400 text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-1.5">
                        <Shield size={13} /> NDA Pending
                    </div>
                )}
                {status === 'PENDING_ESCROW' && (
                    <>
                        <Link to={app.invoice_id ? `/org/payments/invoices/${app.invoice_id}` : '/org/payments'}
                            className="flex-1 py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-semibold uppercase tracking-widest transition-all shadow-lg shadow-red-600/20 flex items-center justify-center gap-1.5 animate-pulse">
                            <CreditCard size={13} /> Pay Now
                        </Link>
                        <button onClick={() => onCancelEscrow(app.application_id)}
                            className="flex-1 py-3 bg-white/5 hover:bg-red-500/10 text-red-500/40 hover:text-red-500 rounded-xl transition-all border border-white/5 flex items-center justify-center text-xs font-semibold uppercase tracking-widest">
                            Cancel
                        </button>
                    </>
                )}
                {status === 'ACTIVE' && (
                    <Link to="/org/programs"
                        className="flex-1 py-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs font-semibold uppercase tracking-widest hover:bg-emerald-500/20 transition-all flex items-center justify-center gap-1.5">
                        <CheckCircle size={13} /> View Program
                    </Link>
                )}
                {(status === 'REJECTED' || status === 'WITHDRAWN') && (
                    <div className="flex-1 py-3 bg-white/[0.02] border border-white/5 rounded-xl text-gray-600 text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-1.5">
                        <XCircle size={13} /> Closed
                    </div>
                )}
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Direct-invite modal (unchanged logic, slimmed JSX)
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Direct-invite modal
// ---------------------------------------------------------------------------
function ResearcherBrowserModal({ programs, existingApplications, onClose, onInvited }) {
    const [page, setPage] = useState(1);
    const [selectedProgramId, setSelectedProgramId] = useState(programs[0]?.program_id || '');
    const [, setInvitedIds] = useState(() => {
        const active = (existingApplications || [])
            .filter(a => !['REJECTED', 'WITHDRAWN'].includes(String(a.status)))
            .map(a => a.researcher?.researcher_id)
            .filter(Boolean);
        return new Set(active);
    });
    const [inviting, setInviting] = useState(null);
    const PAGE_SIZE = 10;

    const { data: resData, isLoading } = useQuery({
        queryKey: ['topResearchers', page],
        queryFn: async () => (await usersApi.getTopResearchers({ page, page_size: PAGE_SIZE })).data,
    });

    const researchers = resData?.items || [];
    const totalPages = resData?.pages || 1;

    const handleInvite = async (researcherId) => {
        if (!selectedProgramId) {
            toast.error('Please select a program first');
            return;
        }
        setInviting(researcherId);
        try {
            await applicationsApi.directInvite(selectedProgramId, researcherId);
            toast.success('Invitation sent successfully.');
            setInvitedIds(prev => new Set([...prev, researcherId]));
            onInvited();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to send invitation');
        } finally {
            setInviting(null);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <div
                className="bg-[#0f1113] border border-white/10 rounded-[40px] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
            >
                <div className="p-8 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                            <UserPlus size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-semibold text-white uppercase tracking-tighter italic">Invite Researchers</h2>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Invite elite researchers to your private programs</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 flex-1 max-w-sm">
                        <div className="w-full">
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Select Program</label>
                            <PremiumDropdown
                                placeholder="Select Program"
                                options={programs.map(p => ({ label: p.title, value: p.program_id }))}
                                value={selectedProgramId}
                                onChange={setSelectedProgramId}
                                className="w-full"
                                buttonClassName="!py-2.5 !rounded-xl"
                            />
                        </div>
                        <button onClick={onClose} className="p-3 hover:bg-white/5 rounded-xl text-gray-400 hover:text-white transition-all shrink-0 mt-4">
                            <X size={20} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-8 space-y-4">
                    {isLoading ? Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-24 rounded-3xl" />) :
                        researchers.length === 0 ? (
                            <EmptyState icon={Users} title="No researchers found" description="Registry is empty." />
                        ) : researchers.map(r => {
                            return (
                                <div key={r.researcher_id}
                                    className="flex items-center gap-6 p-6 rounded-[28px] border border-white/10 bg-white/[0.02] hover:bg-white/[0.04] transition-all group">
                                    <div className="h-14 w-14 rounded-2xl bg-[#0a0b0d] border border-white/15 flex items-center justify-center shrink-0">
                                        <Fingerprint size={24} className="text-gray-400 group-hover:text-indigo-400/60 transition-colors" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-base font-semibold text-white font-mono uppercase tracking-tight truncate mb-2">{r.hacker_alias}</div>
                                        <div className="flex flex-wrap gap-2">
                                            <StatPill label="REP" value={r.reputation_score} color="text-amber-400" />
                                            <StatPill label="BUGS" value={r.bugs_found ?? 0} color="text-emerald-400" />
                                        </div>
                                    </div>
                                    <button onClick={() => handleInvite(r.researcher_id)}
                                        disabled={inviting === r.researcher_id}
                                        className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/20 transition-all flex items-center gap-2 disabled:opacity-50">
                                        {inviting === r.researcher_id ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                                        Recruit to Program
                                    </button>
                                </div>
                            );
                        })}
                </div>

                {totalPages > 1 && (
                    <div className="p-6 border-t border-white/5 flex items-center justify-between bg-black/20">
                        <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                            className="flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white uppercase tracking-widest disabled:opacity-20 transition-all">
                            <ChevronLeft size={16} /> Previous
                        </button>
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Page {page} of {totalPages}</span>
                        <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                            className="flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white uppercase tracking-widest disabled:opacity-20 transition-all">
                            Next <ChevronRight size={16} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------
export default function OrgApplicationList() {
    const [searchParams] = useSearchParams();
    const [filterProgram, setFilterProgram] = useState(() => searchParams.get('program') || '');
    const [filterStatus, setFilterStatus] = useState('');
    const [filterSearch, setFilterSearch] = useState('');
    const [showBrowser, setShowBrowser] = useState(false);
    const [activeBox, setActiveBox] = useState(null); 
    const queryClient = useQueryClient();

    const { data: orgData } = useQuery({
        queryKey: ['myOrg'],
        queryFn: async () => (await orgsApi.getMy()).data,
    });

    const orgId = orgData?.organization_id;

    const { data: statsData, isFetching: isFetchingStats } = useQuery({
        queryKey: ['orgDashboardStats', orgId],
        queryFn: async () => (await orgsApi.getDashboardStats(orgId)).data,
        enabled: !!orgId,
        refetchInterval: 60000,
    });

    const { data: applications, isLoading } = useQuery({
        queryKey: ['orgApplicationsAll'],
        queryFn: async () => (await applicationsApi.listAllForOrg()).data,
        staleTime: 0,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        refetchInterval: 15000,
    });

    const { data: programsData } = useQuery({
        queryKey: ['orgPrograms', 1],
        queryFn: async () => (await programsApi.list({ page: 1, page_size: 100 })).data,
    });

    const programsList = programsData?.items || [];
    const privatePrograms = programsList.filter(p => p.visibility === 'PRIVATE');

    const normaliseStatus = (s) => (typeof s === 'object' ? s?.value ?? String(s) : String(s));

    const counts = useMemo(() => {
        if (!applications) return {};
        return applications.reduce((acc, a) => {
            const s = normaliseStatus(a.status);
            acc[s] = (acc[s] || 0) + 1;
            return acc;
        }, {});
    }, [applications]);

    const filtered = useMemo(() => {
        if (!applications) return [];
        const searchMatched = fuzzyFilter(applications, filterSearch, {
            keys: [
                'program_title',
                'status',
                'cover_letter',
                'researcher.hacker_alias',
                'researcher.real_name',
                'researcher.real_email',
            ],
        });

        return searchMatched.filter(a => {
            const status = normaliseStatus(a.status);
            if (filterProgram && a.program_id !== filterProgram) return false;
            const effectiveStatus = activeBox || filterStatus;
            if (effectiveStatus && status !== effectiveStatus) return false;
            return true;
        });
    }, [activeBox, applications, filterProgram, filterSearch, filterStatus]);

    const handleAction = async (appId, action) => {
        try {
            if (action === 'select') {
                await applicationsApi.select(appId);
                toast.success('Researcher selected.');
            } else if (action === 'reject') {
                await applicationsApi.reject(appId);
                toast.success('Application rejected.');
            } else if (action === 'cancelSelection') {
                await applicationsApi.cancelSelection(appId);
                toast.success('Selection cancelled.');
            } else if (action === 'cancelEscrow') {
                await applicationsApi.cancelEscrow(appId);
                toast.success('Escrow cancelled.');
            }
            queryClient.invalidateQueries({ queryKey: ['orgApplicationsAll'] });
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Action failed');
        }
    };

    const clearFilters = () => {
        setFilterProgram('');
        setFilterStatus('');
        setFilterSearch('');
        setActiveBox(null);
    };

    if (isLoading) {
        return (
            <div className="space-y-8">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-28 rounded-[24px]" />)}
                </div>
                <PremiumShimmer className="h-16 rounded-2xl" />
                <div className="space-y-3">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-24 rounded-[24px]" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-6 leading-none">
            <div className="reveal-up">
                <PageHeader
                    title="Program Applications"
                    subtitle="Review and approve researchers for your active programs."
                    variant="premium"
                                    />
            </div>

            {/* Summary action boxes */}
            <div className="reveal-up">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <ActionBox
                    icon={Eye} label="Pending Reviews"
                    count={counts['PENDING'] || 0}
                    color="text-indigo-400" bgColor="bg-indigo-500/10" borderColor="border-indigo-500/20"
                    onClick={() => setActiveBox(activeBox === 'PENDING' ? null : 'PENDING')}
                />
                <ActionBox
                    icon={CreditCard} label="Payment Required"
                    count={counts['PENDING_ESCROW'] || 0}
                    color="text-red-400" bgColor="bg-red-500/10" borderColor="border-red-500/20"
                    onClick={() => setActiveBox(activeBox === 'PENDING_ESCROW' ? null : 'PENDING_ESCROW')}
                    urgent
                />
                <ActionBox
                    icon={Activity} label="Active Now"
                    count={counts['ACTIVE'] || 0}
                    color="text-emerald-400" bgColor="bg-emerald-500/10" borderColor="border-emerald-500/20"
                    onClick={() => setActiveBox(activeBox === 'ACTIVE' ? null : 'ACTIVE')}
                />
                <ActionBox
                    icon={Users} label="Unique Researchers"
                    count={isFetchingStats ? "..." : (statsData?.total_researchers ?? 0)}
                    color="text-gray-300" bgColor="bg-white/[0.03]" borderColor="border-white/10"
                    onClick={() => setActiveBox(null)}
                />
            </div>
            </div>

            {/* Filters */}
            <div className="reveal-up relative z-30 flex flex-wrap items-center gap-3 p-4 bg-white/[0.02] border border-white/10 rounded-[24px]">
                <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                    <input
                        type="text"
                        placeholder="Search researcher or program…"
                        value={filterSearch}
                        onChange={e => { setFilterSearch(e.target.value); setActiveBox(null); }}
                        className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/5 rounded-xl text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500/50 transition-colors"
                    />
                </div>

                <PremiumDropdown
                    placeholder="All Programs"
                    icon={Filter}
                    className="min-w-[220px]"
                    options={[
                        { label: 'All Programs', value: '' },
                        ...programsList.map(p => ({ label: p.title, value: p.program_id }))
                    ]}
                    value={filterProgram}
                    onChange={val => { setFilterProgram(val); setActiveBox(null); }}
                />

                <PremiumDropdown
                    placeholder="All Statuses"
                    icon={Filter}
                    className="min-w-[200px]"
                    options={[
                        { label: 'All Statuses', value: '' },
                        ...Object.keys(NEXT_ACTION).map((status) => ({
                            label: status.replaceAll('_', ' '),
                            value: status,
                        })),
                    ]}
                    value={filterStatus}
                    onChange={val => { setFilterStatus(val); setActiveBox(null); }}
                />

                {privatePrograms.length > 0 && (
                    <button onClick={() => setShowBrowser(true)}
                        className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold uppercase tracking-widest shadow-lg shadow-indigo-600/20 transition-all">
                        <UserPlus size={14} /> Direct Recruit
                    </button>
                )}

                {(filterProgram || filterStatus || filterSearch || activeBox) && (
                    <button onClick={() => { clearFilters(); setFilterStatus(''); }}
                        className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors text-xs font-semibold uppercase tracking-widest">
                        <X size={12} /> Clear
                    </button>
                )}
            </div>

            {/* Applications list */}
            {(!applications || applications.length === 0) ? (
                <PremiumCard>
                    <EmptyState icon={Users} title="No Applications" description="Your programs haven't received any entry requests yet." />
                </PremiumCard>
            ) : filtered.length === 0 ? (
                <PremiumCard>
                    <EmptyState icon={Search} title="No Matches" description="Adjust your filters to find specific applications." />
                </PremiumCard>
            ) : (
                <div className="reveal-up grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6">
                    {filtered.map(app => (
                        <ApplicationCard
                            key={app.application_id}
                            app={app}
                            onSelect={id => handleAction(id, 'select')}
                            onReject={id => handleAction(id, 'reject')}
                            onCancelSelection={id => handleAction(id, 'cancelSelection')}
                            onCancelEscrow={id => handleAction(id, 'cancelEscrow')}
                        />
                    ))}
                </div>
            )}

            {showBrowser && (
                    <ResearcherBrowserModal
                        programs={privatePrograms}
                        existingApplications={applications || []}
                        onClose={() => setShowBrowser(false)}
                        onInvited={() => queryClient.invalidateQueries({ queryKey: ['orgApplicationsAll'] })}
                    />
                )}
        </div>
    );
}
