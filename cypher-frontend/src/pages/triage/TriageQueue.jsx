import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { triageApi } from '../../api';
import { PageHeader, StatusBadge, SeverityBadge, EmptyState } from '../../components/common.jsx';
import { FileText, Activity, Shield, Zap, ChevronRight, Filter, User, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PremiumCard, PremiumStatBox, PremiumShimmer, PremiumDropdown } from '../../components/PremiumUI';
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
        },
        refetchInterval: 30000,
    });

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-32 rounded-2xl" />)}
                </div>
                <PremiumShimmer className="h-[600px] rounded-2xl" />
            </div>
        );
    }

    const reports = data?.items || [];
    const pendingCount = reports.filter(r => r.status === 'SUBMITTED').length;
    const reviewCount = reports.filter(r => r.status === 'IN_REVIEW').length;
    const readyCount = reports.filter(r => r.review_complete).length;

    return (
        <div className="pb-20 space-y-6 leading-none">
            <PageHeader
                title="Report Queue"
                subtitle="Review submitted reports, assign priorities, and manage the disclosure process."
            />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                <PremiumStatBox title="Total Reports" value={data?.total ?? reports.length} icon={Activity} color="indigo" trend="MONITORED" />
                <PremiumStatBox title="New Reports" value={pendingCount} icon={Zap} color="amber" trend="PRIORITY" />
                <PremiumStatBox title="Under Review" value={reviewCount} icon={Shield} color="emerald" trend="ACTIVE" />
                <PremiumStatBox title="Ready Finalize" value={readyCount} icon={CheckCircle2} color="blue" trend="VALIDATED" />
            </div>

            <PremiumCard
                title="Report Queue"
                icon={FileText}
                actions={
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        {/* My Queue toggle */}
                        <button
                            onClick={() => setMyQueue(v => !v)}
                            className={`btn flex items-center gap-2 text-xs border transition-all ${
                                myQueue
                                    ? 'btn-primary border-indigo-500'
                                    : 'btn-secondary text-gray-500 hover:text-white'
                            }`}
                        >
                            <User size={12} />
                            {myQueue ? 'My Queue' : 'All Reports'}
                        </button>

                        {/* Status filter */}
                        <PremiumDropdown
                            placeholder="ALL REPORTS"
                            icon={Filter}
                            className="min-w-[180px]"
                            options={[
                                { label: 'ALL REPORTS', value: '' },
                                { label: 'NEW REPORTS', value: 'SUBMITTED' },
                                { label: 'IN REVIEW', value: 'IN_REVIEW' },
                                { label: 'NEEDS INFO', value: 'NEEDS_INFO' }
                            ]}
                            value={statusFilter}
                            onChange={v => setStatusFilter(v)}
                        />
                    </div>
                }
            >
                {reports.length === 0 ? (
                    <EmptyState
                        icon={FileText}
                        title={myQueue ? 'YOUR QUEUE IS CLEAR' : 'QUEUE EMPTY'}
                        description={myQueue ? 'No reports are currently assigned to you.' : 'No reports found in the current selection.'}
                    />
                ) : (
                    <div className="space-y-4">
                        <div className="hidden lg:grid grid-cols-12 px-4 py-3 text-xs text-gray-500 border-b border-white/5 mb-4 leading-none">
                            <div className="col-span-3">Report Details</div>
                            <div className="col-span-2 text-center">Assigned To</div>
                            <div className="col-span-2 text-center">Validation</div>
                            <div className="col-span-2 text-center">Severity</div>
                            <div className="col-span-2 text-center">Status</div>
                            <div className="col-span-1 text-right">Link</div>
                        </div>

                        <div className="space-y-3">
                            {reports.map((report) => (
                                <motion.div
                                    key={report.report_id}
                                    initial={{ opacity: 0, scale: 0.98 }}
                                    whileInView={{ opacity: 1, scale: 1 }}
                                    viewport={{ once: true }}
                                    className="flex flex-col lg:grid lg:grid-cols-12 items-stretch lg:items-center px-4 py-4 bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-[24px] transition-all group gap-4 sm:gap-6"
                                >
                                    {/* Title */}
                                    <div className="lg:col-span-3 flex items-center gap-4">
                                        <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl bg-[#0a0b0d] border border-white/10 flex items-center justify-center text-gray-700 group-hover:text-indigo-400 transition-colors shrink-0">
                                            <FileText size={20} />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-sm font-semibold text-white group-hover:text-indigo-400 transition-colors leading-tight mb-1 truncate" title={report.title}>
                                                {report.title}
                                            </div>
                                            <div className="text-xs text-gray-500 leading-none">
                                                ID: {report.report_id.substring(0, 12)}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Middle info container for mobile */}
                                    <div className="flex flex-wrap items-center justify-between gap-4 lg:contents pt-4 lg:pt-0 border-t lg:border-none border-white/5">
                                        {/* AI Risk */}
                                        {(() => {
                                            const maxSim = Math.max(0, ...(report.ai_flags || []).map(f => f.ai_similarity || 0));
                                            const reviewed = report.reviewed_bugs ?? 0;
                                            const total = report.total_bugs ?? 0;
                                            const pct = total ? Math.round((reviewed / total) * 100) : 0;
                                            const riskLabel = maxSim >= 0.95 ? 'Likely Dup' : maxSim >= 0.8 ? 'Dupe Risk' : 'Clean';
                                            const riskCls = maxSim >= 0.95
                                                ? 'text-red-400 bg-red-500/10 border-red-500/30'
                                                : maxSim >= 0.8
                                                    ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                                                    : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
                                            return (
                                                <div className="lg:col-span-2 min-w-[150px]">
                                                    <div className="flex items-center justify-between text-xs mb-1.5">
                                                        <span className="text-gray-500">{reviewed}/{total} Bugs</span>
                                                        <span className={`px-2 py-0.5 rounded-md border ${riskCls}`}>{riskLabel}</span>
                                                    </div>
                                                    {report.quality_score_overall !== null && report.quality_score_overall !== undefined && (
                                                        <div className="flex items-center justify-between text-xs mb-2 text-gray-500">
                                                            <span>Quality Score:</span>
                                                            <span className="text-white font-semibold">{report.quality_score_overall}/100</span>
                                                        </div>
                                                    )}
                                                    <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                                                        <div className={`h-full rounded-full ${report.review_complete ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${pct}%` }} />
                                                    </div>
                                                </div>
                                            );
                                        })()}

                                        {/* Assigned to */}
                                        <div className="lg:col-span-2 flex justify-start lg:justify-center">
                                            {report.assigned_to ? (
                                                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                                                    <div className="w-5 h-5 rounded-full bg-indigo-500/20 flex items-center justify-center text-xs font-semibold text-indigo-400">
                                                        {report.assigned_to.full_name?.charAt(0) ?? '?'}
                                                    </div>
                                                    <span className="text-xs text-gray-500 truncate max-w-[80px]">
                                                        {report.assigned_to.username}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-gray-500 italic">Unassigned</span>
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

                                        {/* Action */}
                                        <div className="lg:col-span-1 flex justify-end">
                                            <Link
                                                to={`/triage/reports/${report.report_id}`}
                                                className="btn btn-secondary flex items-center gap-2 text-xs w-full lg:w-auto justify-center"
                                            >
                                                <span className="lg:hidden">View Details</span>
                                                <ChevronRight size={14} />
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
