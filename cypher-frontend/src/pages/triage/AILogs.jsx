import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { PageHeader, EmptyState } from '../../components/common.jsx';
import { PremiumShimmer, PremiumCard } from '../../components/PremiumUI';
import { BrainCircuit, CheckCircle, XCircle, Clock, Loader2, AlertTriangle, Filter, ChevronDown } from 'lucide-react';
import { toast } from 'react-toastify';

const STATUS_COLORS = {
    'AIVerificationStatus.PENDING_ADMIN_APPROVAL': { label: 'Pending Approval', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
    'AIVerificationStatus.APPROVED':               { label: 'Approved',         color: 'text-blue-400',  bg: 'bg-blue-500/10 border-blue-500/20' },
    'AIVerificationStatus.RUNNING':                { label: 'Running',          color: 'text-indigo-400',bg: 'bg-indigo-500/10 border-indigo-500/20' },
    'AIVerificationStatus.COMPLETED':              { label: 'Completed',        color: 'text-emerald-400',bg: 'bg-emerald-500/10 border-emerald-500/20' },
    'AIVerificationStatus.FAILED':                 { label: 'Failed',           color: 'text-red-400',   bg: 'bg-red-500/10 border-red-500/20' },
    'AIVerificationStatus.REJECTED':               { label: 'Rejected',         color: 'text-gray-500',  bg: 'bg-white/[0.02] border-white/5' },
};

const RESULT_COLORS = {
    'AIVerificationResult.VERIFIED': { label: 'Verified',     color: 'text-emerald-400', icon: CheckCircle },
    'AIVerificationResult.FAILED':   { label: 'Failed',       color: 'text-red-400',     icon: XCircle },
    'AIVerificationResult.ERROR':    { label: 'Error',        color: 'text-amber-400',   icon: AlertTriangle },
};

function getStatus(raw) {
    return STATUS_COLORS[raw] || { label: raw?.split('.').pop() || '—', color: 'text-gray-400', bg: 'bg-white/[0.02] border-white/5' };
}

function getResult(raw) {
    return RESULT_COLORS[raw] || null;
}

export default function AILogs() {
    const { user } = useAuthStore();
    const isAdmin = user?.user_type === 'ADMIN';
    const qc = useQueryClient();
    const [filterStatus, setFilterStatus] = useState('');
    const [page, setPage] = useState(1);

    const { data, isLoading, isError } = useQuery({
        queryKey: ['aiVerifications', page],
        queryFn: () => adminApi.getAiVerifications({ page, page_size: 20 }).then(r => r.data),
        retry: false,
        refetchInterval: 30000,
    });

    const approveMutation = useMutation({
        mutationFn: ({ id, approved, note }) => adminApi.reviewAiVerification(id, { approved, admin_note: note }),
        onSuccess: (_, { approved }) => {
            toast.success(approved ? 'Verification approved — task queued' : 'Verification rejected');
            qc.invalidateQueries(['aiVerifications']);
        },
        onError: err => toast.error(err.response?.data?.detail || 'Action failed'),
    });

    if (isError) {
        return (
            <div className="pb-20">
                <PageHeader title="AI Verification Logs" subtitle="Cypher AI bug verification request history." />
                <EmptyState icon={BrainCircuit} title="Access Restricted"
                    description="AI verification logs require elevated access. Contact your administrator." />
            </div>
        );
    }

    const items = (data?.items || []).filter(v =>
        filterStatus ? v.status === filterStatus : true
    );

    return (
        <div className="pb-20 space-y-6">
            <PageHeader
                title="AI Verification Logs"
                subtitle="Cypher AI bug verification requests — status, results, and admin actions."
            />

            {/* Filter bar */}
            <div className="flex flex-wrap items-center gap-3 p-4 bg-white/[0.02] border border-white/5 rounded-[20px]">
                <div className="relative">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                    <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                        className="pl-9 pr-8 py-2 bg-white/5 border border-white/5 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-colors appearance-none cursor-pointer">
                        <option value="" className="bg-[#111]">All Statuses</option>
                        {Object.entries(STATUS_COLORS).map(([k, v]) => (
                            <option key={k} value={k} className="bg-[#111]">{v.label}</option>
                        ))}
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-500 pointer-events-none" />
                </div>
                <span className="text-xs font-semibold text-gray-600 uppercase tracking-widest ml-auto">
                    {data?.total ?? 0} total records
                </span>
            </div>

            <PremiumCard title="Verification Records" icon={BrainCircuit}>
                {isLoading ? (
                    <div className="space-y-3 p-2">
                        {Array(5).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-20 rounded-2xl" />)}
                    </div>
                ) : items.length === 0 ? (
                    <EmptyState icon={BrainCircuit} title="No Records" description="No AI verification requests found." />
                ) : (
                    <div className="space-y-3">
                        {items.map(v => {
                            const st = getStatus(v.status);
                            const res = v.result ? getResult(v.result) : null;
                            const ResIcon = res?.icon;
                            const isPending = v.status === 'AIVerificationStatus.PENDING_ADMIN_APPROVAL';

                            return (
                                <div key={v.verification_id}
                                    className="p-5 bg-white/[0.02] border border-white/5 rounded-[20px] hover:bg-white/[0.04] transition-all">
                                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                                        <div className="flex-1 min-w-0 space-y-1.5">
                                            <div className="text-sm font-semibold text-white uppercase tracking-tight truncate">
                                                {v.bug_title}
                                            </div>
                                            <div className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
                                                {v.program_title || '—'} · Requested by {v.staff_name} · {new Date(v.created_at).toLocaleDateString()}
                                            </div>
                                            {v.result_response_snippet && (
                                                <div className="text-xs text-gray-400 bg-black/30 rounded-lg px-3 py-2 font-mono mt-2 line-clamp-2">
                                                    {v.result_response_snippet}
                                                </div>
                                            )}
                                            {v.error_message && (
                                                <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 mt-2">
                                                    {v.error_message}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-3 flex-wrap lg:flex-nowrap shrink-0">
                                            {res && (
                                                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-white/[0.02] border-white/5`}>
                                                    <ResIcon size={11} className={res.color} />
                                                    <span className={`text-xs font-semibold uppercase tracking-widest ${res.color}`}>{res.label}</span>
                                                </div>
                                            )}

                                            <div className={`px-3 py-1.5 rounded-xl border text-xs font-semibold uppercase tracking-widest ${st.bg} ${st.color}`}>
                                                {st.label}
                                            </div>

                                            {isAdmin && isPending && (
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => approveMutation.mutate({ id: v.verification_id, approved: true })}
                                                        disabled={approveMutation.isPending}
                                                        className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold uppercase tracking-widest transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50">
                                                        {approveMutation.isPending ? <Loader2 size={10} className="animate-spin" /> : <CheckCircle size={10} />}
                                                        APPROVE
                                                    </button>
                                                    <button
                                                        onClick={() => approveMutation.mutate({ id: v.verification_id, approved: false })}
                                                        disabled={approveMutation.isPending}
                                                        className="px-4 py-2 bg-white/5 hover:bg-red-500/10 text-gray-300 hover:text-red-400 rounded-xl text-xs font-semibold uppercase tracking-widest transition-all border border-white/10 disabled:opacity-50">
                                                        REJECT
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </PremiumCard>

            {/* Pagination */}
            {data?.pages > 1 && (
                <div className="flex items-center justify-center gap-4">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                        className="px-5 py-2 rounded-xl bg-white/5 border border-white/5 text-xs font-semibold uppercase tracking-widest text-gray-400 hover:text-white disabled:opacity-20 transition-all">
                        Previous
                    </button>
                    <span className="text-xs font-semibold text-gray-600 uppercase">{page} / {data.pages}</span>
                    <button onClick={() => setPage(p => Math.min(data.pages, p + 1))} disabled={page === data.pages}
                        className="px-5 py-2 rounded-xl bg-white/5 border border-white/5 text-xs font-semibold uppercase tracking-widest text-gray-400 hover:text-white disabled:opacity-20 transition-all">
                        Next
                    </button>
                </div>
            )}
        </div>
    );
}
