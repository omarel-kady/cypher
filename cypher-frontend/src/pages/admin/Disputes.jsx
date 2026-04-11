import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common.jsx';
import { Flag, AlertTriangle, CheckCircle, FileText, Star } from 'lucide-react';
import { toast } from 'react-toastify';

function StarRating({ rating }) {
    return (
        <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((n) => (
                <Star
                    key={n}
                    className={`h-3.5 w-3.5 ${n <= rating ? 'text-amber-400 fill-amber-400' : 'text-gray-600'}`}
                />
            ))}
            <span className="text-xs text-gray-400 ml-1">{rating}/5</span>
        </div>
    );
}

function ActionButtons({ disputeId, onResolve, isProcessing }) {
    return (
        <div className="flex gap-2 flex-wrap mt-4">
            <button
                onClick={() => onResolve(disputeId, 'RESOLVED_RESEARCHER')}
                disabled={isProcessing}
                className="btn-primary py-1 px-3 text-xs"
            >
                Rule for Researcher
            </button>
            <button
                onClick={() => onResolve(disputeId, 'RESOLVED_ORGANIZATION')}
                disabled={isProcessing}
                className="btn bg-orange-600/20 text-orange-400 border border-orange-500/30 hover:bg-orange-600/30 py-1 px-3 text-xs"
            >
                Rule for Organization
            </button>
            <button
                onClick={() => onResolve(disputeId, 'CLOSED')}
                disabled={isProcessing}
                className="btn-secondary py-1 px-3 text-xs"
            >
                Close Without Action
            </button>
        </div>
    );
}

export default function Disputes() {
    const [activeTab, setActiveTab] = useState('report');
    const [isProcessing, setIsProcessing] = useState(false);
    const queryClient = useQueryClient();

    const { data: disputesData, isLoading } = useQuery({
        queryKey: ['adminDisputes'],
        queryFn: async () => {
            const res = await adminApi.listDisputes({ page: 1, page_size: 50 });
            return res.data;
        }
    });

    const handleResolve = async (disputeId, admin_verdict) => {
        try {
            setIsProcessing(true);
            await adminApi.resolveDispute(disputeId, {
                admin_verdict,
                resolution_note: `Resolved by admin: ${admin_verdict.replace(/_/g, ' ').toLowerCase()}`,
            });
            toast.success(`Dispute resolved: ${admin_verdict.replace(/_/g, ' ').toLowerCase()}`);
            queryClient.invalidateQueries({ queryKey: ['adminDisputes'] });
        } catch (err) {
            toast.error(err.userMessage || 'Failed to resolve dispute');
        } finally {
            setIsProcessing(false);
        }
    };

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const allDisputes = disputesData?.items || [];
    const reportDisputes = allDisputes.filter(d => d.report_id !== null);
    const reviewDisputes = allDisputes.filter(d => d.review_id !== null);
    const activeDisputes = activeTab === 'report' ? reportDisputes : reviewDisputes;

    return (
        <div>
            <PageHeader
                title="Dispute Resolution Center"
                subtitle="Adjudicate bug report rejections and contested peer reviews."
            />

            {/* Tabs */}
            <div className="flex gap-1 mb-6 bg-gray-900/50 border border-gray-800 rounded-xl p-1 w-fit">
                <button
                    onClick={() => setActiveTab('report')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        activeTab === 'report'
                            ? 'bg-indigo-600 text-white'
                            : 'text-gray-400 hover:text-white'
                    }`}
                >
                    <FileText className="h-4 w-4" />
                    Report Disputes
                    {reportDisputes.length > 0 && (
                        <span className="bg-red-500/20 text-red-300 text-xs px-1.5 py-0.5 rounded-full border border-red-500/30">
                            {reportDisputes.length}
                        </span>
                    )}
                </button>
                <button
                    onClick={() => setActiveTab('review')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        activeTab === 'review'
                            ? 'bg-indigo-600 text-white'
                            : 'text-gray-400 hover:text-white'
                    }`}
                >
                    <Star className="h-4 w-4" />
                    Review Disputes
                    {reviewDisputes.length > 0 && (
                        <span className="bg-red-500/20 text-red-300 text-xs px-1.5 py-0.5 rounded-full border border-red-500/30">
                            {reviewDisputes.length}
                        </span>
                    )}
                </button>
            </div>

            <div className="card overflow-hidden">
                <div className="p-5 border-b border-gray-800 bg-gray-900/50 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-red-500" />
                        {activeTab === 'report' ? 'Bug Report Disputes' : 'Rating Review Disputes'}
                    </h3>
                    <span className="bg-red-900/50 text-red-300 py-1 px-3 rounded-full text-xs font-bold border border-red-500/30">
                        {activeDisputes.length} pending
                    </span>
                </div>

                {activeDisputes.length === 0 ? (
                    <EmptyState
                        icon={CheckCircle}
                        title="All clear"
                        description="There are no active disputes of this type requiring moderation."
                    />
                ) : (
                    <div className="divide-y divide-gray-800">
                        {activeDisputes.map((dispute) => (
                            <div key={dispute.dispute_id} className="p-6 hover:bg-gray-800/20 transition-colors">
                                <div className="flex items-center gap-2 mb-4">
                                    <Flag className="h-4 w-4 text-orange-500" />
                                    <span className="text-sm font-bold text-white">
                                        Dispute #{dispute.dispute_id.substring(0, 8)}
                                    </span>
                                    <span className="text-xs text-gray-500 ml-2">
                                        {new Date(dispute.created_at).toLocaleString()}
                                    </span>
                                </div>

                                {activeTab === 'report' && dispute.report_detail && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="bg-black/30 p-4 rounded-lg border border-gray-800 space-y-2">
                                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Report</h4>
                                            <p className="text-sm font-semibold text-white">{dispute.report_detail.title}</p>
                                            {dispute.report_detail.overview && (
                                                <p className="text-xs text-gray-400 line-clamp-3">{dispute.report_detail.overview}</p>
                                            )}
                                            {dispute.report_detail.ai_cvss && (
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-xs text-gray-500">Triage CVSS:</span>
                                                    <span className="text-xs font-mono font-bold text-cyan-400">{dispute.report_detail.ai_cvss}</span>
                                                </div>
                                            )}
                                            {dispute.report_detail.ai_summary && (
                                                <p className="text-xs text-gray-400 border-t border-gray-800 pt-2 mt-2">
                                                    <span className="text-gray-500 font-semibold">AI Assessment: </span>
                                                    {dispute.report_detail.ai_summary}
                                                </p>
                                            )}
                                        </div>
                                        <div className="bg-red-900/10 p-4 rounded-lg border border-red-900/30 space-y-2">
                                            <h4 className="text-xs font-bold text-red-400 uppercase tracking-wider">Org Rejection Reason</h4>
                                            <p className="text-sm text-gray-300 whitespace-pre-wrap">{dispute.report_detail.rejection_reason}</p>
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'review' && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="bg-black/30 p-4 rounded-lg border border-gray-800 space-y-2">
                                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Original Review</h4>
                                            {dispute.review_detail ? (
                                                <>
                                                    <StarRating rating={dispute.review_detail.rating} />
                                                    <p className="text-sm text-gray-300 font-mono">
                                                        "{dispute.review_detail.comment || 'No comment provided'}"
                                                    </p>
                                                    <p className="text-xs text-gray-500">
                                                        By user {dispute.review_detail.reviewer_user_id?.substring(0, 8)}
                                                    </p>
                                                </>
                                            ) : (
                                                <p className="text-sm text-gray-500">Review details unavailable</p>
                                            )}
                                        </div>
                                        <div className="bg-red-900/10 p-4 rounded-lg border border-red-900/30 space-y-2">
                                            <h4 className="text-xs font-bold text-red-400 uppercase tracking-wider">Dispute Reason</h4>
                                            <p className="text-sm text-gray-300 whitespace-pre-wrap">{dispute.reason}</p>
                                        </div>
                                    </div>
                                )}

                                <ActionButtons
                                    disputeId={dispute.dispute_id}
                                    onResolve={handleResolve}
                                    isProcessing={isProcessing}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
