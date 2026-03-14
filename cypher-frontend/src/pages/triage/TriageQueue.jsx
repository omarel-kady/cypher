import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { triageApi } from '../../api';
import { PageHeader, StatusBadge, SeverityBadge, LoadingSpinner, EmptyState } from '../../components/common.jsx';
import { FileText, Clock, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function TriageQueue() {
    const [statusFilter, setStatusFilter] = useState('');

    const { data, isLoading } = useQuery({
        queryKey: ['triageQueue', statusFilter],
        queryFn: async () => {
            const params = { page: 1, page_size: 50 };
            if (statusFilter) params.status = statusFilter;
            const res = await triageApi.getQueue(params);
            return res.data;
        }
    });

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const reports = data?.items || [];

    return (
        <div>
            <PageHeader
                title="Triage Queue"
                subtitle="Review incoming vulnerability reports and manage the triage pipeline."
            />

            <div className="mb-6 flex items-center gap-4">
                <label className="text-sm text-gray-400 font-medium">Filter by Status:</label>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="input max-w-[200px] text-sm py-1.5"
                >
                    <option value="">All Active</option>
                    <option value="SUBMITTED">Newly Submitted</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="NEEDS_INFO">Needs Info</option>
                </select>
            </div>

            <div className="card overflow-hidden">
                {reports.length === 0 ? (
                    <EmptyState
                        icon={FileText}
                        title="Queue is empty"
                        description="There are no reports matching the current filter."
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-gray-800/50 text-gray-400 border-b border-gray-800">
                                <tr>
                                    <th className="px-6 py-4 font-medium">Report Title</th>
                                    <th className="px-6 py-4 font-medium">Claimed Severity</th>
                                    <th className="px-6 py-4 font-medium">Status</th>
                                    <th className="px-6 py-4 font-medium">Submitted</th>
                                    <th className="px-6 py-4 font-medium text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {reports.map((report) => (
                                    <tr key={report.report_id} className="hover:bg-gray-800/20 transition-colors">
                                        <td className="px-6 py-4 font-medium text-white flex items-center gap-2">
                                            <FileText className="h-4 w-4 text-gray-500" />
                                            <span className="truncate max-w-[300px]" title={report.title}>{report.title}</span>
                                        </td>
                                        <td className="px-6 py-4">
                                            {/* Determine highest claimed severity from bugs */}
                                            <SeverityBadge severity={report.bugs?.[0]?.claimed_severity || 'NONE'} />
                                        </td>
                                        <td className="px-6 py-4"><StatusBadge status={report.status} /></td>
                                        <td className="px-6 py-4 flex items-center gap-1 text-gray-400">
                                            <Clock className="h-3 w-3" /> {new Date(report.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <Link to={`/triage/reports/${report.report_id}`} className="btn-primary py-1 px-3 text-xs">
                                                Review
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
