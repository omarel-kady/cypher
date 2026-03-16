import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { reviewsApi, reportsApi } from '../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../components/common.jsx';
import { MessageSquare, AlertTriangle, Flag, Star, Loader2 } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';

function WriteReviewTab() {
    const [rating, setRating] = useState(0);
    const [hovered, setHovered] = useState(0);
    const [reportId, setReportId] = useState('');
    const [comment, setComment] = useState('');

    const { data: resolvedReports } = useQuery({
        queryKey: ['resolved-reports'],
        queryFn: () => reportsApi.list({ page: 1, page_size: 100 }).then((r) =>
            (r.data?.items || []).filter((rep) => {
                const s = typeof rep.status === 'object' ? rep.status?.value : rep.status;
                return s === 'RESOLVED';
            })
        ),
    });

    const mutation = useMutation({
        mutationFn: () => reviewsApi.create({
            report_id: reportId,
            rating,
            comment,
            review_type: 'ORGANIZATION_REVIEWED',
        }),
        onSuccess: () => {
            toast.success('Review submitted successfully.');
            setRating(0);
            setReportId('');
            setComment('');
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to submit review'),
    });

    const reports = resolvedReports || [];

    return (
        <div className="card p-6 space-y-5 max-w-xl">
            <p className="text-sm text-gray-400">
                Rate an organization after a resolved program. Your review helps the community.
            </p>

            {reports.length === 0 ? (
                <p className="text-sm text-gray-500">No resolved reports to review yet.</p>
            ) : (
                <>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Select Report</label>
                        <select value={reportId} onChange={(e) => setReportId(e.target.value)} className="input">
                            <option value="">— choose a resolved report —</option>
                            {reports.map((rep) => (
                                <option key={rep.report_id} value={rep.report_id}>
                                    {rep.title}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Rating</label>
                        <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((n) => (
                                <button
                                    key={n}
                                    type="button"
                                    onMouseEnter={() => setHovered(n)}
                                    onMouseLeave={() => setHovered(0)}
                                    onClick={() => setRating(n)}
                                    className="p-0.5 focus:outline-none"
                                >
                                    <Star className={`h-7 w-7 transition-colors ${n <= (hovered || rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'}`} />
                                </button>
                            ))}
                            {rating > 0 && <span className="ml-2 self-center text-sm text-gray-400">{rating}/5</span>}
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Comment</label>
                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            rows={4}
                            className="input text-sm"
                            placeholder="Describe your experience with this organization..."
                        />
                    </div>

                    <button
                        onClick={() => mutation.mutate()}
                        disabled={!reportId || rating === 0 || mutation.isPending}
                        className="btn-primary px-4 py-2 flex items-center gap-2 disabled:opacity-50"
                    >
                        {mutation.isPending && <Loader2 className="animate-spin h-4 w-4" />}
                        Submit Review
                    </button>
                </>
            )}
        </div>
    );
}

export default function ReviewsAndDisputes() {
    const { user } = useAuthStore();
    const [activeTab, setActiveTab] = useState('received');
    const [selectedReview, setSelectedReview] = useState(null);

    const { register, handleSubmit, reset } = useForm();

    const { data: reviews, isLoading, refetch } = useQuery({
        queryKey: ['reviews', user?.id],
        queryFn: async () => {
            const res = await reviewsApi.list(user.id, { page: 1, page_size: 50 });
            return res.data;
        },
        enabled: !!user?.id
    });

    const onDisputeSubmit = async (data) => {
        try {
            await reviewsApi.dispute(selectedReview.review_id, data.reason);
            toast.success('Dispute filed successfully. Admins will review the case.');
            setSelectedReview(null);
            reset();
            refetch();
        } catch (err) {
            toast.error(err.userMessage || 'Failed to file dispute');
        }
    };

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const reviewList = reviews?.items || [];
    const isResearcher = user?.user_type === 'RESEARCHER';

    return (
        <div className="max-w-5xl mx-auto pb-12">
            <PageHeader
                title="Reviews & Disputes"
                subtitle="Manage the feedback received from platform participants."
            />

            <div className="flex gap-4 mb-6 border-b border-gray-800">
                <button
                    className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${activeTab === 'received' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-gray-300'}`}
                    onClick={() => setActiveTab('received')}
                >
                    Received Reviews
                </button>
                {isResearcher && (
                    <button
                        className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${activeTab === 'write' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-gray-300'}`}
                        onClick={() => setActiveTab('write')}
                    >
                        Write a Review
                    </button>
                )}
            </div>

            {activeTab === 'write' && isResearcher && <WriteReviewTab />}

            {activeTab === 'received' && <div className="card overflow-hidden">
                {reviewList.length === 0 ? (
                    <EmptyState
                        icon={MessageSquare}
                        title="No reviews yet"
                        description="You haven't received any feedback on the platform yet."
                    />
                ) : (
                    <div className="divide-y divide-gray-800">
                        {reviewList.map((review) => (
                            <div key={review.review_id} className="p-6 hover:bg-gray-800/10 transition-colors">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 bg-indigo-900/30 rounded-full flex items-center justify-center border border-indigo-500/20">
                                            <span className="text-indigo-400 font-bold">{review.rating}</span>
                                            <span className="text-gray-500 text-xs ml-0.5">/5</span>
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-white text-sm">Feedback on Report #{review.report_id?.substring(0, 8)}</h4>
                                            <p className="text-xs text-gray-500">{new Date(review.created_at).toLocaleDateString()}</p>
                                        </div>
                                    </div>
                                    <div>
                                        {review.is_disputed ? (
                                            <span className="inline-flex items-center text-xs font-bold px-2 py-1 rounded bg-orange-500/10 text-orange-400 border border-orange-500/20">
                                                <AlertTriangle className="h-3 w-3 mr-1" /> Under Dispute
                                            </span>
                                        ) : (
                                            <button
                                                onClick={() => setSelectedReview(review)}
                                                className="text-xs text-gray-400 hover:text-red-400 flex items-center gap-1 transition-colors"
                                            >
                                                <Flag className="h-3 w-3" /> Report/Dispute
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <p className="text-sm text-gray-300 leading-relaxed font-mono bg-black/20 p-3 rounded border border-gray-800/50">
                                    {review.comment}
                                </p>

                                {review.is_disputed && (
                                    <div className="mt-3 text-xs text-gray-500 bg-gray-800/50 p-2 rounded">
                                        <strong>Dispute Note:</strong> This review is currently being investigated by Cypher Staff. It does not affect your reputation score until resolved.
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>}

            {/* Dispute Modal */}
            {selectedReview && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-gray-900 border border-gray-700 rounded-xl max-w-lg w-full overflow-hidden animate-fadeIn">
                        <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-gray-800/50">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                <AlertTriangle className="h-5 w-5 text-red-500" /> File a Dispute
                            </h3>
                            <button onClick={() => { setSelectedReview(null); reset(); }} className="text-gray-400 hover:text-white">&times;</button>
                        </div>

                        <form onSubmit={handleSubmit(onDisputeSubmit)} className="p-6 space-y-4">
                            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-300 font-medium">
                                Disputing a review pauses its impact on your reputation until an admin investigates. Abuse of the dispute system will result in account penalties.
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Reason for Dispute</label>
                                <textarea
                                    {...register('reason', { required: true })}
                                    rows={4}
                                    className="input font-mono text-sm"
                                    placeholder="Explain why this review violates platform rules or is factually incorrect..."
                                />
                            </div>

                            <div className="flex gap-3 pt-4 border-t border-gray-800 mt-2">
                                <button type="button" onClick={() => { setSelectedReview(null); reset(); }} className="btn-secondary flex-1 justify-center">Cancel</button>
                                <button type="submit" className="btn-danger flex-1 justify-center">Submit Dispute</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}
