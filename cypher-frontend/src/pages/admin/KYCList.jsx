import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, orgsApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState, StatCard } from '../../components/common.jsx';
import { 
    ScanFace, CheckCircle, AlertTriangle, Search, Filter, 
    ShieldAlert, ShieldCheck, Star, ChevronRight, User, Mail,
    Download, Zap, CheckSquare, Square, Loader2, Activity,
    Building2, XCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ScrollReveal } from '../../components/animation';
import { toast } from 'react-toastify';

export default function KYCList({ isTab }) {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [riskFilter, setRiskFilter] = useState('');
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [bulkFeedback, setBulkFeedback] = useState('');
    const [showBulkPanel, setShowBulkPanel] = useState(false);

    // Org inline review state
    const [actionOrg, setActionOrg] = useState(null);
    const [orgFeedback, setOrgFeedback] = useState('');

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearchTerm(searchTerm.trim()), 250);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const { data: kycData, isLoading: kycLoading } = useQuery({
        queryKey: ['kyc-queue', statusFilter, riskFilter, debouncedSearchTerm],
        queryFn: () => adminApi.getKYCQueue({ 
            status: statusFilter || undefined, 
            risk_level: riskFilter || undefined,
            search: debouncedSearchTerm || undefined,
            page: 1, 
            page_size: 100 
        }).then(r => r.data),
    });

    const { data: orgsData, isLoading: orgsLoading } = useQuery({
        queryKey: ['admin-org-pending-verifications'],
        queryFn: () => orgsApi.getPendingVerifications().then(r => r.data),
        refetchInterval: 15000,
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

    const orgReviewMutation = useMutation({
        mutationFn: ({ orgId, approved, feedback }) =>
            orgsApi.adminVerify(orgId, { approved, feedback }),
        onSuccess: (_, vars) => {
            toast.success(vars.approved ? 'Organization verified ✅' : 'Organization rejected ❌');
            setActionOrg(null);
            setOrgFeedback('');
            queryClient.invalidateQueries(['admin-org-pending-verifications']);
            queryClient.invalidateQueries(['admin-organizations']);
            queryClient.invalidateQueries(['admin-organizations-list']);
        },
        onError: (err) => {
            toast.error(err?.response?.data?.detail || 'Failed to review organization');
        },
    });

    const kycReports = kycData?.items || [];
    const rawOrgs = orgsData || [];

    // Filter orgs client-side to match active filters
    const filteredOrgs = rawOrgs.filter(o => {
        // Status filter: only SUBMITTED orgs are returned by the API,
        // so they only show when filter is empty or PENDING_ADMIN_REVIEW
        if (statusFilter && statusFilter !== 'PENDING_ADMIN_REVIEW') return false;
        // Search filter
        if (debouncedSearchTerm) {
            const term = debouncedSearchTerm.toLowerCase();
            const nameMatch = (o.name || '').toLowerCase().includes(term);
            const emailMatch = (o.billing_contact_email || '').toLowerCase().includes(term);
            const legalMatch = (o.legal_company_name || '').toLowerCase().includes(term);
            return nameMatch || emailMatch || legalMatch;
        }
        return true;
    });

    // Build unified items list
    const unifiedItems = [
        ...kycReports.map(r => ({ type: 'kyc', data: r, key: r.report_id })),
        ...filteredOrgs.map(o => ({ type: 'org', data: o, key: o.organization_id })),
    ].sort((a, b) => {
        const aDate = new Date(a.data.submitted_at || a.data.created_at || 0);
        const bDate = new Date(b.data.submitted_at || b.data.created_at || 0);
        return bDate - aDate;
    });

    const isLoading = kycLoading || orgsLoading;

    const stats = {
        total: kycReports.length + filteredOrgs.length,
        pending: kycReports.filter(r => r.overall_status === 'PENDING_ADMIN_REVIEW').length + filteredOrgs.length,
        approved: kycReports.filter(r => r.overall_status === 'APPROVED').length,
        rejected: kycReports.filter(r => r.overall_status === 'REJECTED').length,
    };

    const toggleSelect = (id) => {
        const next = new Set(selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedIds(next);
    };

    const toggleSelectAll = () => {
        const selectableKycIds = unifiedItems
            .filter(item => item.type === 'kyc')
            .map(item => item.data.report_id);
        if (selectedIds.size === selectableKycIds.length && selectableKycIds.length > 0) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(selectableKycIds));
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

    const getRiskColor = (risk) => {
        if (risk === 'LOW') return 'text-emerald-400';
        if (risk === 'MEDIUM') return 'text-amber-400';
        return 'text-red-400';
    };

    const aiHealthy = aiHealth?.status === 'ok';

    const handleOrgConfirm = () => {
        if (actionOrg.action === 'reject' && !orgFeedback.trim()) {
            toast.warning('Please provide a rejection reason.');
            return;
        }
        orgReviewMutation.mutate({
            orgId: actionOrg.org.organization_id,
            approved: actionOrg.action === 'approve',
            feedback: orgFeedback || (actionOrg.action === 'approve' ? 'Organization verified.' : 'Organization rejected.'),
        });
    };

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
                    <StatCard title="Approval Rate" value={`${((stats.approved / (stats.approved + stats.rejected || 1)) * 100).toFixed(0)}%`} icon={Star} color="blue" />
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
                            placeholder="Search by email, username or org name..."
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
                        <div className="relative w-full sm:w-auto min-w-[160px]">
                            <ShieldAlert className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 h-4 w-4" />
                            <select
                                value={riskFilter}
                                onChange={(e) => setRiskFilter(e.target.value)}
                                className="w-full bg-[#0b0d14] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 appearance-none transition-colors"
                            >
                                <option value="">All Risk Levels</option>
                                <option value="LOW">Low Risk</option>
                                <option value="MEDIUM">Medium Risk</option>
                                <option value="HIGH">High Risk</option>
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
                        {(searchTerm || statusFilter || riskFilter) && (
                            <button
                                onClick={() => { setSearchTerm(''); setStatusFilter(''); setRiskFilter(''); }}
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
                    ) : unifiedItems.length === 0 ? (
                        <EmptyState 
                            icon={ScanFace} 
                            title="No verification requests found" 
                            description="There are currently no KYC or organization verification requests matching your filters." 
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="bg-white/[0.03] text-gray-400 border-b border-white/5">
                                    <tr>
                                        <th className="px-4 py-4">
                                            <button onClick={toggleSelectAll} className="text-gray-400 hover:text-white transition-colors">
                                                {selectedIds.size > 0 && selectedIds.size === unifiedItems.filter(i => i.type === 'kyc').length ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                                            </button>
                                        </th>
                                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Entity</th>
                                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">AI Result</th>
                                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Risk</th>
                                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider text-right">Submitted</th>
                                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {unifiedItems.map(item => {
                                        if (item.type === 'kyc') {
                                            const r = item.data;
                                            return (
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
                                                        {r.ai_summary ? (
                                                            <div className="flex items-center gap-2">
                                                                <span className={`font-black text-[10px] uppercase tracking-widest px-2 py-0.5 rounded border ${
                                                                    r.ai_summary === 'ACCEPTED' ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20' : 'bg-red-500/5 text-red-400 border-red-500/20'
                                                                }`}>
                                                                    {r.ai_summary}
                                                                </span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-gray-600 italic text-[10px] uppercase">Processing...</span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        {r.risk_level ? (
                                                            <span className={`text-[10px] font-black uppercase tracking-widest ${getRiskColor(r.risk_level)}`}>
                                                                {r.risk_level}
                                                            </span>
                                                        ) : (
                                                            <span className="text-gray-600">—</span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 text-right text-gray-500 text-xs font-mono">
                                                        {new Date(r.submitted_at).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <ChevronRight className="h-4 w-4 text-gray-600 group-hover:text-indigo-400 transition-colors inline-block" />
                                                    </td>
                                                </tr>
                                            );
                                        }

                                        // Organization row
                                        const o = item.data;
                                        return (
                                            <tr 
                                                key={o.organization_id}
                                                className="hover:bg-white/[0.03] transition-colors group"
                                            >
                                                <td className="px-4 py-4">
                                                    <span className="inline-block w-4" />
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0 border border-amber-500/20">
                                                            <Building2 className="h-4 w-4 text-amber-400" />
                                                        </div>
                                                        <div>
                                                            <div className="font-bold text-white text-sm">{o.name}</div>
                                                            <div className="text-gray-500 text-xs mt-0.5 flex items-center gap-1">
                                                                <Mail className="h-3 w-3" />
                                                                {o.billing_contact_email || 'No billing email'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    {getStatusBadge('PENDING_ADMIN_REVIEW')}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded border bg-amber-500/5 text-amber-400 border-amber-500/20">
                                                        ORG REQUEST
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="text-gray-600">—</span>
                                                </td>
                                                <td className="px-6 py-4 text-right text-gray-500 text-xs font-mono">
                                                    {o.created_at ? new Date(o.created_at).toLocaleDateString() : '—'}
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            onClick={() => { setActionOrg({ org: o, action: 'approve' }); setOrgFeedback(''); }}
                                                            disabled={orgReviewMutation.isPending}
                                                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold transition-colors disabled:opacity-50"
                                                        >
                                                            <CheckCircle className="h-3 w-3" /> Verify
                                                        </button>
                                                        <button
                                                            onClick={() => { setActionOrg({ org: o, action: 'reject' }); setOrgFeedback(''); }}
                                                            disabled={orgReviewMutation.isPending}
                                                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold transition-colors disabled:opacity-50"
                                                        >
                                                            <XCircle className="h-3 w-3" /> Reject
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </ScrollReveal>

            {/* Org Review Modal */}
            {actionOrg && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
                    <div className="bg-[#111214] border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl">
                        <h3 className="text-base font-semibold text-white mb-2">
                            {actionOrg.action === 'approve' ? 'Verify Organization' : 'Reject Organization'}
                        </h3>
                        <p className="text-sm text-gray-400 mb-4">
                            {actionOrg.action === 'approve'
                                ? `Approve "${actionOrg.org.name}"? This will mark the organization as verified.`
                                : `Reject "${actionOrg.org.name}"? You must provide a reason.`}
                        </p>

                        <div className="space-y-3 mb-5">
                            <div className="bg-white/[0.03] rounded-xl p-3 border border-white/5">
                                <div className="text-xs text-gray-500 mb-1">Legal Company Name</div>
                                <div className="text-sm text-white font-medium">{actionOrg.org.legal_company_name || 'Not provided'}</div>
                            </div>
                            <div className="bg-white/[0.03] rounded-xl p-3 border border-white/5">
                                <div className="text-xs text-gray-500 mb-1">Registration / Tax ID</div>
                                <div className="text-sm text-white font-medium">{actionOrg.org.registration_number || actionOrg.org.tax_id || 'Not provided'}</div>
                            </div>
                            <div className="bg-white/[0.03] rounded-xl p-3 border border-white/5">
                                <div className="text-xs text-gray-500 mb-1">Representative</div>
                                <div className="text-sm text-white font-medium">{actionOrg.org.legal_representative_name || 'Not provided'}</div>
                            </div>
                        </div>

                        {actionOrg.action === 'reject' && (
                            <div className="mb-5">
                                <label className="block text-xs font-semibold text-gray-400 mb-1.5">
                                    Rejection reason <span className="text-red-400">*</span>
                                </label>
                                <textarea
                                    value={orgFeedback}
                                    onChange={e => setOrgFeedback(e.target.value)}
                                    rows={3}
                                    placeholder="e.g. Documents are incomplete, invalid registration number..."
                                    className="w-full bg-gray-800 border border-gray-600 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-indigo-500 resize-none"
                                />
                            </div>
                        )}

                        <div className="flex gap-3">
                            <button
                                onClick={() => { setActionOrg(null); setOrgFeedback(''); }}
                                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-600 text-gray-300 hover:text-white text-sm transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleOrgConfirm}
                                disabled={orgReviewMutation.isPending || (actionOrg.action === 'reject' && !orgFeedback.trim())}
                                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors disabled:opacity-50 ${
                                    actionOrg.action === 'approve'
                                        ? 'bg-emerald-600 hover:bg-emerald-500'
                                        : 'bg-red-600 hover:bg-red-500'
                                }`}
                            >
                                {orgReviewMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                                {actionOrg.action === 'approve' ? 'Confirm Verify' : 'Confirm Reject'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
