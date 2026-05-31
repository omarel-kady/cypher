import { useState, useEffect } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { triageApi } from '../../api';
import { PageHeader, StatusBadge, SeverityBadge, EmptyState } from '../../components/common.jsx';
import { FileText, Activity, Shield, Zap, ChevronRight, Filter, User, CheckCircle2, Search, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PremiumCard, PremiumStatBox, PremiumShimmer, PremiumDropdown } from '../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';

export default function TriageQueue() {
    const [statusFilter, setStatusFilter] = useState('');
    const [myQueue, setMyQueue] = useState(false);
    const [teamQueue, setTeamQueue] = useState(false);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, 500);
        return () => clearTimeout(timer);
    }, [search]);

    const { data, isLoading, isPlaceholderData, isFetching } = useQuery({
        queryKey: ['triageQueue', statusFilter, myQueue, teamQueue, debouncedSearch],
        queryFn: async () => {
            const params = { page: 1, page_size: 50, my_queue: myQueue, team_queue: teamQueue, search: debouncedSearch };
            if (statusFilter) params.status_filter = statusFilter;
            const res = await triageApi.getQueue(params);
            return res.data;
        },
        placeholderData: keepPreviousData,
        refetchInterval: 30000,
    });

    const reports = data?.items || [];
    const pendingCount = reports.filter(r => r.status === 'SUBMITTED').length;
    const reviewCount = reports.filter(r => r.status === 'IN_REVIEW').length;
    const readyCount = reports.filter(r => r.review_complete).length;
    const isSearching = isFetching && isPlaceholderData;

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
                    <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 flex-wrap w-full lg:w-auto">
                        {/* Search Input */}
                        <div className="relative group min-w-[200px] lg:min-w-[280px]">
                            {isSearching ? (
                                <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 text-indigo-400 animate-spin" size={14} />
                            ) : (
                                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${search ? 'text-indigo-400' : 'text-gray-500 group-hover:text-gray-400'}`} size={14} />
                            )}
                            <input
                                type="text"
                                placeholder="Search reports, people, or emails..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-2.5 pl-9 pr-4 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-indigo-500/40 focus:bg-white/[0.05] transition-all"
                            />
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-wrap">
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

                            <button
                                onClick={() => setTeamQueue(v => !v)}
                                className={`btn flex items-center gap-2 text-xs border transition-all ${
                                    teamQueue
                                        ? 'bg-amber-500/10 border-amber-500 text-amber-500'
                                        : 'btn-secondary text-gray-500 hover:text-white'
                                }`}
                            >
                                <Shield size={12} />
                                {teamQueue ? 'Team Queue' : 'Sector View'}
                            </button>

                            {/* Status filter */}
                            <PremiumDropdown
                                placeholder="ALL REPORTS"
                                icon={Filter}
                                className="min-w-[150px] sm:min-w-[180px]"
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
                    </div>
                }
            >
                <div className={`transition-opacity duration-300 ${isSearching ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                    {isLoading && !data ? (
                        <div className="space-y-4">
                            {Array(5).fill(0).map((_, i) => (
                                <PremiumShimmer key={i} className="h-20 rounded-[24px]" />
                            ))}
                        </div>
                    ) : reports.length === 0 ? (
                        <EmptyState
                            icon={FileText}
                            title={myQueue ? 'YOUR QUEUE IS CLEAR' : 'QUEUE EMPTY'}
                            description={myQueue ? 'No reports are currently assigned to you.' : 'No reports found in the current selection.'}
                        />
                    ) : (
                        <div className="space-y-4">
                            <div className="hidden lg:grid grid-cols-12 px-4 py-2.5 text-xs text-gray-500 border-b border-white/5 mb-4 leading-none gap-4 lg:gap-2 xl:gap-4">
                                <div className="col-span-3">Report Details</div>
                                <div className="col-span-2 text-left pl-1">Validation</div>
                                <div className="col-span-2 text-center">Assigned To</div>
                                <div className="col-span-2 text-center">Severity</div>
                                <div className="col-span-2 text-center">Status</div>
                                <div className="col-span-1 text-right">Link</div>
                            </div>

                            <div className="space-y-3">
                                <AnimatePresence mode="popLayout">
                                    {reports.map((report) => (
                                        <Link
                                            key={report.report_id}
                                            to={`/triage/reports/${report.report_id}`}
                                            className="block no-underline"
                                        >
                                            <motion.div
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, scale: 0.95 }}
                                                whileHover={{ scale: 1.005 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.2 }}
                                                className="flex flex-col lg:grid lg:grid-cols-12 items-stretch lg:items-center px-4 py-3 bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-[24px] transition-all group gap-4 lg:gap-2 xl:gap-4 cursor-pointer"
                                            >
                                                {/* Title */}
                                                <div className="lg:col-span-3 flex items-center gap-3 min-w-0">
                                                    <div className="h-10 w-10 rounded-xl bg-[#0a0b0d] border border-white/10 flex items-center justify-center text-gray-700 group-hover:text-indigo-400 transition-colors shrink-0">
                                                        <FileText size={20} />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="text-sm font-semibold text-white group-hover:text-indigo-400 transition-colors leading-tight mb-1 truncate" title={report.title}>
                                                            {report.title}
                                                        </div>
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <div className="text-[10px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded bg-white/5 text-gray-500">ID: {report.report_id.substring(0, 8)}</div>
                                                            <span className="text-xs text-indigo-400/70 font-medium truncate">by {report.submitted_by || 'Anonymous'}</span>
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
                                                            <div className="lg:col-span-2 min-w-[120px] lg:min-w-0 xl:min-w-[140px]">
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
                                                        <div className="h-8 w-8 rounded-full border border-white/10 flex items-center justify-center group-hover:border-indigo-500/50 group-hover:bg-indigo-500/10 text-gray-500 group-hover:text-indigo-400 transition-all">
                                                            <ChevronRight size={16} />
                                                        </div>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        </Link>
                                    ))}
                                </AnimatePresence>
                            </div>
                        </div>
                    )}
                </div>
            </PremiumCard>
        </div>
    );
}
