import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { reportsApi } from '../../../api';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Plus, FileText, ChevronRight, Clock, Box, Pencil } from 'lucide-react';
import { PageHeader, StatusBadge } from '../../../components/common';
import { PremiumCard, PremiumStatBox } from '../../../components/PremiumUI';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../../store/authStore';

const STATUS_STYLES = {
    SUBMITTED: 'bg-blue-500/20 text-blue-400',
    IN_REVIEW: 'bg-yellow-500/20 text-yellow-400',
    NEEDS_INFO: 'bg-orange-500/20 text-orange-400',
    ACCEPTED: 'bg-green-500/20 text-green-400',
    REJECTED: 'bg-red-500/20 text-red-400',
    RESOLVED: 'bg-gray-500/20 text-gray-400',
    DRAFT: 'bg-gray-600/20 text-gray-500',
};

export default function ReportList() {
    const [page, setPage] = useState(1);
    const [view, setView] = useState('all');
    const navigate = useNavigate();
    const pageSize = 20;
    const user = useAuthStore((s) => s.user);
    const userResearcherId = user?.researcher?.researcher_id ?? user?.researcher_id;

    const { data, isLoading, isError } = useQuery({
        queryKey: ['my-reports', page],
        queryFn: () => reportsApi.list({ page, page_size: pageSize }).then((r) => r.data),
    });

    const reports = data?.items || [];
    const filteredReports = reports.filter((report) => {
        if (view === 'mine') {
            return report.researcher_id === userResearcherId;
        }
        if (view === 'collaborations') {
            return report.researcher_id !== userResearcherId;
        }
        return true;
    });
    const totalPages = data?.pages || 1;

    return (
        <div className="space-y-10 pb-20">
            <PageHeader
                title="My Reports"
                subtitle="View and manage all your submitted reports and their status."
                actions={
                    <Link to="/researcher/reports/new" className="btn-primary flex items-center gap-3 px-6 py-3 rounded-2xl shadow-lg shadow-indigo-600/20">
                        <Plus size={18} />
                        <span className="text-[10px] font-black uppercase tracking-widest italic">New Report</span>
                    </Link>
                }
            />

            {isLoading && (
                <div className="flex justify-center py-24">
                    <Loader2 className="animate-spin h-10 w-10 text-indigo-500" />
                </div>
            )}

            {isError && (
                <div className="card p-10 text-center border-red-500/20 text-red-500 font-black uppercase tracking-widest text-xs">
                    ERROR: Failed to retrieve report data
                </div>
            )}

            {!isLoading && !isError && reports.length === 0 && (
                <div className="card p-20 text-center space-y-6 rounded-[48px] border border-white/5">
                    <FileText className="h-16 w-16 text-gray-800 mx-auto" />
                    <div>
                        <p className="text-gray-600 font-black uppercase tracking-[0.2em] text-xs">No Reports Found</p>
                        <p className="text-[10px] text-gray-700 font-black uppercase tracking-widest mt-2 italic">You haven't submitted any reports yet.</p>
                    </div>
                    <Link to="/researcher/reports/new" className="inline-block text-indigo-400 hover:text-white transition-all text-[10px] font-black uppercase tracking-[0.3em] border-b border-indigo-400/30 pb-1">
                        CREATE YOUR FIRST REPORT
                    </Link>
                </div>
            )}

            {reports.length > 0 && (
                <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                        {[
                            { key: 'all', label: 'All Reports' },
                            { key: 'mine', label: 'My Reports' },
                            { key: 'collaborations', label: 'Collaborations' },
                        ].map((option) => (
                            <button
                                key={option.key}
                                onClick={() => setView(option.key)}
                                className={`px-4 py-2 rounded-xl border text-[9px] font-black uppercase tracking-widest transition-all ${
                                    view === option.key
                                        ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-400'
                                        : 'bg-white/[0.03] border-white/5 text-zinc-500 hover:border-white/10'
                                }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>

                    <div className="hidden lg:grid grid-cols-12 px-10 py-5 text-[10px] font-black text-indigo-400/60 uppercase tracking-widest border-b border-white/5 mb-4 leading-none">
                        <div className="col-span-5">Report Title</div>
                        <div className="col-span-2 text-center">Bugs</div>
                        <div className="col-span-2 text-center">Status</div>
                        <div className="col-span-2 text-center">Submitted At</div>
                        <div className="col-span-1 text-right">View</div>
                    </div>

                    <div className="space-y-4">
                        {filteredReports.map((report) => (
                            <motion.div
                                key={report.report_id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                onClick={() => navigate(report.status === 'DRAFT' ? `/researcher/reports/edit/${report.report_id}` : `/researcher/reports/${report.report_id}`)}
                                className="flex flex-col lg:grid lg:grid-cols-12 items-stretch lg:items-center px-6 sm:px-10 py-6 sm:py-8 bg-[#111214] border border-white/5 hover:border-indigo-500/30 rounded-[28px] sm:rounded-[40px] transition-all cursor-pointer group relative overflow-hidden gap-6"
                            >
                                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/[0.02] blur-[80px] group-hover:bg-indigo-500/5 transition-all" />
                                
                                {/* Title */}
                                <div className="lg:col-span-5 flex items-center gap-5 relative z-10">
                                    <div className="w-12 h-12 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center text-gray-700 group-hover:text-indigo-400 group-hover:scale-110 transition-all shrink-0">
                                        <FileText size={22} />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-sm sm:text-base font-black text-white uppercase tracking-tight group-hover:text-indigo-400 transition-colors leading-tight truncate" title={report.title}>
                                            {report.title}
                                        </div>
                                        <div className="text-[9px] font-black text-indigo-400/30 uppercase tracking-[0.2em] mt-1.5 flex items-center gap-2">
                                            <span className="px-2 py-0.5 bg-indigo-500/10 rounded-md border border-indigo-500/10">ID: {report.report_id.substring(0, 10)}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Stats container for mobile */}
                                <div className="flex flex-wrap items-center justify-between gap-4 lg:contents pt-6 lg:pt-0 border-t lg:border-none border-white/5">
                                    <div className="lg:col-span-2 flex justify-start lg:justify-center items-center gap-2">
                                        <Box size={14} className="text-gray-700 lg:hidden" />
                                        <span className="text-xs font-black text-white lg:text-gray-400">
                                            {report.total_bugs_submitted} <span className="text-[10px] text-gray-700 lg:hidden">BUGS</span>
                                        </span>
                                    </div>

                                    <div className="lg:col-span-2 flex justify-center">
                                        <StatusBadge status={report.status} />
                                    </div>

                                    <div className="lg:col-span-2 flex justify-center">
                                        <div className="text-[10px] sm:text-xs font-black text-gray-700 lg:text-gray-600 uppercase tracking-widest flex items-center gap-2">
                                            <Clock size={12} className="text-indigo-400/20" />
                                            {report.submitted_at ? new Date(report.submitted_at).toLocaleDateString() : '—'}
                                        </div>
                                    </div>

                                    <div className="lg:col-span-1 flex justify-end">
                                        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-gray-800 group-hover:text-white group-hover:bg-indigo-600 transition-all">
                                            {report.status === 'DRAFT' ? <Pencil size={18} /> : <ChevronRight size={20} />}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className="flex justify-between items-center px-10 py-6 bg-black/20 border border-white/5 rounded-[32px] mt-10">
                            <button
                                onClick={(e) => { e.stopPropagation(); setPage((p) => Math.max(1, p - 1)); }}
                                disabled={page === 1}
                                className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-600 hover:text-indigo-400 disabled:opacity-20 transition-all"
                            >
                                PREVIOUS
                            </button>
                            <span className="text-[10px] font-black text-indigo-400/50 uppercase tracking-[0.4em]">PAGE {page} // {totalPages}</span>
                            <button
                                onClick={(e) => { e.stopPropagation(); setPage((p) => Math.min(totalPages, p + 1)); }}
                                disabled={page === totalPages}
                                className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-600 hover:text-indigo-400 disabled:opacity-20 transition-all"
                            >
                                NEXT
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
