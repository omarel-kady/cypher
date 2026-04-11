import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { reportsApi } from '../../../api';
import { PageHeader, StatusBadge, SeverityBadge, LoadingSpinner, EmptyState } from '../../../components/common';
import { FileText, CheckCircle, XCircle, AlertTriangle, Lock, Unlock } from 'lucide-react';
import { toast } from 'react-toastify';
import { format } from 'date-fns';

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

    // Only show ACCEPTED reports (triage done, awaiting org review)
    const reports = (data?.items || []).filter(r => r.status === 'ACCEPTED');

    const handleAccept = async (reportId) => {
        try {
            await reportsApi.orgReview(reportId, { decision: 'ACCEPT' });
            toast.success('Report accepted. Status updated to Resolved.');
            queryClient.invalidateQueries({ queryKey: ['orgReports'] });
        } catch (err) {
            toast.error(err.userMessage || 'Failed to accept report');
        }
    };

    const handleReject = async (reportId) => {
        if (!rejectionReason.trim()) {
            toast.error('Please provide a rejection reason');
            return;
        }
        try {
            await reportsApi.orgReview(reportId, { decision: 'REJECT', rejection_reason: rejectionReason });
            toast.success('Report rejected. Escalated for dispute review.');
            setRejectingId(null);
            setRejectionReason('');
            queryClient.invalidateQueries({ queryKey: ['orgReports'] });
        } catch (err) {
            toast.error(err.userMessage || 'Failed to reject report');
        }
    };

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    return (
        <div>
            <PageHeader
                title="Report Review"
                subtitle="Review triaged vulnerability reports and accept or reject findings"
            />

            {reports.length === 0 ? (
                <div className="card">
                    <EmptyState
                        icon={FileText}
                        title="No reports awaiting review"
                        description="Triaged reports that are ready for your decision will appear here."
                    />
                </div>
            ) : (
                <div className="space-y-4">
                    {reports.map((report) => (
                        <div key={report.report_id} className="card p-6 space-y-4">
                            <div className="flex items-start justify-between gap-4">
                                <div className="space-y-1">
                                    <h3 className="font-semibold text-white text-lg">{report.title}</h3>
                                    <p className="text-sm text-gray-400">
                                        {report.total_bugs_submitted} bug{report.total_bugs_submitted !== 1 ? 's' : ''} submitted
                                        {report.submitted_at && (
                                            <> &middot; {format(new Date(report.submitted_at), 'MMM d, yyyy')}</>
                                        )}
                                    </p>
                                </div>
                                <StatusBadge status={report.status} />
                            </div>

                            {report.payment_unlocked === false ? (
                                <div className="border border-amber-500/30 rounded-lg overflow-hidden">
                                    <div className="flex items-center gap-3 px-4 py-3 bg-amber-900/20 border-b border-amber-500/20">
                                        <Lock className="h-4 w-4 text-amber-400 shrink-0" />
                                        <span className="text-sm font-semibold text-amber-300">Technical Details Locked</span>
                                        <span className="text-xs text-amber-500 ml-auto">Complete payment to unlock full exploit details</span>
                                    </div>
                                    {report.preview_summary && (
                                        <div className="px-4 py-3 bg-gray-900/40">
                                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">AI Non-Technical Summary</p>
                                            <p className="text-sm text-gray-300">{report.preview_summary}</p>
                                        </div>
                                    )}
                                </div>
                            ) : report.payment_unlocked === true ? (
                                <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 rounded-lg px-3 py-2">
                                    <Unlock className="h-3.5 w-3.5 shrink-0" />
                                    Full technical details unlocked
                                </div>
                            ) : report._note ? (
                                <div className="flex items-center gap-2 text-sm text-amber-400 bg-amber-400/10 border border-amber-400/20 rounded-lg px-4 py-3">
                                    <AlertTriangle className="h-4 w-4 shrink-0" />
                                    {report._note}
                                </div>
                            ) : null}

                            {report.bugs && report.bugs.length > 0 && (
                                <div className="border border-gray-700 rounded-lg overflow-hidden">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-gray-800/50 text-gray-400">
                                            <tr>
                                                <th className="px-4 py-3 font-medium">Bug</th>
                                                <th className="px-4 py-3 font-medium">Type</th>
                                                <th className="px-4 py-3 font-medium">Severity</th>
                                                <th className="px-4 py-3 font-medium">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-800">
                                            {report.bugs.map((bug) => (
                                                <tr key={bug.bug_id} className="hover:bg-gray-800/20">
                                                    <td className="px-4 py-3 text-white font-medium">{bug.bug_title}</td>
                                                    <td className="px-4 py-3 text-gray-400">{bug.bug_type}</td>
                                                    <td className="px-4 py-3">
                                                        <SeverityBadge severity={bug.final_severity || bug.reported_severity} />
                                                    </td>
                                                    <td className="px-4 py-3"><StatusBadge status={bug.status} /></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {rejectingId === report.report_id ? (
                                <div className="space-y-3 border border-red-900/30 rounded-lg p-4 bg-red-900/10">
                                    <label className="block text-sm font-medium text-gray-300">
                                        Rejection Reason <span className="text-red-400">*</span>
                                    </label>
                                    <textarea
                                        value={rejectionReason}
                                        onChange={(e) => setRejectionReason(e.target.value)}
                                        placeholder="Explain why this report is being rejected..."
                                        rows={3}
                                        className="input w-full"
                                    />
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleReject(report.report_id)}
                                            className="btn-danger py-1.5 px-4 text-sm flex items-center gap-1.5"
                                        >
                                            <XCircle className="h-4 w-4" />
                                            Confirm Rejection
                                        </button>
                                        <button
                                            onClick={() => { setRejectingId(null); setRejectionReason(''); }}
                                            className="btn-secondary py-1.5 px-4 text-sm"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => handleAccept(report.report_id)}
                                        className="btn-primary py-1.5 px-4 text-sm flex items-center gap-1.5"
                                    >
                                        <CheckCircle className="h-4 w-4" />
                                        Accept Report
                                    </button>
                                    <button
                                        onClick={() => { setRejectingId(report.report_id); setRejectionReason(''); }}
                                        className="btn-secondary py-1.5 px-4 text-sm flex items-center gap-1.5 hover:bg-red-900/20 hover:text-red-400 hover:border-red-900/50"
                                    >
                                        <XCircle className="h-4 w-4" />
                                        Reject Report
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
