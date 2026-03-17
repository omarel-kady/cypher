import { useQuery } from '@tanstack/react-query';
import { orgsApi } from '../../api';
import { PageHeader, StatCard, EmptyState, LoadingSpinner, StatusBadge } from '../../components/common.jsx';
import { LayoutDashboard, Users, ShieldAlert, FileText, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function OrgDashboard() {
    const { data: stats, isLoading } = useQuery({
        queryKey: ['orgStats'],
        queryFn: async () => {
            const res = await orgsApi.getStats();
            return res.data;
        }
    });

    if (isLoading) {
        return (
            <div className="flex justify-center py-20">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    const recentApplications = stats?.recent_applications || [];
    const recentReports = stats?.recent_reports || [];
    const totalPayoutsFormatted = `$${(stats?.total_payouts || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

    return (
        <div>
            <PageHeader
                title="Organization Dashboard"
                subtitle="Overview of your programs, researchers, and reports."
                actions={
                    <Link to="/org/programs/create" className="btn-primary">
                        <Plus className="h-4 w-4" /> New Program
                    </Link>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard title="Active Programs" value={stats?.active_programs ?? 0} icon={LayoutDashboard} color="indigo" />
                <StatCard title="Open Reports" value={stats?.open_reports ?? 0} icon={ShieldAlert} color="red" />
                <StatCard title="Total Payouts" value={totalPayoutsFormatted} icon={FileText} color="green" />
                <StatCard title="Active Researchers" value={stats?.active_researchers ?? 0} icon={Users} color="blue" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-medium text-white">Recent Applications</h3>
                        <Link to="/org/applications" className="text-xs text-indigo-400 hover:text-indigo-300">View all</Link>
                    </div>
                    {recentApplications.length === 0 ? (
                        <EmptyState
                            icon={Users}
                            title="No applications yet"
                            description="Researchers haven't applied to your programs yet."
                            action={<Link to="/org/programs" className="btn-secondary">Manage Programs</Link>}
                        />
                    ) : (
                        <div className="space-y-3">
                            {recentApplications.map((app) => (
                                <div key={app.application_id} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg border border-gray-700/50">
                                    <div>
                                        <div className="text-sm font-medium text-white">{app.program_title || 'Unknown Program'}</div>
                                        <div className="text-xs text-gray-400 mt-0.5">{new Date(app.created_at).toLocaleDateString()}</div>
                                    </div>
                                    <StatusBadge status={app.status} />
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="card p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-medium text-white">Recent Reports</h3>
                        <Link to="/org/reports" className="text-xs text-indigo-400 hover:text-indigo-300">View all</Link>
                    </div>
                    {recentReports.length === 0 ? (
                        <EmptyState
                            icon={ShieldAlert}
                            title="No accepted reports yet"
                            description="Vulnerability reports will appear here once triaged."
                            action={<Link to="/org/programs" className="btn-secondary">View Programs</Link>}
                        />
                    ) : (
                        <div className="space-y-3">
                            {recentReports.map((report) => (
                                <div key={report.report_id} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg border border-gray-700/50">
                                    <div>
                                        <div className="text-sm font-medium text-white truncate max-w-[200px]" title={report.title}>{report.title}</div>
                                        <div className="text-xs text-gray-400 mt-0.5">{new Date(report.submitted_at).toLocaleDateString()}</div>
                                    </div>
                                    <StatusBadge status={report.status} />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
