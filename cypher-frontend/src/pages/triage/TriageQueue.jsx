import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { triageApi } from '../../api';
import { PageHeader, StatusBadge, SeverityBadge, EmptyState } from '../../components/common.jsx';
import { FileText, Clock, Activity, Shield, Zap, ChevronRight, Filter, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { motion } from 'framer-motion';

export default function TriageQueue() {
    const [statusFilter, setStatusFilter] = useState('');
    const [myQueue, setMyQueue] = useState(false);

    const { data, isLoading } = useQuery({
        queryKey: ['triageQueue', statusFilter, myQueue],
        queryFn: async () => {
            const params = { page: 1, page_size: 50, my_queue: myQueue };
            if (statusFilter) params.status_filter = statusFilter;
            const res = await triageApi.getQueue(params);
            return res.data;
        }
    });

    if (isLoading) {
        return (
            <div className="space-y-10">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-32 rounded-3xl" />)}
                </div>
                <PremiumShimmer className="h-[600px] rounded-[48px]" />
            </div>
        );
    }

    const reports = data?.items || [];
    const pendingCount = reports.filter(r => r.status === 'SUBMITTED').length;
    const reviewCount = reports.filter(r => r.status === 'IN_REVIEW').length;

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader
                title="Triage Pipeline"
                subtitle="Evaluate incoming vulnerability telemetry, manage operational priority, and orchestrate disclosure workflows."
            />

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                <PremiumStatBox title="Active Ingress" value={data?.total ?? reports.length} icon={Activity} color="indigo" trend="MONITORED" />
                <PremiumStatBox title="Newly Submitted" value={pendingCount} icon={Zap} color="amber" trend="PRIORITY" />
                <PremiumStatBox title="Under Review" value={reviewCount} icon={Shield} color="emerald" trend="OPTIMIZED" className="col-span-2 md:col-span-1" />
            </div>

            <PremiumCard
                title="Vulnerability Command Queue"
                icon={FileText}
                actions={
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        {/* My Queue toggle */}
                        <button
                            onClick={() => setMyQueue(v => !v)}
                            className={`flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-[9px] sm:text-[10px] font-black uppercase tracking-widest border transition-all ${
                                myQueue
                                    ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20'
                                    : 'bg-black/40 border-white/5 text-gray-500 hover:text-white'
                            }`}
                        >
                            <User size={12} />
                            {myQueue ? 'Personal Queue' : 'Collective'}
                        </button>

                        {/* Status filter */}
                        <div className="flex items-center gap-3 bg-black/40 border border-white/5 rounded-2xl px-5 py-3">
                            <Filter size={14} className="text-gray-600 shrink-0" />
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="bg-transparent text-[10px] font-black text-white uppercase tracking-widest outline-none cursor-pointer w-full"
                            >
                                <option value="">ALL_SECTORS</option>
                                <option value="SUBMITTED">NEW_INGRESS</option>
                                <option value="IN_REVIEW">ACTIVE_REVIEW</option>
                                <option value="NEEDS_INFO">PENDING_INTEL</option>
                            </select>
                        </div>
                    </div>
                }
            >
                {reports.length === 0 ? (
                    <EmptyState
                        icon={FileText}
                        title={myQueue ? 'YOUR QUEUE IS CLEAR' : 'PIPELINE STANDBY'}
                        description={myQueue ? 'No reports are currently assigned to you.' : 'No active vulnerability signatures detected in the current triage sector.'}
                    />
                ) : (
                    <div className="space-y-4">
                        <div className="hidden lg:grid grid-cols-12 px-8 py-4 text-[10px] font-black text-indigo-400/80 uppercase tracking-widest border-b border-white/5 mb-4 leading-none">
                            <div className="col-span-4">Vulnerability Manifest</div>
                            <div className="col-span-2 text-center">Dispatcher</div>
                            <div className="col-span-2 text-center">Threat Level</div>
                            <div className="col-span-2 text-center">Status</div>
                            <div className="col-span-1 text-center">Date</div>
                            <div className="col-span-1 text-right">Link</div>
                        </div>

                        <div className="space-y-3">
                            {reports.map((report) => (
                                <motion.div
                                    key={report.report_id}
                                    initial={{ opacity: 0, scale: 0.98 }}
                                    whileInView={{ opacity: 1, scale: 1 }}
                                    viewport={{ once: true }}
                                    className="flex flex-col lg:grid lg:grid-cols-12 items-stretch lg:items-center px-6 sm:px-8 py-5 sm:py-6 bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-[24px] sm:rounded-[32px] transition-all group gap-4 sm:gap-6"
                                >
                                    {/* Title */}
                                    <div className="lg:col-span-4 flex items-center gap-4">
                                        <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl bg-[#0a0b0d] border border-white/10 flex items-center justify-center text-gray-700 group-hover:text-indigo-400 transition-colors shrink-0">
                                            <FileText size={20} />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-sm font-black text-white uppercase tracking-tight group-hover:text-indigo-400 transition-colors leading-tight mb-1 truncate" title={report.title}>
                                                {report.title}
                                            </div>
                                            <div className="text-[9px] font-black text-indigo-400/40 uppercase tracking-widest leading-none">
                                                ID_SEC_{report.report_id.substring(0, 12)}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Middle info container for mobile */}
                                    <div className="flex flex-wrap items-center justify-between gap-4 lg:contents pt-4 lg:pt-0 border-t lg:border-none border-white/5">
                                        {/* Assigned to */}
                                        <div className="lg:col-span-2 flex justify-start lg:justify-center">
                                            {report.assigned_to ? (
                                                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                                                    <div className="w-5 h-5 rounded-full bg-indigo-500/20 flex items-center justify-center text-[9px] font-black text-indigo-400">
                                                        {report.assigned_to.full_name?.charAt(0) ?? '?'}
                                                    </div>
                                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest truncate max-w-[80px]">
                                                        {report.assigned_to.username}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-[9px] font-black text-gray-700 uppercase tracking-widest italic">UNASSIGNED</span>
                                            )}
                                        </div>

                                        {/* Severity */}
                                        <div className="lg:col-span-2 flex justify-center">
                                            <SeverityBadge severity={report.claimed_severity || 'NONE'} />
                                        </div>

                                        {/* Status */}
                                        <div className="lg:col-span-2 flex justify-center">
                                            <StatusBadge status={report.status} />
                                        </div>

                                        {/* Date */}
                                        <div className="lg:col-span-1 text-right lg:text-center">
                                            <div className="text-[9px] font-black text-gray-500 uppercase tracking-widest flex items-center justify-end lg:justify-center gap-1.5">
                                                <Clock size={11} className="text-indigo-400/30" />
                                                {new Date(report.created_at).toLocaleDateString()}
                                            </div>
                                        </div>

                                        {/* Action */}
                                        <div className="lg:col-span-1 flex justify-end">
                                            <Link
                                                to={`/triage/reports/${report.report_id}`}
                                                className="w-full lg:w-auto flex items-center justify-center gap-3 px-5 py-3 lg:p-3 bg-white/5 hover:bg-indigo-600 hover:text-white rounded-xl text-[9px] font-black uppercase tracking-widest lg:text-transparent lg:group-hover:text-indigo-400 transition-all border border-white/5 lg:border-none"
                                            >
                                                <span className="lg:hidden">EXPLORE DATA</span>
                                                <ChevronRight size={18} />
                                            </Link>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                )}
            </PremiumCard>
        </div>
    );
}
