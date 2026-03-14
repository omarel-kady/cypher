import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { usersApi } from '../../api';
import { PageHeader, StatCard, EmptyState, LoadingSpinner } from '../../components/common.jsx';
import { LayoutDashboard, Users, ShieldAlert, FileText, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function OrgDashboard() {
    const { user } = useAuthStore();

    // Note: For a real dashboard, we'd have a specific /org/stats endpoint.
    // We'll mock some data for now since we haven't built a specific aggregated stats endpoint, 
    // but we can fetch user profile to ensure it loads.
    const { data: profile, isLoading } = useQuery({
        queryKey: ['myProfile'],
        queryFn: async () => {
            const res = await usersApi.getMe();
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

    return (
        <div>
            <PageHeader
                title="Organization Dashboard"
                subtitle={`Welcome back, ${profile?.full_name || 'Admin'}`}
                actions={
                    <Link to="/org/programs/create" className="btn-primary">
                        <Plus className="h-4 w-4" /> New Program
                    </Link>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard title="Active Programs" value="3" icon={LayoutDashboard} color="indigo" trend={12} />
                <StatCard title="Open Reports" value="14" icon={ShieldAlert} color="red" trend={-5} />
                <StatCard title="Total Payouts" value="$24,500" icon={FileText} color="green" />
                <StatCard title="Active Researchers" value="8" icon={Users} color="blue" trend={2} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card p-6">
                    <h3 className="text-lg font-medium text-white mb-4">Recent Applications</h3>
                    <EmptyState
                        icon={Users}
                        title="No new applications"
                        description="You don't have any pending researcher applications at the moment."
                        action={<Link to="/org/programs" className="btn-secondary">Manage Programs</Link>}
                    />
                </div>

                <div className="card p-6">
                    <h3 className="text-lg font-medium text-white mb-4">Recent Reports</h3>
                    <EmptyState
                        icon={ShieldAlert}
                        title="No recent reports"
                        description="No vulnerability reports have been submitted recently."
                        action={<Link to="/org/programs" className="btn-secondary">View Programs</Link>}
                    />
                </div>
            </div>
        </div>
    );
}
