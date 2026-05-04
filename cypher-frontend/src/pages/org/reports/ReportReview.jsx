import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { reportsApi, programsApi } from '../../../api';
import { PageHeader, StatusBadge, SeverityBadge, EmptyState } from '../../../components/common';
import { FileText, CheckCircle, XCircle, AlertTriangle, Lock, Unlock, Shield, Zap, Fingerprint, Activity, ChevronRight, MessageSquare, Database, ArrowRight, Loader2, Search, Download } from 'lucide-react';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { PremiumCard, PremiumStatBox, PremiumShimmer, PremiumDropdown } from '../../../components/PremiumUI';
import { StaggerChildren, ScrollReveal } from '../../../components/animation';
import { motion, AnimatePresence } from 'framer-motion';

export default function OrgReportReview() {
    const [rejectingId, setRejectingId] = useState(null);
    const [rejectionReason, setRejectionReason] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [filterProgram, setFilterProgram] = useState('');
    const [filterSeverity, setFilterSeverity] = useState('');
    const [exportingId, setExportingId] = useState(null);
    const queryClient = useQueryClient();

    const handleExportPdf = async (reportId) => {
        setExportingId(reportId);
        try {
            const response = await reportsApi.exportPdf(reportId);
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const a = document.createElement('a');
            a.href = url;
            a.download = `report-${reportId.slice(0, 8)}.pdf`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch {
            toast.error('Failed to export PDF');
        } finally {
            setExportingId(null);
        }
    };

    const { data: reportsData, isLoading } = useQuery({
        queryKey: ['orgReports'],
        queryFn: async () => {
            const res = await reportsApi.list({ page: 1, page_size: 100 });
            return res.data;
        },
    });

    const { data: programsData } = useQuery({
        queryKey: ['orgPrograms', 1],
        queryFn: async () => (await programsApi.list({ page: 1, page_size: 100 })).data,
    });

    const programsList = programsData?.items || [];
    const reports = (reportsData?.items || []).filter(r => r.status === 'ACCEPTED');

    const filteredReports = reports.filter(r => {
        // Search filter
        if (searchQuery && !r.title.toLowerCase().includes(searchQuery.toLowerCase()) && !r.report_id.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        // Program filter
        if (filterProgram && r.program_id !== filterProgram) return false;
        // Severity filter (check bugs inside report)
        if (filterSeverity) {
            const hasSeverity = r.bugs?.some(b => (b.final_severity || b.reported_severity) === filterSeverity);
            if (!hasSeverity) return false;
        }
        return true;
    });

    const handleAccept = async (reportId) => {
        try {
            await reportsApi.orgReview(reportId, { decision: 'ACCEPT' });
            toast.success('Report accepted.');
            queryClient.invalidateQueries({ queryKey: ['orgReports'] });
        } catch (err) {
            toast.error(err.userMessage || 'Failed to authorize report');
        }
    };

    const handleApproveDisclosure = async (reportId) => {
        try {
            await reportsApi.approveDisclosure(reportId);
            toast.success('Disclosure approved.');
            queryClient.invalidateQueries({ queryKey: ['orgReports'] });
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to approve disclosure');
        }
    };

    const handleDenyDisclosure = async (reportId) => {
        const reason = window.prompt('Reason for denying disclosure:');
        if (!reason) return;
        try {
            await reportsApi.denyDisclosure(reportId, { reason });
            toast.success('Disclosure denied.');
            queryClient.invalidateQueries({ queryKey: ['orgReports'] });
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to deny disclosure');
        }
    };

    const handleReject = async (reportId) => {
        if (!rejectionReason.trim()) {
            toast.error('Rejection reason required.');
            return;
        }
        try {
            await reportsApi.orgReview(reportId, { decision: 'REJECT', rejection_reason: rejectionReason });
            toast.success('Report rejected and sent for dispute review.');
            setRejectingId(null);
            setRejectionReason('');
            queryClient.invalidateQueries({ queryKey: ['orgReports'] });
        } catch (err) {
            toast.error(err.userMessage || 'Failed to reject finding');
        }
    };

    if (isLoading) {
        return (
            <div className="space-y-10">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-32 rounded-3xl" />)}
                </div>
                <PremiumShimmer className="h-[600px] rounded-[48px]" />
            </div>
        );
    }

    const totalBugs = reports.reduce((acc, r) => acc + (r.total_bugs_submitted || 0), 0);

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader
                title="Report Review"
                subtitle="Review and approve reports that have been triaged by the team."
            />

            <ScrollReveal delay={0.05}>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6">
                    <PremiumStatBox
                        title="All Triaged"
                        value={reports.length}
                        icon={Activity}
                        color="indigo"
                        trend="PRIORITY"
                        onClick={() => { setSearchQuery(''); setFilterProgram(''); setFilterSeverity(''); }}
                    />
                    <PremiumStatBox
                        title="Critical Findings"
                        value={reports.filter(r => r.bugs?.some(b => (b.final_severity || b.reported_severity) === 'CRITICAL')).length}
                        icon={Shield}
                        color="emerald"
                        trend="Critical"
                        onClick={() => setFilterSeverity('CRITICAL')}
                    />
                    <PremiumStatBox
                        title="Total Bugs"
                        value={totalBugs}
                        icon={Zap}
                        color="amber"
                        trend="ACTIVE"
                        onClick={() => toast.info(`${totalBugs} vulnerabilities awaiting your confirmation.`)}
                    />
                    <PremiumStatBox
                        title="Security Wallet"
                        value="$42,500"
                        icon={Database}
                        color="purple"
                        trend="STABLE"
                        onClick={() => window.location.href = '/org/wallet'}
                    />
                </div>
            </ScrollReveal>

            <ScrollReveal delay={0.1}>
            <div className="flex flex-col lg:flex-row justify-between items-center gap-4 sm:gap-6 p-4 sm:p-6 bg-white/[0.02] border border-white/5 rounded-[24px] sm:rounded-[32px]">
                <div className="flex flex-wrap items-center gap-4 w-full">
                    <div className="relative group flex-1 min-w-[200px]">
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-indigo-400 transition-colors" size={18} />
                        <input 
                            type="text" 
                            placeholder="SEARCH REPORTS..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="bg-black/60 border border-white/5 rounded-2xl pl-14 pr-8 py-4 text-xs font-semibold uppercase tracking-widest outline-none focus:border-indigo-500/50 transition-all w-full placeholder-zinc-500 text-white shadow-2xl"
                        />
                    </div>
                    <PremiumDropdown
                        placeholder="All Programs"
                        className="min-w-[220px]"
                        options={[
                            { label: 'ALL PROGRAMS', value: '' },
                            ...programsList.map(p => ({ label: p.title, value: p.program_id }))
                        ]}
                        value={filterProgram}
                        onChange={(val) => setFilterProgram(val)}
                    />
                    <PremiumDropdown
                        placeholder="Any Severity"
                        className="min-w-[170px]"
                        options={[
                            { label: 'ANY SEVERITY', value: '' },
                            { label: 'CRITICAL', value: 'CRITICAL' },
                            { label: 'HIGH', value: 'HIGH' },
                            { label: 'MEDIUM', value: 'MEDIUM' },
                            { label: 'LOW', value: 'LOW' },
                        ]}
                        value={filterSeverity}
                        onChange={(val) => setFilterSeverity(val)}
                    />
                    {(searchQuery || filterProgram || filterSeverity) && (
                        <button 
                            onClick={() => { setSearchQuery(''); setFilterProgram(''); setFilterSeverity(''); }}
                            className="bg-white/5 hover:bg-red-500/10 text-gray-500 hover:text-red-400 border border-white/10 rounded-2xl px-6 py-4 text-xs font-semibold uppercase tracking-widest transition-all"
                        >
                            CLEAR
                        </button>
                    )}
                </div>
            </div>
            </ScrollReveal>

            {filteredReports.length === 0 ? (
                <PremiumCard>
                    <EmptyState
                        icon={Shield}
                        title={searchQuery || filterProgram || filterSeverity ? "NO MATCHING REPORTS" : "ALL REVIEWS COMPLETED"}
                        description={searchQuery || filterProgram || filterSeverity ? "Adjust your filters to discover other triaged findings." : "All triaged reports have been processed. Your system is secure."}
                        action={(searchQuery || filterProgram || filterSeverity) && (
                            <button onClick={() => { setSearchQuery(''); setFilterProgram(''); setFilterSeverity(''); }} className="px-10 py-4 bg-indigo-600 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest mt-6">CLEAR FILTERS</button>
                        )}
                    />
                </PremiumCard>
            ) : (
                <StaggerChildren className="space-y-6">
                    {filteredReports.map((report) => (
                        <motion.div 
                            key={report.report_id}
                            className="group bg-[#0f1113] border border-white/5 rounded-[32px] sm:rounded-[48px] overflow-hidden transition-all hover:bg-white/[0.02]"
                        >
                            <div className="p-6 sm:p-10 border-b border-white/5 flex flex-col sm:flex-row items-start justify-between gap-6 sm:gap-12 bg-white/[0.01]">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-4">
                                        <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                                            <Fingerprint size={20} className="sm:size-6" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg sm:text-xl font-semibold text-white uppercase tracking-tighter leading-none mb-2 group-hover:text-indigo-400 transition-colors truncate max-w-[200px] sm:max-w-none" title={report.title}>{report.title}</h3>
                                            <div className="text-xs sm:text-xs font-semibold text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                                                <Activity size={10} className="sm:size-3" />
                                                 VERIFIED &bull; {report.submitted_at && format(new Date(report.submitted_at), 'MMM d, yyyy').toUpperCase()} &bull; {report.program_title}
                                             </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 leading-none pt-4 sm:pt-0 border-t sm:border-none border-white/5">
                                    <StatusBadge status={report.status} />
                                    {report.quality_score_overall != null && (
                                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                            report.quality_score_overall >= 4 ? 'bg-emerald-500/20 text-emerald-400' :
                                            report.quality_score_overall >= 3 ? 'bg-yellow-500/20 text-yellow-400' :
                                            'bg-red-500/20 text-red-400'
                                        }`}>Quality {report.quality_score_overall.toFixed(1)}/5</span>
                                    )}
                                    <div className="text-xs font-medium text-indigo-400/60 font-mono">ID: {report.report_id.substring(0, 10)}</div>
                                    <button
                                        onClick={() => handleExportPdf(report.report_id)}
                                        disabled={exportingId === report.report_id}
                                        className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl text-xs font-semibold uppercase tracking-widest text-zinc-400 hover:text-white transition-all disabled:opacity-50"
                                    >
                                        {exportingId === report.report_id
                                            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            : <Download className="h-3.5 w-3.5" />}
                                        {exportingId === report.report_id ? 'Exporting...' : 'Export PDF'}
                                    </button>
                                </div>
                            </div>

                            <div className="p-6 sm:p-10 space-y-8">
                                {report.payment_unlocked === false ? (
                                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-[32px] overflow-hidden shadow-2xl shadow-amber-500/5">
                                        <div className="flex items-center gap-6 px-10 py-5 bg-amber-500/10 border-b border-amber-500/10">
                                            <div className="h-10 w-10 rounded-2xl bg-amber-500/20 flex items-center justify-center text-amber-500 shrink-0 border border-amber-500/20 shadow-lg">
                                                <Lock size={20} />
                                            </div>
                                            <div className="flex-1">
                                                <div className="text-xs font-semibold text-white uppercase tracking-widest mb-1">Report Locked</div>
                                                <div className="text-xs font-semibold text-amber-500/60 uppercase tracking-widest italic">Approve this report to unlock the full details</div>
                                            </div>
                                            <Zap className="text-amber-500/20 hidden sm:block" size={24} />
                                        </div>
                                        {report.preview_summary && (
                                            <div className="p-10 flex gap-8">
                                                <div className="w-1 bg-amber-500/20 rounded-full" />
                                                <div className="flex-1">
                                                    <p className="text-xs font-semibold text-indigo-400/40 uppercase tracking-widest mb-4 italic">Partial Preview Summary</p>
                                                    <p className="text-sm font-semibold text-gray-300 uppercase leading-relaxed tracking-tight italic drop-shadow-sm">{report.preview_summary}</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : report.payment_unlocked === true ? (
                                    <div className="flex items-center gap-4 px-8 py-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl sm:rounded-3xl leading-none">
                                        <Unlock className="text-emerald-500" size={16} />
                                        <span className="text-xs font-semibold text-emerald-400 uppercase tracking-widest">Report Details Unlocked</span>
                                    </div>
                                ) : null}

                                {report.bugs && report.bugs.length > 0 && (
                                    <div className="space-y-4">
                                        <div className="text-xs font-semibold text-indigo-400/80 uppercase tracking-widest px-8 leading-none">Reported Bugs</div>
                                        <div className="space-y-3">
                                            {report.bugs.map((bug) => (
                                                <div key={bug.bug_id} className="flex flex-col sm:flex-row sm:items-center justify-between p-6 sm:px-8 sm:py-4 bg-black/40 border border-white/5 rounded-2xl hover:bg-white/[0.04] transition-all gap-4">
                                                    <div className="flex items-center gap-4">
                                                        <Zap size={14} className="text-indigo-500/40 shrink-0" />
                                                        <div className="min-w-0">
                                                            <span className="text-sm font-semibold text-white uppercase tracking-tight block truncate sm:inline">{bug.bug_title}</span>
                                                            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest px-2 py-0.5 bg-white/5 rounded border border-white/5 sm:ml-4">{bug.bug_type}</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center justify-between sm:justify-end gap-6 sm:gap-8 pt-4 sm:pt-0 border-t sm:border-none border-white/5">
                                                        <SeverityBadge severity={bug.final_severity || bug.reported_severity} />
                                                        <StatusBadge status={bug.status} size="sm" />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="pt-6 border-t border-white/5">
                                    {rejectingId === report.report_id ? (
                                        <motion.div 
                                            initial={{ opacity: 0, scale: 0.98 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            className="space-y-6 bg-red-500/5 border border-red-500/10 rounded-[32px] p-8"
                                        >
                                            <div className="flex items-center gap-4 mb-2 leading-none">
                                                <XCircle className="text-red-500" size={20} />
                                                <span className="text-xs font-semibold text-red-400 uppercase tracking-widest">Explain Rejection</span>
                                            </div>
                                            <textarea
                                                value={rejectionReason}
                                                onChange={(e) => setRejectionReason(e.target.value)}
                                                placeholder="DESCRIBE WHY YOU ARE REJECTING THIS REPORT..."
                                                rows={3}
                                                className="w-full bg-black/40 border border-white/10 rounded-2xl p-6 text-sm text-white font-semibold uppercase tracking-tight outline-none focus:border-red-500/30 transition-all placeholder:text-zinc-500"
                                            />
                                            <div className="flex gap-4">
                                                <button
                                                    onClick={() => handleReject(report.report_id)}
                                                    className="px-10 py-5 bg-red-600 hover:bg-red-500 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest transition-all shadow-xl shadow-red-600/30 flex items-center gap-3"
                                                >
                                                    <CheckCircle size={16} />
                                                    REJECT REPORT
                                                </button>
                                                <button
                                                    onClick={() => { setRejectingId(null); setRejectionReason(''); }}
                                                    className="px-10 py-5 bg-white/5 hover:bg-white/10 text-zinc-500 hover:text-white rounded-2xl text-xs font-semibold uppercase tracking-widest transition-all border border-white/5"
                                                >
                                                    CANCEL
                                                </button>
                                            </div>
                                        </motion.div>
                                    ) : (
                                        <div className="flex flex-col gap-3">
                                            <div className="flex flex-col sm:flex-row gap-4">
                                                <button
                                                    onClick={() => handleAccept(report.report_id)}
                                                    className="w-full sm:w-auto px-12 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-4 group/btn"
                                                >
                                                    <CheckCircle size={16} className="group-hover/btn:scale-110 transition-transform" />
                                                    APPROVE REPORT
                                                </button>
                                                <button
                                                    onClick={() => { setRejectingId(report.report_id); setRejectionReason(''); }}
                                                    className="w-full sm:w-auto px-12 py-5 bg-white/5 hover:bg-red-600/10 text-zinc-500 hover:text-red-400 rounded-2xl text-xs font-semibold uppercase tracking-widest transition-all border border-white/10 hover:border-red-500/30 flex items-center justify-center gap-4"
                                                >
                                                    <XCircle size={16} />
                                                    REJECT REPORT
                                                </button>
                                            </div>
                                            {/* B2: Disclosure controls */}
                                            {report.disclosure_requested_at && !report.disclosure_approved_at && (
                                                <div className="flex items-center gap-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                                                    <AlertTriangle size={14} className="text-amber-400 shrink-0" />
                                                    <span className="text-xs text-amber-400 font-medium flex-1">Researcher requested public disclosure</span>
                                                    <button onClick={() => handleApproveDisclosure(report.report_id)}
                                                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-all">
                                                        Approve
                                                    </button>
                                                    <button onClick={() => handleDenyDisclosure(report.report_id)}
                                                        className="px-3 py-1.5 bg-red-600/20 hover:bg-red-600/40 text-red-400 rounded-lg text-xs font-semibold transition-all border border-red-500/20">
                                                        Deny
                                                    </button>
                                                </div>
                                            )}
                                            {report.disclosure_approved_at && (
                                                <div className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                                                    <CheckCircle size={13} className="text-emerald-400" />
                                                    <span className="text-xs text-emerald-400 font-medium">Disclosure approved</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </StaggerChildren>
            )}
        </div>
    );
}
