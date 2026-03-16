import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { reportsApi } from '../../../api';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Plus, FileText } from 'lucide-react';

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
    const navigate = useNavigate();
    const pageSize = 20;

    const { data, isLoading, isError } = useQuery({
        queryKey: ['my-reports', page],
        queryFn: () => reportsApi.list({ page, page_size: pageSize }).then((r) => r.data),
    });

    const reports = data?.items || [];
    const totalPages = data?.pages || 1;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-white">My Reports</h1>
                <Link to="/researcher/reports/new" className="btn-primary px-4 py-2 flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    New Report
                </Link>
            </div>

            {isLoading && (
                <div className="flex justify-center py-12">
                    <Loader2 className="animate-spin h-8 w-8 text-indigo-400" />
                </div>
            )}

            {isError && (
                <div className="card p-6 text-center text-red-400">Failed to load reports.</div>
            )}

            {!isLoading && !isError && reports.length === 0 && (
                <div className="card p-12 text-center space-y-3">
                    <FileText className="h-12 w-12 text-gray-600 mx-auto" />
                    <p className="text-gray-400">No reports submitted yet.</p>
                    <Link to="/researcher/reports/new" className="text-indigo-400 hover:text-indigo-300 text-sm">
                        Submit your first report
                    </Link>
                </div>
            )}

            {reports.length > 0 && (
                <div className="card overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="border-b border-gray-800">
                            <tr className="text-gray-500 text-left">
                                <th className="px-4 py-3">Title</th>
                                <th className="px-4 py-3">Bugs</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Submitted</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reports.map((report) => (
                                <tr
                                    key={report.report_id}
                                    onClick={() => navigate(`/researcher/reports/${report.report_id}`)}
                                    className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors cursor-pointer"
                                >
                                    <td className="px-4 py-3">
                                        <span className="text-gray-200 font-medium hover:text-indigo-400 transition-colors">{report.title}</span>
                                    </td>
                                    <td className="px-4 py-3 text-gray-400">{report.total_bugs_submitted}</td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[report.status] || 'text-gray-400'}`}>
                                            {report.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-gray-500">
                                        {report.submitted_at
                                            ? new Date(report.submitted_at).toLocaleDateString()
                                            : '—'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {totalPages > 1 && (
                        <div className="flex justify-between items-center px-4 py-3 border-t border-gray-800">
                            <button
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="text-sm text-gray-400 hover:text-white disabled:opacity-40"
                            >
                                Previous
                            </button>
                            <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
                            <button
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="text-sm text-gray-400 hover:text-white disabled:opacity-40"
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
