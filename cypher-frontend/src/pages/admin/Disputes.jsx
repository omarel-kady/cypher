import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common.jsx';
import { Flag, AlertTriangle, CheckCircle, Trash2, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';

export default function Disputes() {
    const [isProcessing, setIsProcessing] = useState(false);

    // Fetch open disputes
    const { data: disputesData, isLoading, refetch } = useQuery({
        queryKey: ['adminDisputes'],
        queryFn: async () => {
            // API currently returns all reviews, but for MVP we mock filtering locally if endpoint doesn't support it direct,
            // but adminApi.listDisputes is mapped to /admin/disputes
            const res = await adminApi.listDisputes({ page: 1, page_size: 50 });
            return res.data;
        }
    });

    const handleResolve = async (disputeId, verdict) => {
        try {
            setIsProcessing(true);
            await adminApi.resolveDispute(disputeId, {
                verdict: verdict,
                admin_notes: `Resolved by admin with verdict: ${verdict}`
            });
            toast.success(`Dispute resolved. Action taken: ${verdict}`);
            refetch();
        } catch (err) {
            toast.error(err.userMessage || 'Failed to resolve dispute');
        } finally {
            setIsProcessing(false);
        }
    };

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const disputes = disputesData?.items || [];

    return (
        <div>
            <PageHeader
                title="Dispute Resolution Center"
                subtitle="Investigate reported feedback, mediate conflicts, and enforce platform guidelines."
            />

            <div className="card overflow-hidden">
                <div className="p-5 border-b border-gray-800 bg-gray-900/50 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-red-500" /> Active Disputes
                    </h3>
                    <span className="bg-red-900/50 text-red-300 py-1 px-3 rounded-full text-xs font-bold border border-red-500/30">
                        {disputes.length} pending
                    </span>
                </div>

                {disputes.length === 0 ? (
                    <EmptyState
                        icon={CheckCircle}
                        title="All clear"
                        description="There are no active disputes requiring moderation at this time."
                    />
                ) : (
                    <div className="divide-y divide-gray-800">
                        {disputes.map((dispute) => (
                            <div key={dispute.dispute_id} className="p-6 hover:bg-gray-800/20 transition-colors">

                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Flag className="h-4 w-4 text-orange-500" />
                                        <span className="text-sm font-bold text-white">Dispute #{dispute.dispute_id.substring(0, 8)}</span>
                                        <span className="text-xs text-gray-500 ml-2">{new Date(dispute.created_at).toLocaleString()}</span>
                                    </div>

                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleResolve(dispute.dispute_id, 'KEEP')}
                                            disabled={isProcessing}
                                            className="btn btn-secondary py-1 text-xs"
                                        >
                                            Keep Review
                                        </button>
                                        <button
                                            onClick={() => handleResolve(dispute.dispute_id, 'REMOVE')}
                                            disabled={isProcessing}
                                            className="btn bg-orange-600/20 text-orange-400 border border-orange-500/30 hover:bg-orange-600/30 py-1 text-xs"
                                        >
                                            <Trash2 className="h-3 w-3 mr-1" /> Delete Review
                                        </button>
                                        <button
                                            onClick={() => handleResolve(dispute.dispute_id, 'BAN_USER')}
                                            disabled={isProcessing}
                                            className="btn bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30 py-1 text-xs"
                                            title="Ban the user who left the abusive review"
                                        >
                                            <ShieldAlert className="h-3 w-3 mr-1" /> Ban Reviewer
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* The disputed content */}
                                    <div className="bg-black/30 p-4 rounded-lg border border-gray-800">
                                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Original Review</h4>
                                        <div className="flex items-center gap-2 mb-2">
                                            <div className="h-6 w-6 rounded-full bg-indigo-900/50 flex items-center justify-center text-indigo-400 text-xs font-bold border border-indigo-500/30">
                                                {dispute.review?.rating || '?'}
                                            </div>
                                            <span className="text-xs text-gray-500">Left by User {dispute.review?.reviewer_id?.substring(0, 8)}</span>
                                        </div>
                                        <p className="text-sm text-gray-300 font-mono">"{dispute.review?.comment || 'Content unavailable'}"</p>
                                    </div>

                                    {/* The dispute reason */}
                                    <div className="bg-red-900/10 p-4 rounded-lg border border-red-900/30">
                                        <h4 className="text-xs font-bold text-red-400 uppercase tracking-wider mb-2">Complainant's Reason</h4>
                                        <p className="text-sm text-gray-300 font-mono whitespace-pre-wrap">{dispute.reason}</p>
                                        <div className="mt-3 text-xs text-gray-500">
                                            Filed by target {dispute.review?.target_id?.substring(0, 8)}
                                        </div>
                                    </div>
                                </div>

                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
