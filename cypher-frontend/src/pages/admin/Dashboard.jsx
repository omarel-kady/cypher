import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { PageHeader, LoadingSpinner, StatCard, EmptyState, StatusBadge } from '../../components/common.jsx';
import { Users, FileText, Activity, ShieldCheck, Mail, ShieldAlert, ArrowRight, Clock, CheckCircle, XCircle, Bot } from 'lucide-react';
import MagicBento from '../../components/MagicBento';
import { toast } from 'react-toastify';

export default function AdminDashboard() {
    const [activeTab, setActiveTab] = useState('overview'); // overview, users, edit-requests, ai-verifications

    const { data: stats, isLoading: isStatsLoading } = useQuery({
        queryKey: ['adminStats'],
        queryFn: async () => {
            const res = await adminApi.getStats();
            return res.data;
        }
    });

    const qc = useQueryClient();

    const { data: usersData, isLoading: isUsersLoading } = useQuery({
        queryKey: ['adminUsers'],
        queryFn: async () => {
            const res = await adminApi.getUsers({ page: 1, page_size: 20 });
            return res.data;
        },
        enabled: activeTab === 'users'
    });

    const { data: editReqData, isLoading: isEditReqLoading } = useQuery({
        queryKey: ['adminEditRequests'],
        queryFn: async () => {
            const res = await adminApi.getEditRequests({ status: 'PENDING', page_size: 50 });
            return res.data;
        },
        enabled: activeTab === 'edit-requests'
    });

    const { data: aiVerifData, isLoading: isAiVerifLoading } = useQuery({
        queryKey: ['adminAiVerifications'],
        queryFn: async () => {
            const res = await adminApi.getAiVerifications({ page_size: 50 });
            return res.data;
        },
        enabled: activeTab === 'ai-verifications'
    });

    const editReqMutation = useMutation({
        mutationFn: ({ id, approved, admin_note }) => adminApi.reviewEditRequest(id, { approved, admin_note }),
        onSuccess: (_, { approved }) => {
            toast.success(approved ? 'Edit request approved — report unlocked' : 'Edit request rejected');
            qc.invalidateQueries(['adminEditRequests']);
        },
        onError: err => toast.error(err.response?.data?.detail || 'Action failed'),
    });

    const aiVerifMutation = useMutation({
        mutationFn: ({ id, approved }) => adminApi.reviewAiVerification(id, { approved }),
        onSuccess: (_, { approved }) => {
            toast.success(approved ? 'AI verification authorized' : 'AI verification rejected');
            qc.invalidateQueries(['adminAiVerifications']);
        },
        onError: err => toast.error(err.response?.data?.detail || 'Action failed'),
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

            <div className="flex gap-4 mb-6 border-b border-gray-800 flex-wrap">
                {[
                    { key: 'overview', label: 'System Overview' },
                    { key: 'users', label: 'User Management' },
                    { key: 'edit-requests', label: 'Edit Requests' },
                    { key: 'ai-verifications', label: 'AI Verifications' },
                ].map(({ key, label }) => (
                    <button
                        key={key}
                        className={`pb-3 px-2 text-sm font-medium border-b-2 transition-colors ${activeTab === key ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-gray-300'}`}
                        onClick={() => setActiveTab(key)}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {activeTab === 'overview' && stats && (
                <div className="space-y-6 animate-fadeIn">
                    {/* Top level KPIs */}
                    <MagicBento className="grid grid-cols-1 md:grid-cols-4 gap-4" enableTilt={true} enableMagnetism={true} enableBorderGlow={true}>
                        <StatCard title="Total Platform Users" value={stats.total_users || 0} icon={Users} color="indigo" />
                        <StatCard title="Active Bug Programs" value={stats.active_programs || 0} icon={Activity} color="emerald" />
                        <StatCard title="Reports Submitted" value={stats.total_reports || 0} icon={FileText} color="blue" />
                        <StatCard title="Total Bounties Paid" value={`$${(stats.total_bounties_paid || 0).toLocaleString()}`} icon={ShieldCheck} color="green" />
                    </MagicBento>

                    <MagicBento className="grid grid-cols-1 lg:grid-cols-2 gap-6" enableStars={true} particleCount={4}>
                        {/* Quick Actions / System Health */}
                        <div className="card p-6 h-full border-0 rounded-none bg-transparent shadow-none">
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

                        <div className="card p-6 h-full border-0 rounded-none bg-transparent shadow-none">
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
                    </MagicBento>
                </div>
            )}

            {activeTab === 'edit-requests' && (
                <div className="card overflow-hidden animate-fadeIn">
                    {isEditReqLoading ? (
                        <div className="flex justify-center py-12"><LoadingSpinner /></div>
                    ) : (editReqData?.items ?? []).length === 0 ? (
                        <EmptyState icon={CheckCircle} title="No Pending Edit Requests" description="All edit permission requests have been reviewed." />
                    ) : (
                        <table className="w-full text-sm">
                            <thead className="bg-gray-800/50 text-gray-400 border-b border-gray-800">
                                <tr>
                                    <th className="px-6 py-4 font-medium text-left">Researcher</th>
                                    <th className="px-6 py-4 font-medium text-left">Report</th>
                                    <th className="px-6 py-4 font-medium text-left">Reason</th>
                                    <th className="px-6 py-4 font-medium text-left">Date</th>
                                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {(editReqData?.items ?? []).map(req => (
                                    <tr key={req.request_id} className="hover:bg-gray-800/20">
                                        <td className="px-6 py-4">
                                            <div className="text-white font-medium">{req.researcher_name}</div>
                                            <div className="text-gray-500 text-xs">{req.researcher_alias}</div>
                                        </td>
                                        <td className="px-6 py-4 text-gray-300 max-w-[180px] truncate">{req.report_title}</td>
                                        <td className="px-6 py-4 text-gray-400 text-xs max-w-[200px]">{req.reason}</td>
                                        <td className="px-6 py-4 text-gray-500 text-xs">{new Date(req.created_at).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex gap-2 justify-end">
                                                <button
                                                    className="btn-primary text-xs flex items-center gap-1"
                                                    disabled={editReqMutation.isPending}
                                                    onClick={() => editReqMutation.mutate({ id: req.request_id, approved: true })}
                                                >
                                                    <CheckCircle className="h-3 w-3" /> Approve
                                                </button>
                                                <button
                                                    className="btn-danger text-xs flex items-center gap-1"
                                                    disabled={editReqMutation.isPending}
                                                    onClick={() => editReqMutation.mutate({ id: req.request_id, approved: false })}
                                                >
                                                    <XCircle className="h-3 w-3" /> Reject
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}

            {activeTab === 'ai-verifications' && (
                <div className="card overflow-hidden animate-fadeIn">
                    {isAiVerifLoading ? (
                        <div className="flex justify-center py-12"><LoadingSpinner /></div>
                    ) : (aiVerifData?.items ?? []).length === 0 ? (
                        <EmptyState icon={Bot} title="No AI Verification Requests" description="Staff can deploy AI verifiers from the Triage Report Detail page." />
                    ) : (
                        <table className="w-full text-sm">
                            <thead className="bg-gray-800/50 text-gray-400 border-b border-gray-800">
                                <tr>
                                    <th className="px-6 py-4 font-medium text-left">Bug</th>
                                    <th className="px-6 py-4 font-medium text-left">Program</th>
                                    <th className="px-6 py-4 font-medium text-left">Staff</th>
                                    <th className="px-6 py-4 font-medium text-left">Status</th>
                                    <th className="px-6 py-4 font-medium text-left">Result</th>
                                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {(aiVerifData?.items ?? []).map(v => (
                                    <tr key={v.verification_id} className="hover:bg-gray-800/20">
                                        <td className="px-6 py-4 text-white font-medium max-w-[160px] truncate">{v.bug_title}</td>
                                        <td className="px-6 py-4 text-gray-400 text-xs">{v.program_title}</td>
                                        <td className="px-6 py-4 text-gray-400 text-xs">{v.staff_name}</td>
                                        <td className="px-6 py-4"><StatusBadge status={v.status} /></td>
                                        <td className="px-6 py-4">
                                            {v.result ? <StatusBadge status={v.result} /> : <span className="text-gray-600">—</span>}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {v.status === 'PENDING_ADMIN_APPROVAL' && (
                                                <div className="flex gap-2 justify-end">
                                                    <button
                                                        className="btn-primary text-xs flex items-center gap-1"
                                                        disabled={aiVerifMutation.isPending}
                                                        onClick={() => aiVerifMutation.mutate({ id: v.verification_id, approved: true })}
                                                    >
                                                        <CheckCircle className="h-3 w-3" /> Authorize
                                                    </button>
                                                    <button
                                                        className="btn-danger text-xs flex items-center gap-1"
                                                        disabled={aiVerifMutation.isPending}
                                                        onClick={() => aiVerifMutation.mutate({ id: v.verification_id, approved: false })}
                                                    >
                                                        <XCircle className="h-3 w-3" /> Reject
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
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
