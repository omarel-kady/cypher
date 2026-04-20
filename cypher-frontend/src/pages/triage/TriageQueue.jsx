import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { triageApi } from '../../api';
import { PageHeader, StatusBadge, SeverityBadge, EmptyState } from '../../components/common.jsx';
import { FileText, Clock, Activity, Shield, Zap, ChevronRight, Filter, User } from 'lucide-react';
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
                title="Report Queue"
                subtitle="Review submitted reports, assign priorities, and manage the disclosure process."
            />

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                <PremiumStatBox title="Total Reports" value={data?.total ?? reports.length} icon={Activity} color="indigo" trend="MONITORED" />
                <PremiumStatBox title="New Reports" value={pendingCount} icon={Zap} color="amber" trend="PRIORITY" />
                <PremiumStatBox title="Under Review" value={reviewCount} icon={Shield} color="emerald" trend="OPTIMIZED" className="col-span-2 md:col-span-1" />
            </div>

            <PremiumCard
                title="Report Queue"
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
                        <div className="hidden lg:grid grid-cols-12 px-8 py-4 text-[10px] font-black text-indigo-400/80 uppercase tracking-widest border-b border-white/5 mb-4 leading-none">
                            <div className="col-span-4">Report Details</div>
                            <div className="col-span-2 text-center">Assigned To</div>
                            <div className="col-span-2 text-center">Severity</div>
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
                                                ID: {report.report_id.substring(0, 12)}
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
                                                <span className="lg:hidden">VIEW DETAILS</span>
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
