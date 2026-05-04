import { useState, useMemo, useEffect } from 'react';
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

// ---------------------------------------------------------------------------
// Next-action config per application status
// ---------------------------------------------------------------------------
const NEXT_ACTION = {
    PENDING: {
        label: 'Review Required',
        color: 'text-indigo-400',
        bg: 'bg-indigo-500/10 border-indigo-500/20',
        icon: Eye,
        urgent: false,
    },
    SELECTED: {
        label: 'Awaiting Researcher',
        color: 'text-amber-400',
        bg: 'bg-amber-500/10 border-amber-500/20',
        icon: Clock,
        urgent: false,
    },
    ACCEPTED: {
        label: 'Awaiting NDA Sign',
        color: 'text-blue-400',
        bg: 'bg-blue-500/10 border-blue-500/20',
        icon: Shield,
        urgent: false,
    },
    PENDING_ESCROW: {
        label: 'Payment Required',
        color: 'text-red-400',
        bg: 'bg-red-500/10 border-red-500/30',
        icon: CreditCard,
        urgent: true,
    },
    ACTIVE: {
        label: 'Engagement Active',
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10 border-emerald-500/20',
        icon: Activity,
        urgent: false,
    },
    REJECTED: {
        label: 'Closed',
        color: 'text-gray-500',
        bg: 'bg-white/[0.02] border-white/5',
        icon: XCircle,
        urgent: false,
    },
    WITHDRAWN: {
        label: 'Withdrawn',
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
function StatPill({ icon: Icon, label, value, color = 'text-indigo-400' }) {
    return (
        <div className="flex items-center gap-1.5 px-3 py-1 bg-white/[0.03] border border-white/5 rounded-full">
            <Icon size={12} className={color} />
            <span className="text-xs font-semibold text-gray-400/80 uppercase tracking-widest">{label}:</span>
            <span className={`text-xs font-semibold uppercase tracking-widest ${color}`}>{value ?? '—'}</span>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Application card
// ---------------------------------------------------------------------------
function ApplicationCard({ app, onSelect, onReject, onCancelSelection, onCancelEscrow }) {
    const r = app.researcher || {};
    const status = typeof app.status === 'object' ? app.status?.value ?? String(app.status) : String(app.status);
    // Identity is only truly revealed once the engagement is ACTIVE (payment funded)
    const revealed = app.identity_revealed && (status === 'ACTIVE' || status === 'COMPLETED');
    const next = NEXT_ACTION[status] || NEXT_ACTION.REJECTED;
    const NextIcon = next.icon;

    return (
        <div
            className="reveal-up group px-5 sm:px-7 py-5 bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-[24px] transition-all"
        >
            <div className="flex flex-col lg:flex-row lg:items-center gap-5">
                {/* Researcher identity */}
                <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="relative shrink-0">
                        {revealed && r.profile_pic_url ? (
                            <img src={r.profile_pic_url} alt={r.real_name}
                                className="h-12 w-12 rounded-[14px] object-cover border border-indigo-500/20" />
                        ) : (
                            <div className="h-12 w-12 rounded-[14px] bg-gradient-to-br from-[#1a1c1e] to-[#0a0b0c] border border-white/10 flex items-center justify-center relative overflow-hidden">
                                <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                                {revealed
                                    ? <span className="text-base font-semibold text-white">{r.real_name?.[0] ?? '?'}</span>
                                    : <Fingerprint className="text-gray-500 group-hover:text-indigo-400/60 transition-colors" size={20} />
                                }
                            </div>
                        )}
                        {revealed && (
                            <div className="absolute -bottom-1 -right-1 p-0.5 bg-[#0a0a0b] rounded-full border border-white/5">
                                <ShieldCheck className="text-emerald-500" size={9} />
                            </div>
                        )}
                    </div>

                    <div className="min-w-0 space-y-2">
                        {revealed ? (
                            <div>
                                <div className="text-sm font-semibold text-white uppercase tracking-tight truncate group-hover:text-indigo-400 transition-colors">{r.real_name}</div>
                                <div className="text-xs font-semibold text-indigo-400/70 uppercase tracking-widest flex items-center gap-1 truncate">
                                    <Mail size={9} className="shrink-0" /> {r.real_email}
                                </div>
                            </div>
                        ) : (
                            <div>
                                <div className="text-sm font-semibold text-white font-mono uppercase tracking-tight truncate group-hover:text-indigo-400 transition-colors">{r.hacker_alias}</div>
                                <div className="text-xs font-semibold text-gray-400/70 uppercase tracking-widest flex items-center gap-1 truncate">
                                    <Lock size={9} className="text-gray-500 shrink-0" /> Identity Hidden
                                </div>
                            </div>
                        )}
                        <div className="flex flex-wrap gap-1.5">
                            <StatPill icon={Star} label="REP" value={r.reputation_score ?? 0} color="text-amber-400" />
                            <StatPill icon={Bug} label="BUGS" value={r.bugs_found ?? 0} color="text-emerald-400" />
                            <StatPill icon={Target} label="ACC" value={r.cvss_accuracy_pct != null ? `${r.cvss_accuracy_pct}%` : '---'} color="text-blue-400" />
                        </div>
                    </div>
                </div>

                {/* Program + date */}
                <div className="flex flex-wrap items-center gap-4 lg:gap-10 shrink-0">
                    <div>
                        <div className="text-xs font-semibold text-gray-400/80 uppercase tracking-widest mb-1">Program</div>
                        <Link 
                            to={`/org/applications?program=${app.program_id}`}
                            className="text-xs font-semibold text-white hover:text-indigo-400 transition-colors uppercase tracking-tight max-w-[140px] truncate block"
                        >
                            {app.program_title || '—'}
                        </Link>
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-gray-400/80 uppercase tracking-widest mb-1">Applied</div>
                        <div className="text-xs font-semibold text-white uppercase">{new Date(app.created_at).toLocaleDateString()}</div>
                    </div>

                    {/* Next action badge */}
                    <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${next.bg} min-w-[140px]`}>
                        {next.urgent && <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />}
                        <NextIcon size={11} className={`${next.color} shrink-0`} />
                        <span className={`text-xs font-semibold uppercase tracking-widest ${next.color}`}>{next.label}</span>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 min-w-[160px] justify-end">
                        {status === 'PENDING' && (
                            <>
                                <button onClick={() => onSelect(app.application_id)}
                                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold uppercase tracking-widest transition-all shadow-lg shadow-indigo-600/20">
                                    ACCEPT
                                </button>
                                <button onClick={() => onReject(app.application_id)}
                                    className="px-4 py-2.5 bg-white/5 hover:bg-red-500/10 text-gray-300 hover:text-red-400 rounded-xl text-xs font-semibold uppercase tracking-widest transition-all border border-white/10">
                                    REJECT
                                </button>
                            </>
                        )}
                        {status === 'SELECTED' && (
                            <div className="flex flex-col items-end gap-1">
                                <span className="text-amber-400 text-xs font-semibold uppercase tracking-widest flex items-center gap-1.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" /> Pending
                                </span>
                                <button onClick={() => onCancelSelection(app.application_id)}
                                    className="text-xs text-gray-400 hover:text-red-400 font-semibold uppercase tracking-widest transition-colors border-b border-white/10">
                                    CANCEL
                                </button>
                            </div>
                        )}
                        {status === 'ACCEPTED' && (
                            <div className="px-4 py-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400 text-xs font-semibold uppercase tracking-widest">
                                NDA Pending
                            </div>
                        )}
                        {status === 'PENDING_ESCROW' && (
                            <div className="flex flex-col items-end gap-1.5">
                                <Link to="/org/payments"
                                    className="flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-semibold uppercase tracking-widest transition-all shadow-lg shadow-red-600/20 animate-pulse">
                                    <CreditCard size={11} /> PAY NOW
                                </Link>
                                <button onClick={() => onCancelEscrow(app.application_id)}
                                    className="text-xs text-gray-400 hover:text-red-400 font-semibold uppercase tracking-widest transition-colors border-b border-white/10">
                                    CANCEL ESCROW
                                </button>
                            </div>
                        )}
                        {status === 'ACTIVE' && (
                            <Link to={`/org/programs`}
                                className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs font-semibold uppercase tracking-widest hover:bg-emerald-500/20 transition-all">
                                <CheckCircle size={11} /> VIEW PROGRAM
                            </Link>
                        )}
                        {(status === 'REJECTED' || status === 'WITHDRAWN') && (
                            <span className="text-gray-600 text-xs font-semibold uppercase tracking-widest flex items-center gap-1.5">
                                <XCircle size={11} /> Closed
                            </span>
                        )}
                    </div>
                </div>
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
    const [invitedIds, setInvitedIds] = useState(() => {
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
                            const isInvitedForCurrent = false; // We could track per program, but for now simple
                            return (
                                <div key={r.researcher_id}
                                    className="flex items-center gap-6 p-6 rounded-[28px] border border-white/10 bg-white/[0.02] hover:bg-white/[0.04] transition-all group">
                                    <div className="h-14 w-14 rounded-2xl bg-[#0a0b0d] border border-white/15 flex items-center justify-center shrink-0">
                                        <Fingerprint size={24} className="text-gray-400 group-hover:text-indigo-400/60 transition-colors" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-base font-semibold text-white font-mono uppercase tracking-tight truncate mb-2">{r.hacker_alias}</div>
                                        <div className="flex flex-wrap gap-2">
                                            <StatPill icon={Star} label="REP" value={r.reputation_score} color="text-amber-400" />
                                            <StatPill icon={Bug} label="BUGS" value={r.bugs_found ?? 0} color="text-emerald-400" />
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
    const [filterProgram, setFilterProgram] = useState(searchParams.get('program') || '');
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

    // Update filter when URL param changes
    useEffect(() => {
        const progId = searchParams.get('program');
        if (progId) setFilterProgram(progId);
    }, [searchParams]);

    const { data: applications, isLoading } = useQuery({
        queryKey: ['orgApplicationsAll'],
        queryFn: async () => (await applicationsApi.listAllForOrg()).data,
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
        return applications.filter(a => {
            const status = normaliseStatus(a.status);
            if (filterProgram && a.program_id !== filterProgram) return false;
            const effectiveStatus = activeBox || filterStatus;
            if (effectiveStatus && status !== effectiveStatus) return false;
            if (filterSearch) {
                const alias = (a.researcher?.hacker_alias || '').toLowerCase();
                const name = (a.researcher?.real_name || '').toLowerCase();
                const prog = (a.program_title || '').toLowerCase();
                const q = filterSearch.toLowerCase();
                if (!alias.includes(q) && !name.includes(q) && !prog.includes(q)) return false;
            }
            return true;
        });
    }, [applications, filterProgram, filterStatus, filterSearch, activeBox]);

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

    const hasFilters = filterProgram || filterStatus || filterSearch || activeBox;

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
                    icon={Activity} label="Active Engagements"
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
            <div className="reveal-up flex flex-wrap items-center gap-3 p-4 bg-white/[0.02] border border-white/10 rounded-[24px]">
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
                <div className="reveal-up space-y-3">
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
