import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { reportsApi } from '../../../api';
import { PageHeader, StatusBadge, SeverityBadge, EmptyState } from '../../../components/common';
import { FileText, CheckCircle, XCircle, AlertTriangle, Lock, Unlock, Shield, Zap, Fingerprint, Activity, ChevronRight, MessageSquare, Database, ArrowRight, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';

export default function OrgReportReview() {
    const [rejectingId, setRejectingId] = useState(null);
    const [rejectionReason, setRejectionReason] = useState('');
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ['orgReports'],
        queryFn: async () => {
            const res = await reportsApi.list({ page: 1, page_size: 100 });
            return res.data;
        },
    });

    const reports = (data?.items || []).filter(r => r.status === 'ACCEPTED');

    const handleAccept = async (reportId) => {
        try {
            await reportsApi.orgReview(reportId, { decision: 'ACCEPT' });
            toast.success('Protocol integrity confirmed. Report accepted.');
            queryClient.invalidateQueries({ queryKey: ['orgReports'] });
        } catch (err) {
            toast.error(err.userMessage || 'Failed to authorize report');
        }
    };

    const handleReject = async (reportId) => {
        if (!rejectionReason.trim()) {
            toast.error('Rejection reason required for structural refusal.');
            return;
        }
        try {
            await reportsApi.orgReview(reportId, { decision: 'REJECT', rejection_reason: rejectionReason });
            toast.success('Finding rejected. Escalated to dispute sector.');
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

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader
                title="Structural Integrity Audit"
                subtitle="Evaluate triaged vulnerability findings, authorize protocol remediation, and manage bounty disbursement."
            />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                <PremiumStatBox title="Awaiting Audit" value={reports.length} icon={Activity} color="indigo" trend="PRIORITY" />
                <PremiumStatBox title="Triaged Consensus" value={reports.length} icon={Shield} color="emerald" trend="VERIFIED" />
                <PremiumStatBox title="Vulnerabilities" value={reports.reduce((acc, r) => acc + (r.total_bugs_submitted || 0), 0)} icon={Zap} color="amber" trend="ACTIVE" />
                <PremiumStatBox title="Security Budget" value="$42,500" icon={Database} color="purple" trend="STABLE" />
            </div>

            {reports.length === 0 ? (
                <PremiumCard>
                    <EmptyState
                        icon={Shield}
                        title="STRUCTURAL INTEGRITY SECURED"
                        description="All triaged findings have been processed. Systems are operating within optimal parameters."
                    />
                </PremiumCard>
            ) : (
                <div className="space-y-6">
                    {reports.map((report) => (
                        <motion.div 
                            key={report.report_id}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            className="group bg-[#0f1113] border border-white/5 rounded-[32px] sm:rounded-[48px] overflow-hidden transition-all hover:bg-white/[0.02]"
                        >
                            <div className="p-6 sm:p-10 border-b border-white/5 flex flex-col sm:flex-row items-start justify-between gap-6 sm:gap-12 bg-white/[0.01]">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-4">
                                        <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                                            <Fingerprint size={20} className="sm:size-6" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg sm:text-xl font-black text-white uppercase tracking-tighter leading-none mb-2 group-hover:text-indigo-400 transition-colors truncate max-w-[200px] sm:max-w-none" title={report.title}>{report.title}</h3>
                                            <div className="text-[9px] sm:text-[10px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                                                <Activity size={10} className="sm:size-3" />
                                                NODE_VERIFIED &bull; {report.submitted_at && format(new Date(report.submitted_at), 'MMM d, yyyy').toUpperCase()}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 leading-none pt-4 sm:pt-0 border-t sm:border-none border-white/5">
                                    <StatusBadge status={report.status} />
                                    <div className="text-[8px] sm:text-[9px] font-black text-gray-700 uppercase tracking-widest">RID_{report.report_id.substring(0, 10)}</div>
                                </div>
                            </div>

                            <div className="p-6 sm:p-10 space-y-8">
                                {report.payment_unlocked === false ? (
                                    <div className="bg-amber-500/5 border border-amber-500/10 rounded-2xl sm:rounded-3xl overflow-hidden">
                                        <div className="flex flex-col sm:flex-row sm:items-center gap-4 px-6 sm:px-8 py-4 bg-amber-500/10 border-b border-amber-500/10 leading-none">
                                            <div className="flex items-center gap-3">
                                                <Lock className="text-amber-500" size={16} />
                                                <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Structural Payload Locked</span>
                                            </div>
                                            <div className="sm:ml-auto flex items-center gap-2">
                                                <Zap className="text-amber-500" size={12} />
                                                <span className="text-[9px] font-black text-amber-500/60 uppercase tracking-widest italic">Authorize Sync to Protocol</span>
                                            </div>
                                        </div>
                                        {report.preview_summary && (
                                            <div className="px-6 sm:px-8 py-6 flex gap-4 sm:gap-6">
                                                <div className="hidden sm:block h-px w-8 bg-amber-500/20 mt-3" />
                                                <div className="flex-1">
                                                    <p className="text-[9px] font-black text-gray-600 uppercase tracking-widest mb-3 leading-none">AI Intelligence Overview</p>
                                                    <p className="text-[13px] font-black text-gray-400 uppercase leading-relaxed tracking-tight italic">{report.preview_summary}</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : report.payment_unlocked === true ? (
                                    <div className="flex items-center gap-4 px-8 py-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl sm:rounded-3xl leading-none">
                                        <Unlock className="text-emerald-500" size={16} />
                                        <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Technical Payloads Synchronized</span>
                                    </div>
                                ) : null}

                                {report.bugs && report.bugs.length > 0 && (
                                    <div className="space-y-4">
                                        <div className="text-[10px] font-black text-gray-600 uppercase tracking-widest px-8 leading-none">Active Threat Nodes</div>
                                        <div className="space-y-3">
                                            {report.bugs.map((bug) => (
                                                <div key={bug.bug_id} className="flex flex-col sm:flex-row sm:items-center justify-between p-6 sm:px-8 sm:py-4 bg-black/40 border border-white/5 rounded-2xl hover:bg-white/[0.04] transition-all gap-4">
                                                    <div className="flex items-center gap-4">
                                                        <Zap size={14} className="text-indigo-500/40 shrink-0" />
                                                        <div className="min-w-0">
                                                            <span className="text-sm font-black text-white uppercase tracking-tight block truncate sm:inline">{bug.bug_title}</span>
                                                            <span className="text-[9px] font-black text-gray-700 uppercase tracking-widest px-2 py-0.5 bg-white/5 rounded border border-white/5 sm:ml-4">{bug.bug_type}</span>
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
                                                <span className="text-[10px] font-black text-red-400 uppercase tracking-widest">Initialize Finding Refusal Portfolio</span>
                                            </div>
                                            <textarea
                                                value={rejectionReason}
                                                onChange={(e) => setRejectionReason(e.target.value)}
                                                placeholder="DOCUMENT THE REASONING FOR STRUCTURAL REFUSAL..."
                                                rows={3}
                                                className="w-full bg-black/40 border border-white/10 rounded-2xl p-6 text-sm text-white font-black uppercase tracking-tight outline-none focus:border-red-500/30 transition-all placeholder:text-gray-800"
                                            />
                                            <div className="flex gap-4">
                                                <button
                                                    onClick={() => handleReject(report.report_id)}
                                                    className="px-10 py-5 bg-red-600 hover:bg-red-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-red-600/30 flex items-center gap-3"
                                                >
                                                    <CheckCircle size={16} />
                                                    COMMIT REFUSAL
                                                </button>
                                                <button
                                                    onClick={() => { setRejectingId(null); setRejectionReason(''); }}
                                                    className="px-10 py-5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border border-white/5"
                                                >
                                                    ABORT
                                                </button>
                                            </div>
                                        </motion.div>
                                    ) : (
                                        <div className="flex flex-col sm:flex-row gap-4">
                                            <button
                                                onClick={() => handleAccept(report.report_id)}
                                                className="w-full sm:w-auto px-12 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-4 group/btn"
                                            >
                                                <CheckCircle size={16} className="group-hover/btn:scale-110 transition-transform" />
                                                AUTHORIZE_PROTOCOL
                                            </button>
                                            <button
                                                onClick={() => { setRejectingId(report.report_id); setRejectionReason(''); }}
                                                className="w-full sm:w-auto px-12 py-5 bg-white/5 hover:bg-red-600/10 text-gray-500 hover:text-red-400 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border border-white/10 hover:border-red-500/30 flex items-center justify-center gap-4"
                                            >
                                                <XCircle size={16} />
                                                REFUSE_AUDIT
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
}
