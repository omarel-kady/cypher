import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { reviewsApi, reportsApi } from '../../api';
import { PageHeader } from '../../components/common.jsx';
import { MessageSquare, AlertTriangle, Flag, Star, Loader2, Zap, ShieldAlert, Scale, CheckCircle, RefreshCcw, X, MessageCircle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';

function StarRatingInput({ rating, setRating, hovered, setHovered }) {
    return (
        <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
                <button
                    key={n}
                    type="button"
                    onMouseEnter={() => setHovered(n)}
                    onMouseLeave={() => setHovered(0)}
                    onClick={() => setRating(n)}
                    className="p-1 group transition-all transform active:scale-95"
                >
                    <Star 
                        size={32} 
                        className={`transition-all ${
                            n <= (hovered || rating) 
                            ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)] scale-110' 
                            : 'text-white/5 hover:text-white/20'
                        }`} 
                    />
                </button>
            ))}
        </div>
    );
}

function WriteReviewTab() {
    const [rating, setRating] = useState(0);
    const [hovered, setHovered] = useState(0);
    const [reportId, setReportId] = useState('');
    const [comment, setComment] = useState('');

    const { data: resolvedReports, isLoading } = useQuery({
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
            toast.success('Sync complete: Review integrated into registry.');
            setRating(0);
            setReportId('');
            setComment('');
        },
        onError: (err) => toast.error(err.userMessage || 'Protocol failure: Feedback sync failed'),
    });

    if (isLoading) return <PremiumShimmer h="300px" />;

    const reports = resolvedReports || [];

    return (
        <PremiumCard title="Feedback Transmission" icon={MessageSquare}>
            <div className="p-10 space-y-10">
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest leading-relaxed max-w-xl">
                    Rate an organization after a successful program resolution. Your feedback is synchronized across the researcher network to establish trust metrics.
                </p>

                {reports.length === 0 ? (
                    <div className="p-16 border-2 border-dashed border-white/5 rounded-[48px] flex flex-col items-center justify-center text-gray-700">
                        <CheckCircle size={48} className="mb-6 opacity-20" />
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-50">No resolved reports staged for review</span>
                    </div>
                ) : (
                    <div className="space-y-10">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] ml-4">Select Target Report</label>
                                <select 
                                    value={reportId} 
                                    onChange={(e) => setReportId(e.target.value)} 
                                    className="w-full bg-black/40 border border-white/5 rounded-3xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 appearance-none cursor-pointer"
                                >
                                    <option value="" className="bg-gray-950">AUTHENTICATE REPORT...</option>
                                    {reports.map((rep) => (
                                        <option key={rep.report_id} value={rep.report_id} className="bg-gray-950">
                                            {rep.title} (#{rep.report_id.substring(0, 8)})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] ml-4">Satisfaction Metric</label>
                                <div className="p-5 bg-white/[0.02] border border-white/5 rounded-3xl flex items-center justify-center gap-6">
                                    <StarRatingInput rating={rating} setRating={setRating} hovered={hovered} setHovered={setHovered} />
                                    {rating > 0 && (
                                        <span className="text-sm font-black text-amber-400 font-mono bg-amber-400/10 px-4 py-1.5 rounded-full border border-amber-400/20">{rating}.0 / 5.0</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <label className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] ml-4">Feedback DOSSIER / Remarks</label>
                            <textarea
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                rows={5}
                                className="w-full bg-black/40 border border-white/5 rounded-[40px] p-8 text-sm text-white font-medium outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800 resize-none leading-relaxed"
                                placeholder="Initialize review sequence..."
                            />
                        </div>

                        <button
                            onClick={() => mutation.mutate()}
                            disabled={!reportId || rating === 0 || mutation.isPending}
                            className="px-10 py-5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 text-white rounded-[32px] text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 group"
                        >
                            {mutation.isPending ? <Loader2 className="animate-spin" size={18} /> : <Zap size={18} className="group-hover:scale-110 transition-transform" />}
                            Commit Feedback to Registry
                        </button>
                    </div>
                )}
            </div>
        </PremiumCard>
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
            toast.success('Arbitration request staged. Staff intervention pending.');
            setSelectedReview(null);
            reset();
            refetch();
        } catch (err) {
            toast.error(err.userMessage || 'Arbitration filing failure');
        }
    };

    if (isLoading) return <PremiumShimmer h="600px" />;

    const reviewList = reviews?.items || [];
    const isResearcher = user?.user_type === 'RESEARCHER';
    const averageRating = reviewList.length > 0 
        ? (reviewList.reduce((acc, r) => acc + r.rating, 0) / reviewList.length).toFixed(1)
        : '0.0';

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader
                title="Neutality & Arbitration Engine"
                subtitle="Manage synchronized reputation feedback and initiate conflict resolution protocols."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatBox title="Trust Rating" value={averageRating} icon={Star} color="amber" trend="STABLE" />
                <PremiumStatBox title="Reviews Received" value={reviewList.length} icon={MessageSquare} color="indigo" trend="SYNCED" />
                <PremiumStatBox title="Active Disputes" value={reviewList.filter(r => r.is_disputed).length} icon={AlertTriangle} color="red" trend="URGENT" />
                <PremiumStatBox title="Transparency Score" value="A+" icon={ShieldAlert} color="emerald" trend="SECURITY_MAX" />
            </div>

            <div className="flex gap-4 p-2 bg-black/40 border border-white/5 rounded-[32px] w-fit">
                <button
                    onClick={() => setActiveTab('received')}
                    className={`flex items-center gap-3 px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                        activeTab === 'received' ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' : 'text-gray-500 hover:text-white'
                    }`}
                >
                    <MessageCircle size={16} /> Registry Logs
                </button>
                {isResearcher && (
                    <button
                        onClick={() => setActiveTab('write')}
                        className={`flex items-center gap-3 px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                            activeTab === 'write' ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' : 'text-gray-500 hover:text-white'
                        }`}
                    >
                        <Zap size={16} /> Transmit Review
                    </button>
                )}
            </div>

            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={activeTab}>
                {activeTab === 'write' && isResearcher ? (
                    <WriteReviewTab />
                ) : (
                    <PremiumCard 
                        title="Reputation Registry" 
                        icon={Scale}
                        actions={<div className="text-[10px] font-black text-gray-400 bg-white/5 px-4 py-2 rounded-full border border-white/5 uppercase tracking-widest">{reviewList.length} ENCRYPTED ENTRIES</div>}
                    >
                        <div className="divide-y divide-white/[0.03]">
                            {reviewList.length === 0 ? (
                                <div className="p-20 flex flex-col items-center justify-center text-gray-700">
                                    <MessageSquare size={48} className="mb-6 opacity-20" />
                                    <span className="text-xs font-black uppercase tracking-widest opacity-50">No feedback entries detected in matrix</span>
                                </div>
                            ) : (
                                reviewList.map((review) => (
                                    <div key={review.review_id} className="p-10 hover:bg-white/[0.01] transition-all group">
                                        <div className="flex justify-between items-start mb-8">
                                            <div className="flex items-center gap-6">
                                                <div className="h-16 w-16 bg-indigo-500/10 rounded-2xl flex flex-col items-center justify-center border border-indigo-500/20 shadow-lg shadow-indigo-500/5 transition-all group-hover:bg-indigo-500/20 group-hover:scale-105">
                                                    <span className="text-indigo-400 font-black text-xl leading-none">{review.rating}</span>
                                                    <span className="text-[9px] text-indigo-400/80 font-black mt-1 uppercase tracking-tighter">OCTET</span>
                                                </div>
                                                <div>
                                                    <h4 className="text-base font-black text-white uppercase tracking-tight mb-1">Feedback Artifact #{review.report_id?.substring(0, 8)}</h4>
                                                    <div className="flex items-center gap-3 text-[10px] font-bold text-indigo-400/80 uppercase tracking-widest">
                                                        <span>SYNC_TIMESTAMP: {new Date(review.created_at).toLocaleDateString()}</span>
                                                        <span className="w-1 h-1 rounded-full bg-indigo-500/40" />
                                                        <span>PEER_ID: AUTHENTICATED</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                {review.is_disputed ? (
                                                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20 text-[10px] font-black uppercase tracking-widest animate-pulse">
                                                        <AlertTriangle size={14} /> ARBITRATION_PENDING
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => setSelectedReview(review)}
                                                        className="px-6 py-2.5 bg-white/5 hover:bg-red-500/10 text-gray-500 hover:text-red-400 border border-white/5 hover:border-red-500/20 rounded-full text-[10px] font-black uppercase tracking-widest transition-all"
                                                    >
                                                        INITIATE CONFLICT DISPUTE
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        <div className="p-8 bg-black/40 border border-white/5 rounded-[32px] text-sm text-gray-300 leading-relaxed font-medium relative group-hover:border-white/10 transition-all">
                                            <div className="absolute top-4 right-6 text-[9px] font-black text-gray-800 uppercase tracking-widest">ENCRYPTED_PLAINTEXT_STREAM</div>
                                            {review.comment}
                                        </div>

                                        {review.is_disputed && (
                                            <div className="mt-6 flex items-center gap-4 p-5 bg-orange-500/5 rounded-2xl border border-orange-500/10">
                                                <div className="p-2 bg-orange-500/10 rounded-lg text-orange-400"><Scale size={16} /></div>
                                                <p className="text-[10px] font-bold text-orange-400/80 uppercase tracking-widest leading-relaxed">
                                                    CASE UNDER ARBITRATION: Impact on trust metrics paused during investigation.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </PremiumCard>
                )}
            </motion.div>

            <AnimatePresence>
                {selectedReview && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl">
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-2xl bg-[#0a0a0c] border border-red-500/20 rounded-[56px] p-12 relative overflow-hidden shadow-2xl shadow-red-950/20">
                            <div className="absolute top-0 right-0 w-96 h-96 bg-red-500/5 blur-[120px] pointer-events-none" />
                            <div className="flex items-start justify-between mb-12">
                                <div>
                                    <h3 className="text-2xl font-black text-white tracking-tighter uppercase mb-2 flex items-center gap-3">
                                        <AlertTriangle className="text-red-500" size={24} /> Initiate Arbitration
                                    </h3>
                                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Manual conflict override protocol.</p>
                                </div>
                                <button onClick={() => { setSelectedReview(null); reset(); }} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl text-gray-500 hover:text-white transition-all">
                                    <X size={24} />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit(onDisputeSubmit)} className="space-y-10">
                                <div className="p-8 bg-red-500/10 border border-red-500/20 rounded-[32px] space-y-4">
                                    <h4 className="text-[10px] font-black text-red-400 uppercase tracking-widest">Protocol Warning</h4>
                                    <p className="text-sm text-red-300 font-medium leading-relaxed">
                                        Disputing a feedback entry pauses its impact on your status matrix. Cypher staff will adjudicate based on structural evidence. Abuse of the arbitration system results in priority downgrades.
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <label className="text-[10px] font-black text-red-400 uppercase tracking-widest ml-4">Arbitration Rationale</label>
                                    <textarea
                                        {...register('reason', { required: true })}
                                        rows={5}
                                        className="w-full bg-black/40 border border-white/5 rounded-[40px] p-8 text-sm text-white font-medium outline-none focus:border-red-500/50 transition-all placeholder-gray-800 resize-none leading-relaxed"
                                        placeholder="Explain the structural violation or factual error..."
                                    />
                                </div>

                                <div className="flex gap-4 pt-6 border-t border-white/5">
                                    <button type="button" onClick={() => { setSelectedReview(null); reset(); }} className="flex-1 py-5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-3xl text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all">Abort Resolution</button>
                                    <button type="submit" className="flex-[2] py-5 bg-red-600 hover:bg-red-500 text-white rounded-3xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-red-600/30 transition-all flex items-center justify-center gap-3">
                                        <RefreshCcw size={18} /> INITIALIZE ARBITRATION
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
