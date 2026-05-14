import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState, StatCard } from '../../components/common.jsx';
import { 
    ScanFace, CheckCircle, AlertTriangle, Search, Filter, 
    ShieldAlert, ShieldCheck, Star, ChevronRight, User, Mail,
    Download, Zap, CheckSquare, Square, Loader2, Activity
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ScrollReveal } from '../../components/animation';
import { toast } from 'react-toastify';

export default function KYCList({ isTab }) {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [ratingMin, setRatingMin] = useState('');
    const [ratingMax, setRatingMax] = useState('');
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [bulkFeedback, setBulkFeedback] = useState('');
    const [showBulkPanel, setShowBulkPanel] = useState(false);

    const { data: kycData, isLoading } = useQuery({
        queryKey: ['kyc-queue', statusFilter, ratingMin, ratingMax, searchTerm],
        queryFn: () => adminApi.getKYCQueue({ 
            status: statusFilter || undefined, 
            search: searchTerm || undefined,
            rating_min: ratingMin || undefined,
            rating_max: ratingMax || undefined,
            page: 1, 
            page_size: 100 
        }).then(r => r.data),
    });

    const { data: aiHealth } = useQuery({
        queryKey: ['kyc-ai-health'],
        queryFn: () => adminApi.getKycAiHealth().then(r => r.data),
        refetchInterval: 30000,
    });

    const exportMutation = useMutation({
        mutationFn: () => adminApi.exportKYC(statusFilter || undefined),
        onSuccess: (response) => {
            const blob = new Blob([response.data], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `kyc_reports_${new Date().toISOString().slice(0,10)}.csv`;
            a.click();
            window.URL.revokeObjectURL(url);
            toast.success('KYC reports exported successfully.');
        },
        onError: () => toast.error('Failed to export KYC reports.'),
    });

    const bulkReviewMutation = useMutation({
        mutationFn: ({ reportIds, approved, feedback }) => 
            adminApi.bulkReviewKYC(reportIds, { approved, admin_feedback: feedback }),
        onSuccess: () => {
            queryClient.invalidateQueries(['kyc-queue']);
            setSelectedIds(new Set());
            setShowBulkPanel(false);
            setBulkFeedback('');
            toast.success('Bulk review submitted successfully.');
        },
        onError: (err) => {
            toast.error(err?.response?.data?.detail || 'Bulk review failed.');
        },
    });

    const kycReports = kycData?.items || [];

    const stats = {
        total: kycReports.length,
        pending: kycReports.filter(r => r.overall_status === 'PENDING_ADMIN_REVIEW').length,
        approved: kycReports.filter(r => r.overall_status === 'APPROVED').length,
        rejected: kycReports.filter(r => r.overall_status === 'REJECTED').length,
        avgRating: kycReports.length > 0 
            ? (kycReports.reduce((acc, r) => acc + (r.verification_rating || 0), 0) / kycReports.length).toFixed(1)
            : '0.0',
    };

    const toggleSelect = (id) => {
        const next = new Set(selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedIds(next);
    };

    const toggleSelectAll = () => {
        if (selectedIds.size === kycReports.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(kycReports.map(r => r.report_id)));
        }
    };

    const getStatusBadge = (status) => {
        const styles = {
            APPROVED: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
            REJECTED: 'bg-red-500/10 text-red-400 border-red-500/20',
            PENDING_ADMIN_REVIEW: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
            PROCESSING: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
        };
        const icons = {
            APPROVED: <ShieldCheck className="h-3 w-3" />,
            REJECTED: <ShieldAlert className="h-3 w-3" />,
            PENDING_ADMIN_REVIEW: <AlertTriangle className="h-3 w-3" />,
            PROCESSING: <ScanFace className="h-3 w-3" />,
        };
        return (
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${styles[status] || styles.PROCESSING}`}>
                {icons[status] || icons.PROCESSING}
                {status.replace(/_/g, ' ')}
            </span>
        );
    };

    const getRatingColor = (rating) => {
        if (rating >= 8) return 'text-emerald-400';
        if (rating >= 5) return 'text-amber-400';
        return 'text-red-400';
    };

    const getRiskColor = (risk) => {
        if (risk === 'LOW') return 'text-emerald-400';
        if (risk === 'MEDIUM') return 'text-amber-400';
        return 'text-red-400';
    };

    const aiHealthy = aiHealth?.status === 'ok';

    return (
        <div className="space-y-6">
            {!isTab && (
                <ScrollReveal once={false} delay={0.05} distance={20}>
                    <PageHeader
                        title="Identity Verification"
                        subtitle="Manage and review researcher identity verification submissions with AI-powered analysis."
                    />
                </ScrollReveal>
            )}

            {/* AI Health & Stats */}
            <ScrollReveal once={false} delay={0.08} distance={20}>
                <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                    <StatCard title="Total" value={stats.total} icon={ScanFace} color="indigo" />
                    <StatCard title="Pending Review" value={stats.pending} icon={AlertTriangle} color="yellow" />
                    <StatCard title="Approved" value={stats.approved} icon={CheckCircle} color="green" />
                    <StatCard title="Rejected" value={stats.rejected} icon={ShieldAlert} color="red" />
                    <StatCard title="Avg Rating" value={stats.avgRating} icon={Star} color="blue" />
                    <div className={`card p-5 border ${aiHealthy ? 'border-emerald-500/20 bg-emerald-950/10' : 'border-amber-500/20 bg-amber-950/10'}`}>
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-sm text-[var(--text-3)]">AI Pipeline</span>
                            <span className={`p-2 rounded-lg border ${aiHealthy ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-amber-400 bg-amber-500/10 border-amber-500/20'}`}>
                                <Activity className="h-4 w-4" />
                            </span>
                        </div>
                        <div className="text-sm font-semibold" style={{ color: 'var(--text)', fontWeight: 590 }}>
                            {aiHealthy ? 'Healthy' : 'Degraded'}
                        </div>
                        <div className={`text-xs mt-1 ${aiHealthy ? 'text-emerald-500' : 'text-amber-500'}`}>
                            {aiHealthy ? 'All systems operational' : 'Some AI services unavailable'}
                        </div>
                    </div>
                </div>
            </ScrollReveal>

            {/* Advanced Filters */}
            <ScrollReveal once={false} delay={0.1} distance={20}>
                <div className={`flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-[#111214] p-4 border border-white/5 rounded-2xl ${isTab ? 'mt-4' : ''}`}>
                    <div className="relative w-full lg:w-80">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 h-4 w-4" />
                        <input
                            type="text"
                            placeholder="Search by email or username..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-[#0b0d14] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-gray-600"
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                        <div className="relative w-full sm:w-auto min-w-[180px]">
                            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 h-4 w-4" />
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="w-full bg-[#0b0d14] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 appearance-none transition-colors"
                            >
                                <option value="">All Statuses</option>
                                <option value="PENDING_ADMIN_REVIEW">Pending Review</option>
                                <option value="APPROVED">Approved</option>
                                <option value="REJECTED">Rejected</option>
                                <option value="PROCESSING">Processing</option>
                            </select>
                        </div>
                        <div className="relative w-full sm:w-auto min-w-[140px]">
                            <Star className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 h-4 w-4" />
                            <select
                                value={ratingMin}
                                onChange={(e) => setRatingMin(e.target.value)}
                                className="w-full bg-[#0b0d14] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 appearance-none transition-colors"
                            >
                                <option value="">Min Rating</option>
                                <option value="0">0+</option>
                                <option value="3">3+</option>
                                <option value="5">5+</option>
                                <option value="7">7+</option>
                                <option value="9">9+</option>
                            </select>
                        </div>
                        <div className="relative w-full sm:w-auto min-w-[140px]">
                            <Star className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 h-4 w-4" />
                            <select
                                value={ratingMax}
                                onChange={(e) => setRatingMax(e.target.value)}
                                className="w-full bg-[#0b0d14] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 appearance-none transition-colors"
                            >
                                <option value="">Max Rating</option>
                                <option value="3">≤3</option>
                                <option value="5">≤5</option>
                                <option value="7">≤7</option>
                                <option value="9">≤9</option>
                                <option value="10">≤10</option>
                            </select>
                        </div>
                        <button
                            onClick={() => exportMutation.mutate()}
                            disabled={exportMutation.isPending}
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-indigo-500/30 hover:bg-indigo-500/10 text-sm text-white transition-all disabled:opacity-50"
                        >
                            {exportMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                            Export CSV
                        </button>
                        {(searchTerm || statusFilter || ratingMin || ratingMax) && (
                            <button
                                onClick={() => { setSearchTerm(''); setStatusFilter(''); setRatingMin(''); setRatingMax(''); }}
                                className="text-xs text-gray-400 hover:text-white underline transition-colors"
                            >
                                Clear filters
                            </button>
                        )}
                    </div>
                </div>
            </ScrollReveal>

            {/* Bulk Actions Panel */}
            {selectedIds.size > 0 && (
                <ScrollReveal once={false} delay={0.05} distance={10}>
                    <div className="bg-indigo-950/20 border border-indigo-500/20 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <CheckSquare className="h-5 w-5 text-indigo-400" />
                            <span className="text-sm font-bold text-white">{selectedIds.size} selected</span>
                        </div>
                        <div className="flex items-center gap-3">
                            {!showBulkPanel ? (
                                <>
                                    <button
                                        onClick={() => setShowBulkPanel(true)}
                                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-colors"
                                    >
                                        <Zap className="h-4 w-4" /> Bulk Review
                                    </button>
                                    <button
                                        onClick={() => setSelectedIds(new Set())}
                                        className="text-xs text-gray-400 hover:text-white transition-colors"
                                    >
                                        Clear
                                    </button>
                                </>
                            ) : (
                                <div className="flex items-center gap-3">
                                    <input
                                        type="text"
                                        placeholder="Bulk feedback / reason..."
                                        value={bulkFeedback}
                                        onChange={(e) => setBulkFeedback(e.target.value)}
                                        className="bg-[#0b0d14] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 w-64"
                                    />
                                    <button
                                        onClick={() => bulkReviewMutation.mutate({ reportIds: Array.from(selectedIds), approved: true, feedback: bulkFeedback || 'Bulk approved.' })}
                                        disabled={bulkReviewMutation.isPending}
                                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition-colors disabled:opacity-50"
                                    >
                                        {bulkReviewMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                                        Approve All
                                    </button>
                                    <button
                                        onClick={() => {
                                            if (!bulkFeedback.trim()) {
                                                toast.warning('Please provide feedback for bulk rejection.');
                                                return;
                                            }
                                            bulkReviewMutation.mutate({ reportIds: Array.from(selectedIds), approved: false, feedback: bulkFeedback });
                                        }}
                                        disabled={bulkReviewMutation.isPending}
                                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition-colors disabled:opacity-50"
                                    >
                                        {bulkReviewMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldAlert className="h-4 w-4" />}
                                        Reject All
                                    </button>
                                    <button
                                        onClick={() => setShowBulkPanel(false)}
                                        className="text-xs text-gray-400 hover:text-white transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </ScrollReveal>
            )}

            {/* Table */}
            <ScrollReveal once={false} delay={0.15} distance={20}>
                <div className="bg-[#111214] border border-white/5 rounded-2xl overflow-hidden">
                    {isLoading ? (
                        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
                    ) : kycReports.length === 0 ? (
                        <EmptyState 
                            icon={ScanFace} 
                            title="No KYC submissions found" 
                            description="There are currently no KYC submissions matching your filters." 
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="bg-white/[0.03] text-gray-400 border-b border-white/5">
                                    <tr>
                                        <th className="px-4 py-4">
                                            <button onClick={toggleSelectAll} className="text-gray-400 hover:text-white transition-colors">
                                                {selectedIds.size === kycReports.length && kycReports.length > 0 ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                                            </button>
                                        </th>
                                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">User</th>
                                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">AI Rating</th>
                                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Risk</th>
                                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider text-right">Submitted</th>
                                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {kycReports.map(r => (
                                        <tr 
                                            key={r.report_id} 
                                            onClick={() => navigate(`/admin/kyc/${r.report_id}`)}
                                            className="hover:bg-white/[0.03] transition-colors cursor-pointer group"
                                        >
                                            <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                                                <button 
                                                    onClick={() => toggleSelect(r.report_id)}
                                                    className="text-gray-400 hover:text-white transition-colors"
                                                >
                                                    {selectedIds.has(r.report_id) ? <CheckSquare className="h-4 w-4 text-indigo-400" /> : <Square className="h-4 w-4" />}
                                                </button>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0 border border-indigo-500/20">
                                                        <User className="h-4 w-4 text-indigo-400" />
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-white text-sm">{r.user_full_name || 'Unknown'}</div>
                                                        <div className="text-gray-500 text-xs mt-0.5 flex items-center gap-1">
                                                            <Mail className="h-3 w-3" />
                                                            {r.user_email || 'No email'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                {getStatusBadge(r.overall_status)}
                                            </td>
                                            <td className="px-6 py-4">
                                                {r.verification_rating != null ? (
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-16 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                                                            <div 
                                                                className={`h-full rounded-full ${r.verification_rating >= 8 ? 'bg-emerald-400' : r.verification_rating >= 5 ? 'bg-amber-400' : 'bg-red-400'}`}
                                                                style={{ width: `${(r.verification_rating / 10) * 100}%` }}
                                                            />
                                                        </div>
                                                        <span className={`font-bold text-sm ${getRatingColor(r.verification_rating)}`}>
                                                            {r.verification_rating.toFixed(1)}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-600 italic text-xs">Processing...</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                {r.risk_level ? (
                                                    <span className={`text-xs font-bold uppercase tracking-wider ${getRiskColor(r.risk_level)}`}>
                                                        {r.risk_level}
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-600">—</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-right text-gray-500 text-xs">
                                                {new Date(r.submitted_at).toLocaleDateString()}
                                                <div className="text-gray-600 text-[10px] mt-0.5">
                                                    {new Date(r.submitted_at).toLocaleTimeString()}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <ChevronRight className="h-4 w-4 text-gray-600 group-hover:text-indigo-400 transition-colors inline-block" />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </ScrollReveal>
        </div>
    );
}
