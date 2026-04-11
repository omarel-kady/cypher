import { useQuery } from '@tanstack/react-query';
import { applicationsApi, reportsApi, walletApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { PageHeader, StatCard, StatusBadge, EmptyState, LoadingSpinner } from '../../components/common.jsx';
import { Send, FileText, Wallet, ShieldAlert, AlertTriangle, Plus, Search, Star } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ResearcherDashboard() {
    const currentUser = useAuthStore((s) => s.user);
    const reputationScore = currentUser?.researcher?.reputation_score ?? 0;

    const { data: applications, isLoading: appsLoading } = useQuery({
        queryKey: ['myApplications'],
        queryFn: async () => {
            const res = await applicationsApi.myApplications();
            return res.data;
        }
    });

    const { data: reportsData, isLoading: reportsLoading } = useQuery({
        queryKey: ['myReports'],
        queryFn: async () => {
            const res = await reportsApi.list({ page: 1, page_size: 5 });
            return res.data;
        }
    });

    const { data: wallet, isLoading: walletLoading } = useQuery({
        queryKey: ['wallet'],
        queryFn: async () => {
            const res = await walletApi.get();
            return res.data;
        }
    });

    const isLoading = appsLoading || reportsLoading || walletLoading;
    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const appsList = applications || [];
    const reportsList = reportsData?.items || [];
    const selectedApps = appsList.filter((app) => app.status === 'SELECTED');
    const acceptedApps = appsList.filter((app) => app.status === 'ACCEPTED');
    const walletBalance = wallet?.current_balance ?? 0;
    const actionRequiredCount = selectedApps.length + acceptedApps.length;

    return (
        <div>
            <PageHeader
                title="Researcher Dashboard"
                subtitle="Your programs, reports, and earnings at a glance."
                actions={
                    <Link to="/programs" className="btn-primary">
                        <Search className="h-4 w-4" /> Browse Programs
                    </Link>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
                <StatCard title="Total Applications" value={appsList.length} icon={Send} color="indigo" />
                <StatCard title="Action Required" value={actionRequiredCount} icon={AlertTriangle} color="yellow" />
                <StatCard title="Reports Submitted" value={reportsData?.total ?? 0} icon={ShieldAlert} color="blue" />
                <StatCard title="Wallet Balance" value={`$${Number(walletBalance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} icon={Wallet} color="green" />
                <StatCard title="Reputation Score" value={`${reputationScore}/5`} icon={Star} color="yellow" />
            </div>

            {selectedApps.length > 0 && (
                <div className="card p-5 mb-6 border border-yellow-500/30 bg-yellow-900/10">
                    <h3 className="text-base font-semibold text-yellow-400 mb-3 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4" /> Action Required - Review Selection
                    </h3>
                    <div className="space-y-2">
                        {selectedApps.map((app) => (
                            <div key={app.application_id} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg border border-gray-700/50">
                                <div>
                                    <div className="text-sm font-medium text-white">{app.program_title || `Program ${app.program_id?.substring(0, 8)}`}</div>
                                    <div className="text-xs text-gray-400 mt-0.5">Selected on {new Date(app.reviewed_at || app.created_at).toLocaleDateString()}</div>
                                </div>
                                <Link to="/researcher/applications" className="btn-primary py-1.5 px-3 text-xs flex items-center gap-1">
                                    <FileText className="h-3 w-3" /> Review Selection
                                </Link>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {acceptedApps.length > 0 && (
                <div className="card p-5 mb-6 border border-amber-500/30 bg-amber-900/10">
                    <h3 className="text-base font-semibold text-amber-300 mb-3 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4" /> Action Required - Sign NDA
                    </h3>
                    <div className="space-y-2">
                        {acceptedApps.map((app) => (
                            <div key={app.application_id} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg border border-gray-700/50">
                                <div>
                                    <div className="text-sm font-medium text-white">{app.program_title || `Program ${app.program_id?.substring(0, 8)}`}</div>
                                    <div className="text-xs text-gray-400 mt-0.5">Accepted on {new Date(app.reviewed_at || app.created_at).toLocaleDateString()}</div>
                                </div>
                                <Link to="/researcher/applications" className="btn-primary py-1.5 px-3 text-xs flex items-center gap-1">
                                    <FileText className="h-3 w-3" /> Review and Sign NDA
                                </Link>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-medium text-white">Recent Reports</h3>
                        <Link to="/researcher/reports" className="text-xs text-indigo-400 hover:text-indigo-300">View all</Link>
                    </div>
                    {reportsList.length === 0 ? (
                        <EmptyState
                            icon={ShieldAlert}
                            title="No reports yet"
                            description="Submit your first vulnerability report to an active program."
                            action={<Link to="/researcher/reports/new" className="btn-primary mt-2"><Plus className="h-4 w-4" /> Submit Report</Link>}
                        />
                    ) : (
                        <div className="space-y-3">
                            {reportsList.map((report) => (
                                <Link
                                    key={report.report_id}
                                    to={`/researcher/reports/${report.report_id}`}
                                    className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg border border-gray-700/50 hover:border-gray-600 transition-colors"
                                >
                                    <div>
                                        <div className="text-sm font-medium text-white truncate max-w-[220px]" title={report.title}>{report.title}</div>
                                        <div className="text-xs text-gray-400 mt-0.5">{new Date(report.submitted_at || report.created_at).toLocaleDateString()}</div>
                                    </div>
                                    <StatusBadge status={report.status} />
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                <div className="card p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-medium text-white">My Applications</h3>
                        <Link to="/researcher/applications" className="text-xs text-indigo-400 hover:text-indigo-300">View all</Link>
                    </div>
                    {appsList.length === 0 ? (
                        <EmptyState
                            icon={Send}
                            title="No applications yet"
                            description="Browse and apply to bug bounty programs."
                            action={<Link to="/programs" className="btn-secondary"><Search className="h-4 w-4" /> Browse Programs</Link>}
                        />
                    ) : (
                        <div className="space-y-3">
                            {appsList.slice(0, 5).map((app) => (
                                <div key={app.application_id} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg border border-gray-700/50">
                                    <div>
                                        <div className="text-sm font-medium text-white">{app.program_title || `Program ${app.program_id?.substring(0, 8)}`}</div>
                                        <div className="text-xs text-gray-400 mt-0.5">{new Date(app.created_at).toLocaleDateString()}</div>
                                    </div>
                                    <StatusBadge status={app.status} />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
