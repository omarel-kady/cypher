import { useState, useEffect } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { triageApi } from '../../api';
import { PageHeader, StatusBadge, SeverityBadge, EmptyState } from '../../components/common.jsx';
import { FileText, Activity, Shield, Zap, ChevronRight, Filter, CheckCircle2, Search, XCircle, ArrowUpRight, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PremiumCard, PremiumStatBox, PremiumShimmer, PremiumDropdown } from '../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';

export default function FinishedReports() {
    const [statusFilter, setStatusFilter] = useState('');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, 500);
        return () => clearTimeout(timer);
    }, [search]);

    const { data, isLoading, isPlaceholderData, isFetching } = useQuery({
        queryKey: ['finishedReports', statusFilter, debouncedSearch],
        queryFn: async () => {
            const params = { page: 1, page_size: 50, search: debouncedSearch };
            const res = await triageApi.getFinishedReports(params);
            return res.data;
        },
        placeholderData: keepPreviousData,
        refetchInterval: 30000,
    });

    const reports = data?.items || [];
    const isSearching = isFetching && isPlaceholderData;

    // Filter reports client-side for stat accuracy or showing filtered rows if we want,
    // but we can also count total resolved, accepted, rejected from the items list.
    const acceptedCount = reports.filter(r => r.status === 'ACCEPTED').length;
    const rejectedCount = reports.filter(r => r.status === 'REJECTED').length;
    const resolvedCount = reports.filter(r => r.status === 'RESOLVED').length;

    // Status filter option can also filter the local list or we can filter locally to match statusFilter
    const filteredReports = statusFilter 
        ? reports.filter(r => r.status === statusFilter)
        : reports;

    return (
        <div className="pb-20 space-y-6 leading-none">
            <PageHeader
                title="Finished Reports"
                subtitle="Review completed reports, archived vulnerabilities, and resolved security advisories."
            />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                <PremiumStatBox title="Total Finished" value={data?.total ?? reports.length} icon={Activity} color="indigo" trend="ARCHIVED" />
                <PremiumStatBox title="Accepted" value={acceptedCount} icon={CheckCircle2} color="emerald" trend="VALIDATED" />
                <PremiumStatBox title="Rejected" value={rejectedCount} icon={XCircle} color="rose" trend="DISMISSED" />
                <PremiumStatBox title="Resolved" value={resolvedCount} icon={ArrowUpRight} color="blue" trend="COMPLETED" />
            </div>

            <PremiumCard
                title="Finished Reports Archive"
                icon={FileText}
                actions={
                    <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
                        {/* Search Input */}
                        <div className="relative group min-w-[200px] lg:min-w-[280px]">
                            {isSearching ? (
                                <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 text-indigo-400 animate-spin" size={14} />
                            ) : (
                                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${search ? 'text-indigo-400' : 'text-gray-500 group-hover:text-gray-400'}`} size={14} />
                            )}
                            <input
                                type="text"
                                placeholder="Search finished reports, people..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-2.5 pl-9 pr-4 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-indigo-500/40 focus:bg-white/[0.05] transition-all"
                            />
                        </div>

                        {/* Status filter */}
                        <PremiumDropdown
                            placeholder="ALL FINISHED"
                            icon={Filter}
                            className="min-w-[180px]"
                            options={[
                                { label: 'ALL FINISHED', value: '' },
                                { label: 'ACCEPTED', value: 'ACCEPTED' },
                                { label: 'REJECTED', value: 'REJECTED' },
                                { label: 'RESOLVED', value: 'RESOLVED' }
                            ]}
                            value={statusFilter}
                            onChange={v => setStatusFilter(v)}
                        />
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
                    ) : filteredReports.length === 0 ? (
                        <EmptyState
                            icon={FileText}
                            title="NO FINISHED REPORTS"
                            description="No finalized reports match the current criteria."
                        />
                    ) : (
                        <div className="space-y-4">
                            <div className="hidden lg:grid grid-cols-12 px-4 py-3 text-xs text-gray-500 border-b border-white/5 mb-4 leading-none">
                                <div className="col-span-3">Report Details</div>
                                <div className="col-span-3 text-center">Assigned To</div>
                                <div className="col-span-2 text-center">Severity</div>
                                <div className="col-span-3 text-center">Status</div>
                                <div className="col-span-1 text-right">Link</div>
                            </div>

                            <div className="space-y-3">
                                <AnimatePresence mode="popLayout">
                                    {filteredReports.map((report) => (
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
                                                className="flex flex-col lg:grid lg:grid-cols-12 items-stretch lg:items-center px-4 py-4 bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-[24px] transition-all group gap-4 sm:gap-6 cursor-pointer"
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
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <div className="text-[10px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded bg-white/5 text-gray-500">ID: {report.report_id.substring(0, 8)}</div>
                                                            <span className="text-xs text-indigo-400/70 font-medium truncate">by {report.submitted_by || 'Anonymous'}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Middle info container for mobile */}
                                                <div className="flex flex-wrap items-center justify-between gap-4 lg:contents pt-4 lg:pt-0 border-t lg:border-none border-white/5">
                                                    {/* Assigned to */}
                                                    <div className="lg:col-span-3 flex justify-start lg:justify-center">
                                                        {report.assigned_to ? (
                                                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                                                                <div className="w-5 h-5 rounded-full bg-indigo-500/20 flex items-center justify-center text-xs font-semibold text-indigo-400">
                                                                    {report.assigned_to.full_name?.charAt(0) ?? '?'}
                                                                </div>
                                                                <span className="text-xs text-gray-500 truncate max-w-[120px]">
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
                                                    <div className="lg:col-span-3 flex justify-center">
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
