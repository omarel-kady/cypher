import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { adminApi } from '../../api';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common.jsx';
import { Users, Activity, ShieldCheck, ShieldAlert, ArrowRight, CheckCircle, Bot, Zap, Globe, FileText } from 'lucide-react';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import { PremiumStatBox, PremiumShimmer, PremiumCard } from '../../components/PremiumUI';
import { StaggerChildren, ScrollReveal } from '../../components/animation';
import { formatMoney } from '../../utils/money';

export default function AdminDashboard() {
    const [activeTab, setActiveTab] = useState('overview'); 
    const qc = useQueryClient();

    const { data: stats, isLoading: isStatsLoading, isError: isStatsError } = useQuery({
        queryKey: ['adminStats'],
        queryFn: () => adminApi.getStats().then(r => r.data),
        retry: false,
        refetchInterval: 60000,
    });

    const { data: analytics } = useQuery({
        queryKey: ['adminAnalytics'],
        queryFn: () => adminApi.getAnalytics(30).then(r => r.data),
        retry: false,
    });

    const { data: editReqData, isLoading: isEditReqLoading } = useQuery({
        queryKey: ['adminEditRequests'],
        queryFn: () => adminApi.getEditRequests({ status: 'PENDING', page_size: 50 }).then(r => r.data),
        enabled: activeTab === 'edit-requests'
    });

    const { data: aiVerifData, isLoading: isAiVerifLoading } = useQuery({
        queryKey: ['adminAiVerifications'],
        queryFn: () => adminApi.getAiVerifications({ page_size: 50 }).then(r => r.data),
        enabled: activeTab === 'ai-verifications'
    });

    const editReqMutation = useMutation({
        mutationFn: ({ id, approved, admin_note }) => adminApi.reviewEditRequest(id, { approved, admin_note }),
        onSuccess: () => {
            toast.success('Response synchronized');
            qc.invalidateQueries(['adminEditRequests']);
        },
        onError: err => toast.error(err.response?.data?.detail || 'Action failed'),
    });

    if (isStatsLoading && activeTab === 'overview') {
        return (
            <div className="space-y-6 sm:space-y-10">
                <div className="h-10 w-48 sm:w-72 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-40 sm:h-48 rounded-[24px] sm:rounded-[32px]" />)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-24 sm:h-32 rounded-[24px] sm:rounded-[32px]" />)}
                </div>
            </div>
        );
    }

    if (isStatsError && activeTab === 'overview') {
        return (
            <div className="pb-20">
                <PageHeader title="Connection Error" subtitle="The system could not retrieve administrative data." />
                <EmptyState 
                    icon={ShieldAlert} 
                    title="Access Error" 
                    description="We couldn't load the platform stats. Please check your connection or try again later."
                    action={<button onClick={() => qc.invalidateQueries(['adminStats'])} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-semibold text-xs uppercase tracking-widest">Retry Connection</button>}
                />
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10">
            <ScrollReveal once={false} delay={0.05} distance={20}>
            <PageHeader
                title="Admin Dashboard"
                subtitle="Manage platform users, organizations, and security audits."
            />
            </ScrollReveal>

            <div className="flex gap-2 p-1 bg-[#111214] border border-white/5 rounded-2xl w-full overflow-x-auto no-scrollbar">
                {[
                    { key: 'overview',         label: 'Overview' },
                    { key: 'edit-requests',    label: 'Edit Requests' },
                    { key: 'ai-verifications', label: 'AI Verifications' },
                ].map(({ key, label }) => (
                    <button
                        key={key}
                        className={`px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-xs font-semibold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === key ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
                        onClick={() => setActiveTab(key)}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {activeTab === 'overview' && stats && (
                <div className="space-y-10 animate-fadeIn">
                    <StaggerChildren staggerDelay={0.07} className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                        <StaggerChildren.Item><PremiumStatBox title="Users" value={stats.total_users || 0} icon={Users} color="indigo" trend="TRUSTED" /></StaggerChildren.Item>
                        <StaggerChildren.Item><PremiumStatBox title="Active Programs" value={stats.active_programs || 0} icon={Globe} color="emerald" trend="OPTIMIZED" /></StaggerChildren.Item>
                        <StaggerChildren.Item><PremiumStatBox title="Reports" value={stats.total_reports || 0} icon={Zap} color="blue" trend="+12" /></StaggerChildren.Item>
                        <StaggerChildren.Item><PremiumStatBox title="Paid Bounties" value={formatMoney(stats.total_bounties_paid || 0)} icon={ShieldCheck} color="green" trend="SECURE" /></StaggerChildren.Item>
                    </StaggerChildren>

                    <ScrollReveal once={false} delay={0.1} distance={20}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                        <Link to="/admin/users" className="p-6 sm:p-8 bg-[#111214] border border-white/5 rounded-[24px] sm:rounded-[32px] hover:border-indigo-500/30 transition-all group flex items-center justify-between">
                            <div className="flex items-center gap-4 sm:gap-5">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform"><Users size={18} /></div>
                                <div className="min-w-0">
                                    <div className="text-white text-xs sm:text-sm font-semibold uppercase tracking-tighter truncate">User Management</div>
                                    <div className="text-xs sm:text-xs text-indigo-400 font-semibold mt-1 uppercase tracking-widest">Access Controls</div>
                                </div>
                            </div>
                            <ArrowRight size={18} className="text-gray-800 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all shrink-0" />
                        </Link>

                        <Link to="/admin/organizations" className="p-6 sm:p-8 bg-[#111214] border border-white/5 rounded-[24px] sm:rounded-[32px] hover:border-sky-500/30 transition-all group flex items-center justify-between">
                            <div className="flex items-center gap-4 sm:gap-5">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-sky-500/10 flex items-center justify-center text-sky-400 group-hover:scale-110 transition-transform"><ShieldCheck size={18} /></div>
                                <div className="min-w-0">
                                    <div className="text-white text-xs sm:text-sm font-semibold uppercase tracking-tighter truncate">Organization Verification</div>
                                    <div className="text-xs sm:text-xs text-indigo-400 font-semibold mt-1 uppercase tracking-widest">{stats.pending_verifications || 0} Pending</div>
                                </div>
                            </div>
                            <ArrowRight size={18} className="text-gray-800 group-hover:text-sky-400 group-hover:translate-x-1 transition-all shrink-0" />
                        </Link>

                        <Link to="/admin/disputes" className="p-6 sm:p-8 bg-[#111214] border border-white/5 rounded-[24px] sm:rounded-[32px] hover:border-red-500/30 transition-all group flex items-center justify-between sm:col-span-2 lg:col-span-1">
                            <div className="flex items-center gap-4 sm:gap-5">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-red-500/10 flex items-center justify-center text-red-400 group-hover:scale-110 transition-transform"><ShieldAlert size={18} /></div>
                                <div className="min-w-0">
                                    <div className="text-white text-xs sm:text-sm font-semibold uppercase tracking-tighter truncate">Disputes</div>
                                    <div className="text-xs sm:text-xs text-indigo-400 font-semibold mt-1 uppercase tracking-widest">{stats.open_disputes || 0} Active</div>
                                </div>
                            </div>
                            <ArrowRight size={18} className="text-gray-800 group-hover:text-red-400 group-hover:translate-x-1 transition-all shrink-0" />
                        </Link>
                    </div>
                    </ScrollReveal>

                    <ScrollReveal once={false} delay={0.15} distance={20}>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                         <PremiumCard title="AI Analysis" icon={Bot} className="lg:col-span-1">
                             <div className="space-y-6">
                                 <LoadMetric label="ACCEPTANCE RATE" value={`${analytics?.triage_performance?.acceptance_rate ?? 0}%`} percent={analytics?.triage_performance?.acceptance_rate ?? 0} color="bg-indigo-500" />
                                 <LoadMetric label="KYC APPROVAL RATE" value={`${analytics?.kyc_analytics?.approval_rate ?? 0}%`} percent={analytics?.kyc_analytics?.approval_rate ?? 0} color="bg-blue-500" />
                                 <LoadMetric label="AVG RESOLUTION" value={`${analytics?.triage_performance?.avg_resolution_hours ?? 0}h`} percent={Math.min(100, 100 - Math.min(100, (analytics?.triage_performance?.avg_resolution_hours ?? 0) / 72 * 100))} color="bg-emerald-500" />
                             </div>
                         </PremiumCard>
                         
                         <PremiumCard title="Platform Activity" icon={Activity} className="lg:col-span-2">
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8">
                                 <div className="p-4 sm:p-6 bg-white/[0.02] border border-white/5 rounded-2xl sm:rounded-3xl">
                                     <div className="text-3xl sm:text-4xl font-semibold text-white mb-1 sm:mb-2">{stats.reports_in_triage || 0}</div>
                                     <div className="text-xs sm:text-xs text-indigo-400 font-semibold uppercase tracking-widest">Reports in Triage</div>
                                 </div>
                                 <div className="p-4 sm:p-6 bg-white/[0.02] border border-white/5 rounded-2xl sm:rounded-3xl">
                                     <div className="text-3xl sm:text-4xl font-semibold text-white mb-1 sm:mb-2">{stats.open_disputes || 0}</div>
                                     <div className="text-xs sm:text-xs text-indigo-400 font-semibold uppercase tracking-widest">Open Disputes</div>
                                 </div>
                             </div>
                         </PremiumCard>
                    </div>
                    </ScrollReveal>
                </div>
            )}

            {(activeTab === 'edit-requests' || activeTab === 'ai-verifications') && (
                <PremiumCard title={activeTab === 'edit-requests' ? "Edit Requests" : "AI Verifications"}>
                    <div className="py-20 text-center opacity-10">
                        <FileText size={60} className="mx-auto mb-4" />
                        <div className="font-semibold text-xs uppercase tracking-widest">No Items Pending</div>
                    </div>
                </PremiumCard>
            )}
        </div>
    );
}

function LoadMetric({ label, value, percent, color }) {
    return (
        <div>
            <div className="flex justify-between items-end mb-3">
                <span className="text-xs font-semibold text-indigo-400 tracking-widest uppercase">{label}</span>
                <span className="text-sm font-semibold text-white">{value}</span>
            </div>
            <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 shadow-inner">
                <motion.div initial={{ width: 0 }} animate={{ width: `${percent}%` }} transition={{ duration: 1, delay: 0.2 }} className={`h-full ${color}`} />
            </div>
        </div>
    );
}
