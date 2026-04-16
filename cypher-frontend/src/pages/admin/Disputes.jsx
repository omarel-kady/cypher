import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { PageHeader, EmptyState } from '../../components/common.jsx';
import { Flag, AlertTriangle, CheckCircle, FileText, Star, ShieldAlert, Zap, ArrowRight, Gavel, Scale } from 'lucide-react';
import { toast } from 'react-toastify';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';

function StarRating({ rating }) {
    return (
        <div className="flex items-center gap-1.5 p-3 bg-white/[0.02] border border-white/5 rounded-xl w-fit">
            {[1, 2, 3, 4, 5].map((n) => (
                <Star
                    key={n}
                    size={14}
                    className={`${n <= rating ? 'text-amber-400 fill-amber-400' : 'text-gray-700'}`}
                />
            ))}
            <span className="text-[10px] font-black text-gray-500 ml-2 uppercase tracking-widest">{rating}/5 PROTOCOL RATING</span>
        </div>
    );
}

function ActionButtons({ disputeId, onResolve, isProcessing }) {
    return (
        <div className="flex gap-4 flex-wrap mt-8 pt-8 border-t border-white/5">
            <button
                onClick={() => onResolve(disputeId, 'RESOLVED_RESEARCHER')}
                disabled={isProcessing}
                className="px-6 py-3 bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500 transition-all shadow-xl shadow-emerald-600/20 flex items-center gap-2 group"
            >
                <Zap size={14} className="group-hover:scale-110 transition-transform" /> RULE FOR RESEARCHER
            </button>
            <button
                onClick={() => onResolve(disputeId, 'RESOLVED_ORGANIZATION')}
                disabled={isProcessing}
                className="px-6 py-3 bg-amber-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-amber-500 transition-all shadow-xl shadow-amber-600/20 flex items-center gap-2 group"
            >
                <ShieldAlert size={14} className="group-hover:scale-110 transition-transform" /> RULE FOR ORGANIZATION
            </button>
            <button
                onClick={() => onResolve(disputeId, 'CLOSED')}
                disabled={isProcessing}
                className="px-6 py-3 bg-white/5 text-gray-400 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 hover:text-white transition-all flex items-center gap-2"
            >
                <ArrowRight size={14} /> DISMISS CASE
            </button>
        </div>
    );
}

export default function Disputes() {
    const [activeTab, setActiveTab] = useState('report');
    const [isProcessing, setIsProcessing] = useState(false);
    const queryClient = useQueryClient();

    const { data: disputesData, isLoading, isError, refetch } = useQuery({
        queryKey: ['adminDisputes'],
        queryFn: async () => {
            const res = await adminApi.listDisputes({ page: 1, page_size: 50 });
            return res.data;
        },
        retry: false
    });

    const handleResolve = async (disputeId, admin_verdict) => {
        try {
            setIsProcessing(true);
            await adminApi.resolveDispute(disputeId, {
                admin_verdict,
                resolution_note: `High-level adjudication finalized: ${admin_verdict.replace(/_/g, ' ').toLowerCase()}`,
            });
            toast.success(`Protocol adjudication complete: ${admin_verdict}`);
            queryClient.invalidateQueries({ queryKey: ['adminDisputes'] });
        } catch (err) {
            toast.error(err.userMessage || 'Adjudication failure');
        } finally {
            setIsProcessing(false);
        }
    };

    if (isLoading) {
        return (
            <div className="space-y-10">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-4 gap-6 h-48">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-3xl" />)}
                </div>
                <div className="h-[600px] w-full bg-white/5 rounded-[48px] animate-pulse" />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="pb-20 space-y-10">
                <PageHeader title="Adjudication Sync Offline" subtitle="Could not synchronize with the dispute transmission log." />
                <EmptyState 
                    icon={ShieldAlert} 
                    title="Handshake failure" 
                    description="The dispute registry is currently unreachable. Please verify administrative clearance."
                    action={<button onClick={() => refetch()} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-black text-xs uppercase tracking-widest">Retry Protocol</button>}
                />
            </div>
        );
    }

    const allDisputes = disputesData?.items || [];
    const reportDisputes = allDisputes.filter(d => d.report_id !== null);
    const reviewDisputes = allDisputes.filter(d => d.review_id !== null);
    const activeDisputes = activeTab === 'report' ? reportDisputes : reviewDisputes;

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader
                title="Protocol Adjudication"
                subtitle="High-level moderation of bug report rejections and contested reputation reviews."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatBox title="Active Disputes" value={allDisputes.length} icon={Gavel} color="red" trend="URGENT" />
                <PremiumStatBox title="Reports Contested" value={reportDisputes.length} icon={FileText} color="amber" trend="PENDING" />
                <PremiumStatBox title="Reviews Disputed" value={reviewDisputes.length} icon={Star} color="indigo" trend="REVIEW" />
                <PremiumStatBox title="Protocol Load" value="88%" icon={Zap} color="emerald" trend="OPTIMIZED" />
            </div>

            {/* Premium Tabs */}
            <div className="flex gap-4 p-2 bg-black/40 border border-white/5 rounded-[32px] w-fit">
                <button
                    onClick={() => setActiveTab('report')}
                    className={`flex items-center gap-3 px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                        activeTab === 'report'
                            ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20'
                            : 'text-gray-500 hover:text-white'
                    }`}
                >
                    <FileText size={16} />
                    Report Escalations
                    {reportDisputes.length > 0 && (
                        <span className="bg-white/10 text-white text-[9px] px-2 py-0.5 rounded-full border border-white/10 font-black">
                            {reportDisputes.length}
                        </span>
                    )}
                </button>
                <button
                    onClick={() => setActiveTab('review')}
                    className={`flex items-center gap-3 px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                        activeTab === 'review'
                            ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20'
                            : 'text-gray-500 hover:text-white'
                    }`}
                >
                    <Star size={16} />
                    Review Contests
                    {reviewDisputes.length > 0 && (
                        <span className="bg-white/10 text-white text-[9px] px-2 py-0.5 rounded-full border border-white/10 font-black">
                            {reviewDisputes.length}
                        </span>
                    )}
                </button>
            </div>

            <PremiumCard 
                title={activeTab === 'report' ? 'Report Adjudication Queue' : 'Review Moderation Hub'} 
                icon={Scale}
                actions={<div className="text-[10px] font-black text-red-400 bg-red-500/10 px-4 py-2 rounded-full border border-red-500/20 uppercase tracking-widest">{activeDisputes.length} PENDING DECISIONS</div>}
            >
                <AnimatePresence mode="wait">
                    {activeDisputes.length === 0 ? (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <EmptyState
                                icon={CheckCircle}
                                title="System Neutralized"
                                description="No active conflicts require administrative intervention at this timestamp."
                            />
                        </motion.div>
                    ) : (
                        <div className="space-y-6">
                            {activeDisputes.map((dispute, idx) => (
                                <motion.div 
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.1 }}
                                    key={dispute.dispute_id} 
                                    className="p-10 bg-black/40 border border-white/5 rounded-[48px] hover:border-white/10 transition-all group relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 w-80 h-80 bg-red-500/[0.02] blur-[100px] pointer-events-none" />
                                    
                                    <div className="flex items-center justify-between mb-10">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-white border border-white/10 group-hover:rotate-12 transition-all">
                                                <Flag size={20} className="text-red-500" />
                                            </div>
                                            <div>
                                                <div className="text-lg font-black text-white tracking-tighter uppercase">Dispute Protocol #{dispute.dispute_id.substring(0, 8)}</div>
                                                <div className="text-[10px] text-gray-600 font-black mt-1 uppercase tracking-widest leading-none">Transmission initiated: {new Date(dispute.created_at).toLocaleString()}</div>
                                            </div>
                                        </div>
                                        <div className="px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-black uppercase tracking-widest rounded-full">Manual Adjudication Required</div>
                                    </div>

                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                                        {/* Left Side: The contested content */}
                                        <div className="space-y-6">
                                            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest border-l-2 border-indigo-500 pl-4">Protocol Artifact (Evidence)</label>
                                            {activeTab === 'report' && dispute.report_detail ? (
                                                <div className="p-8 bg-white/[0.02] border border-white/5 rounded-[32px] space-y-4">
                                                    <h4 className="text-xl font-black text-white tracking-tight">{dispute.report_detail.title}</h4>
                                                    <p className="text-sm text-gray-400 leading-relaxed font-medium">{dispute.report_detail.overview}</p>
                                                    <div className="flex items-center gap-6 pt-4 mt-4 border-t border-white/5">
                                                        <div className="flex flex-col gap-1">
                                                            <span className="text-[9px] font-black text-gray-600 uppercase tracking-widest">Triage CVSS</span>
                                                            <span className="text-xs font-black text-indigo-400 font-mono tracking-widest bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">{dispute.report_detail.ai_cvss || 'PENDING'}</span>
                                                        </div>
                                                        <div className="flex flex-col gap-1">
                                                             <span className="text-[9px] font-black text-gray-600 uppercase tracking-widest">AI Assessment State</span>
                                                             <span className="text-xs font-black text-emerald-400 tracking-tighter">AUTHENTICATED</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ) : activeTab === 'review' ? (
                                                <div className="p-8 bg-white/[0.02] border border-white/5 rounded-[32px] space-y-6">
                                                    <StarRating rating={dispute.review_detail?.rating || 0} />
                                                    <p className="text-lg font-black text-white italic tracking-tight">"{dispute.review_detail?.comment || 'Null Comment Transmission'}"</p>
                                                    <div className="text-[10px] font-black text-gray-600 uppercase tracking-widest flex items-center gap-2">
                                                        <Users size={12} /> AGENT HASH: {dispute.review_detail?.reviewer_user_id?.substring(0, 16)}
                                                    </div>
                                                </div>
                                            ) : null}
                                        </div>

                                        {/* Right Side: The Reason for Dispute */}
                                        <div className="space-y-6">
                                            <label className="block text-[10px] font-black text-red-400 uppercase tracking-widest border-l-2 border-red-500 pl-4">Contention Log</label>
                                            <div className="p-8 bg-red-500/5 border border-red-500/10 rounded-[32px] relative overflow-hidden group/audit">
                                                <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
                                                <h5 className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-4">Escalation Rationale</h5>
                                                <p className="text-base text-gray-200 font-medium leading-relaxed whitespace-pre-wrap">
                                                    {activeTab === 'report' ? dispute.report_detail?.rejection_reason : dispute.reason}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <ActionButtons
                                        disputeId={dispute.dispute_id}
                                        onResolve={handleResolve}
                                        isProcessing={isProcessing}
                                    />
                                </motion.div>
                            ))}
                        </div>
                    )}
                </AnimatePresence>
            </PremiumCard>
        </div>
    );
}
