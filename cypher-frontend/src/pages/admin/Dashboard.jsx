import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { PageHeader, LoadingSpinner, StatCard, EmptyState } from '../../components/common.jsx';
import { Users, FileText, Activity, ShieldCheck, Mail, ShieldAlert, ArrowRight, Clock } from 'lucide-react';

export default function AdminDashboard() {
    const [activeTab, setActiveTab] = useState('overview'); // overview, users

    const { data: stats, isLoading: isStatsLoading } = useQuery({
        queryKey: ['adminStats'],
        queryFn: async () => {
            const res = await adminApi.getStats();
            return res.data;
        }
    });

    const { data: usersData, isLoading: isUsersLoading } = useQuery({
        queryKey: ['adminUsers'],
        queryFn: async () => {
            const res = await adminApi.getUsers({ page: 1, page_size: 20 });
            return res.data;
        },
        enabled: activeTab === 'users'
    });

    const { data: auditData } = useQuery({
        queryKey: ['auditLogs'],
        queryFn: async () => {
            const res = await adminApi.getAuditLogs({ page: 1, page_size: 5 });
            return res.data;
        },
        enabled: activeTab === 'overview'
    });

    if (isStatsLoading && activeTab === 'overview') {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const usersList = usersData?.items || [];
    const auditLogs = auditData?.items || [];

    return (
        <div className="pb-12">
            <PageHeader
                title="Admin Control Center"
                subtitle="System-wide metrics, user management, and platform health."
            />

            <div className="flex gap-4 mb-6 border-b border-gray-800">
                <button
                    className={`pb-3 px-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'overview' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-gray-300'}`}
                    onClick={() => setActiveTab('overview')}
                >
                    System Overview
                </button>
                <button
                    className={`pb-3 px-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'users' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-gray-300'}`}
                    onClick={() => setActiveTab('users')}
                >
                    User Management
                </button>
            </div>

            {activeTab === 'overview' && stats && (
                <div className="space-y-6 animate-fadeIn">
                    {/* Top level KPIs */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <StatCard title="Total Platform Users" value={stats.total_users || 0} icon={Users} color="indigo" />
                        <StatCard title="Active Bug Programs" value={stats.active_programs || 0} icon={Activity} color="emerald" />
                        <StatCard title="Reports Submitted" value={stats.total_reports || 0} icon={FileText} color="blue" />
                        <StatCard title="Total Bounties Paid" value={`$${(stats.total_bounties_paid || 0).toLocaleString()}`} icon={ShieldCheck} color="green" />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Quick Actions / System Health */}
                        <div className="card p-6">
                            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                <Activity className="h-5 w-5 text-indigo-400" /> Platform Health
                            </h3>

                            <div className="space-y-4">
                                <div className="p-4 bg-gray-800/30 border border-gray-700/50 rounded-lg flex items-center justify-between">
                                    <div>
                                        <div className="text-sm font-bold text-white mb-1">Queue Status</div>
                                        <div className="text-xs text-gray-400">Triage: {stats.reports_in_triage || 0} pending • Disputes: {stats.open_disputes || 0} pending</div>
                                    </div>
                                    <div className="flex gap-2">
                                        <span className="flex h-2 w-2 relative">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-blue-900/20 border border-blue-500/20 p-4 rounded-lg">
                                        <div className="text-2xl font-black text-blue-400 mb-1">{stats.pending_verifications || 0}</div>
                                        <div className="text-xs text-gray-400 font-medium uppercase tracking-wider">KYC Documents Pending</div>
                                    </div>
                                    <div className="bg-red-900/20 border border-red-500/20 p-4 rounded-lg">
                                        <div className="text-2xl font-black text-red-400 mb-1">{stats.open_disputes || 0}</div>
                                        <div className="text-xs text-gray-400 font-medium uppercase tracking-wider">Open Disputes</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="card p-6">
                            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                <ShieldAlert className="h-5 w-5 text-gray-400" /> System Audit Stream
                            </h3>
                            {auditLogs.length === 0 ? (
                                <div className="text-sm text-gray-500 text-center py-4">No audit entries yet.</div>
                            ) : (
                                <div className="space-y-3">
                                    {auditLogs.map((log) => (
                                        <div key={log.log_id} className="flex items-start gap-3 p-3 bg-gray-800/20 rounded border border-gray-800">
                                            <div className="mt-0.5"><Activity className="h-4 w-4 text-gray-500" /></div>
                                            <div>
                                                <div className="text-xs font-mono text-gray-400 mb-0.5 flex items-center gap-1">
                                                    <Clock className="h-3 w-3" />
                                                    {new Date(log.timestamp).toLocaleString()} • {log.target_entity || 'SYSTEM'}
                                                </div>
                                                <div className="text-sm text-gray-300">{log.action}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'users' && (
                <div className="card overflow-hidden animate-fadeIn">
                    {isUsersLoading ? (
                        <div className="flex justify-center py-12"><LoadingSpinner /></div>
                    ) : usersList.length === 0 ? (
                        <EmptyState icon={Users} title="No Users Found" />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="bg-gray-800/50 text-gray-400 border-b border-gray-800">
                                    <tr>
                                        <th className="px-6 py-4 font-medium">User</th>
                                        <th className="px-6 py-4 font-medium">Role</th>
                                        <th className="px-6 py-4 font-medium">Status & Auth</th>
                                        <th className="px-6 py-4 font-medium">Joined</th>
                                        <th className="px-6 py-4 font-medium text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {usersList.map((u) => (
                                        <tr key={u.user_id} className="hover:bg-gray-800/20 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-8 w-8 rounded-full bg-indigo-900/50 flex items-center justify-center text-indigo-400 font-bold border border-indigo-500/30">
                                                        {u.username.substring(0, 1).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-white">{u.username}</div>
                                                        <div className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                                                            <Mail className="h-3 w-3" /> {u.email}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="px-2 py-0.5 rounded text-xs font-bold bg-gray-800 text-gray-300 border border-gray-700">
                                                    {u.user_type}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex gap-2">
                                                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${u.is_active ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                                                        {u.is_active ? 'Active' : 'Banned'}
                                                    </span>
                                                    {u.is_verified && (
                                                        <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                                            Verified
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-gray-400">{new Date(u.created_at).toLocaleDateString()}</td>
                                            <td className="px-6 py-4 text-right">
                                                <button className="text-indigo-400 hover:text-indigo-300 text-sm font-medium">Manage <ArrowRight className="h-3 w-3 inline" /></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
