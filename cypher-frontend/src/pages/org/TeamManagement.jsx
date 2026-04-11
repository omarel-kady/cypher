import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orgsApi } from '../../api';
import { toast } from 'react-toastify';
import {
    Users, Mail, Copy, RefreshCw, Trash2, X, Plus, Loader2,
    CheckCircle, Clock, UserX, Shield, Crown
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { formatDistanceToNow } from 'date-fns';

function StatusDot({ lastLogin }) {
    const now = Date.now();
    const loginTime = lastLogin ? new Date(lastLogin).getTime() : 0;
    const diffMins = (now - loginTime) / 60000;
    const isOnline = diffMins < 15;
    return (
        <span
            title={isOnline ? 'Active now' : lastLogin ? `Last seen ${formatDistanceToNow(new Date(lastLogin))} ago` : 'Never logged in'}
            className={`inline-block h-2.5 w-2.5 rounded-full ${isOnline ? 'bg-green-400' : 'bg-slate-600'}`}
        />
    );
}

function RoleBadge({ isOwner }) {
    if (isOwner) return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-300 border border-yellow-500/30 text-xs">
            <Crown className="h-3 w-3" /> Owner
        </span>
    );
    return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 text-xs">
            <Users className="h-3 w-3" /> Member
        </span>
    );
}

function InviteStatusBadge({ status }) {
    const map = {
        PENDING: { color: 'text-yellow-300 border-yellow-500/30 bg-yellow-500/10', label: 'Pending' },
        ACCEPTED: { color: 'text-green-300 border-green-500/30 bg-green-500/10', label: 'Accepted' },
        REVOKED: { color: 'text-red-300 border-red-500/30 bg-red-500/10', label: 'Revoked' },
        EXPIRED: { color: 'text-slate-400 border-slate-600 bg-slate-700/30', label: 'Expired' },
    };
    const cfg = map[status] || map.EXPIRED;
    return (
        <span className={`px-2 py-0.5 rounded-full border text-xs ${cfg.color}`}>{cfg.label}</span>
    );
}

export default function TeamManagement() {
    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const [showEmailModal, setShowEmailModal] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState('MEMBER');

    // Fetch org info to get org id
    const { data: org } = useQuery({
        queryKey: ['my-org'],
        queryFn: () => orgsApi.getMy().then(r => r.data),
        staleTime: 30_000,
    });

    const orgId = org?.organization_id;
    const isOwner = org?.is_owner;

    // Fetch members
    const { data: members = [], isLoading: loadingMembers } = useQuery({
        queryKey: ['org-members', orgId],
        queryFn: () => orgsApi.getMembers(orgId).then(r => r.data),
        enabled: !!orgId,
        staleTime: 15_000,
    });

    // Fetch invitations
    const { data: invitations = [], isLoading: loadingInvites } = useQuery({
        queryKey: ['org-invitations', orgId],
        queryFn: () => orgsApi.listInvitations(orgId).then(r => r.data),
        enabled: !!orgId && isOwner,
        staleTime: 15_000,
    });

    // Invite by email
    const emailInviteMutation = useMutation({
        mutationFn: () => orgsApi.inviteByEmail(orgId, { recipient_email: inviteEmail, role: inviteRole }),
        onSuccess: (res) => {
            queryClient.invalidateQueries(['org-invitations', orgId]);
            toast.success(`Invitation sent to ${inviteEmail}`);
            setInviteEmail('');
            setShowEmailModal(false);
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to send invitation'),
    });

    // Generate hex code
    const hexCodeMutation = useMutation({
        mutationFn: () => orgsApi.generateHexCode(orgId, { role: 'MEMBER' }),
        onSuccess: (res) => {
            queryClient.invalidateQueries(['org-invitations', orgId]);
            toast.success(`Invite code generated: ${res.data.hex_code}`);
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to generate code'),
    });

    // Revoke invitation
    const revokeMutation = useMutation({
        mutationFn: (invId) => orgsApi.revokeInvitation(orgId, invId),
        onSuccess: () => {
            queryClient.invalidateQueries(['org-invitations', orgId]);
            toast.success('Invitation revoked');
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to revoke'),
    });

    // Remove member
    const removeMemberMutation = useMutation({
        mutationFn: (userId) => orgsApi.removeMember(orgId, userId),
        onSuccess: () => {
            queryClient.invalidateQueries(['org-members', orgId]);
            toast.success('Member removed');
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to remove member'),
    });

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text).then(() => toast.success('Copied!'));
    };

    const hexCodes = invitations.filter(i => i.hex_code && i.status === 'PENDING');
    const emailInvites = invitations.filter(i => i.recipient_email && !i.hex_code);

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white">Team Management</h1>
                    <p className="text-gray-400 mt-1">Manage your organization members and invitations.</p>
                </div>
                {isOwner && (
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => hexCodeMutation.mutate()}
                            disabled={hexCodeMutation.isPending}
                            className="btn-secondary px-4 py-2 flex items-center gap-2 text-sm"
                        >
                            {hexCodeMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                            Generate Invite Code
                        </button>
                        <button
                            onClick={() => setShowEmailModal(true)}
                            className="btn-primary px-4 py-2 flex items-center gap-2 text-sm"
                        >
                            <Plus className="h-4 w-4" />
                            Invite by Email
                        </button>
                    </div>
                )}
            </div>

            {/* Members Table */}
            <div className="card overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-800 flex items-center gap-2">
                    <Users className="h-5 w-5 text-indigo-400" />
                    <h2 className="font-semibold text-white">Members ({members.length})</h2>
                </div>
                {loadingMembers ? (
                    <div className="p-8 flex justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-800 text-left">
                                    <th className="px-6 py-3 text-gray-400 font-medium">Member</th>
                                    <th className="px-6 py-3 text-gray-400 font-medium">Email</th>
                                    <th className="px-6 py-3 text-gray-400 font-medium">Role</th>
                                    <th className="px-6 py-3 text-gray-400 font-medium">Status</th>
                                    <th className="px-6 py-3 text-gray-400 font-medium">Joined</th>
                                    {isOwner && <th className="px-6 py-3" />}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {members.map(m => (
                                    <tr key={m.user_id} className="hover:bg-white/2 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <StatusDot lastLogin={m.last_login} />
                                                <div>
                                                    <p className="font-medium text-white">{m.full_name || m.username}</p>
                                                    <p className="text-xs text-gray-500">@{m.username}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-gray-400">{m.email}</td>
                                        <td className="px-6 py-4"><RoleBadge isOwner={m.is_owner} /></td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-0.5 rounded-full border text-xs ${m.is_active ? 'text-green-300 border-green-500/30 bg-green-500/10' : 'text-red-300 border-red-500/30 bg-red-500/10'}`}>
                                                {m.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-gray-500 text-xs">
                                            {m.joined_at ? formatDistanceToNow(new Date(m.joined_at), { addSuffix: true }) : '—'}
                                        </td>
                                        {isOwner && (
                                            <td className="px-6 py-4 text-right">
                                                {!m.is_owner && (
                                                    <button
                                                        onClick={() => removeMemberMutation.mutate(m.user_id)}
                                                        disabled={removeMemberMutation.isPending}
                                                        className="text-gray-500 hover:text-red-400 transition-colors p-1"
                                                        title="Remove member"
                                                    >
                                                        <UserX className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Active Shareable Hex Codes */}
            {isOwner && (
                <div className="card overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-800 flex items-center gap-2">
                        <Shield className="h-5 w-5 text-teal-400" />
                        <h2 className="font-semibold text-white">Active Invite Codes</h2>
                        <span className="text-xs text-gray-500">({hexCodes.length} active)</span>
                    </div>
                    {hexCodes.length === 0 ? (
                        <div className="p-8 text-center text-gray-500 text-sm">
                            No active invite codes. Generate one to share via Slack or Teams.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-gray-800 text-left">
                                        <th className="px-6 py-3 text-gray-400 font-medium">Code</th>
                                        <th className="px-6 py-3 text-gray-400 font-medium">Role</th>
                                        <th className="px-6 py-3 text-gray-400 font-medium">Expires</th>
                                        <th className="px-6 py-3 text-gray-400 font-medium">Status</th>
                                        <th className="px-6 py-3" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {hexCodes.map(inv => (
                                        <tr key={inv.invitation_id} className="hover:bg-white/2">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <code className="font-mono text-teal-300 bg-teal-900/20 px-2 py-0.5 rounded">
                                                        {inv.hex_code}
                                                    </code>
                                                    <button
                                                        onClick={() => copyToClipboard(inv.hex_code)}
                                                        className="text-gray-500 hover:text-teal-400"
                                                        title="Copy code"
                                                    >
                                                        <Copy className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-gray-400">{inv.role_assigned}</td>
                                            <td className="px-6 py-4 text-gray-500 text-xs">
                                                {inv.expires_at ? formatDistanceToNow(new Date(inv.expires_at), { addSuffix: true }) : '—'}
                                            </td>
                                            <td className="px-6 py-4"><InviteStatusBadge status={inv.status} /></td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => revokeMutation.mutate(inv.invitation_id)}
                                                    className="text-gray-500 hover:text-red-400 p-1"
                                                    title="Revoke"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Email Invitations */}
            {isOwner && emailInvites.length > 0 && (
                <div className="card overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-800 flex items-center gap-2">
                        <Mail className="h-5 w-5 text-indigo-400" />
                        <h2 className="font-semibold text-white">Email Invitations</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-800 text-left">
                                    <th className="px-6 py-3 text-gray-400 font-medium">Email</th>
                                    <th className="px-6 py-3 text-gray-400 font-medium">Role</th>
                                    <th className="px-6 py-3 text-gray-400 font-medium">Status</th>
                                    <th className="px-6 py-3 text-gray-400 font-medium">Expires</th>
                                    <th className="px-6 py-3" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {emailInvites.map(inv => (
                                    <tr key={inv.invitation_id} className="hover:bg-white/2">
                                        <td className="px-6 py-4 text-gray-300">{inv.recipient_email}</td>
                                        <td className="px-6 py-4 text-gray-400">{inv.role_assigned}</td>
                                        <td className="px-6 py-4"><InviteStatusBadge status={inv.status} /></td>
                                        <td className="px-6 py-4 text-gray-500 text-xs">
                                            {inv.expires_at ? formatDistanceToNow(new Date(inv.expires_at), { addSuffix: true }) : '—'}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {inv.status === 'PENDING' && (
                                                <button
                                                    onClick={() => revokeMutation.mutate(inv.invitation_id)}
                                                    className="text-gray-500 hover:text-red-400 p-1"
                                                    title="Revoke"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Email Invite Modal */}
            {showEmailModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="card w-full max-w-md p-6 space-y-5">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                                <Mail className="h-5 w-5 text-indigo-400" />
                                Invite by Email
                            </h3>
                            <button onClick={() => setShowEmailModal(false)} className="text-gray-500 hover:text-white">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1.5">Email Address</label>
                                <input
                                    type="email"
                                    value={inviteEmail}
                                    onChange={e => setInviteEmail(e.target.value)}
                                    className="input"
                                    placeholder="security@company.com"
                                    autoFocus
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1.5">Role</label>
                                <select
                                    value={inviteRole}
                                    onChange={e => setInviteRole(e.target.value)}
                                    className="input"
                                >
                                    <option value="MEMBER">Member</option>
                                    <option value="ADMIN">Admin</option>
                                    <option value="VIEWER">Viewer</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3">
                            <button onClick={() => setShowEmailModal(false)} className="btn-secondary px-4 py-2">
                                Cancel
                            </button>
                            <button
                                onClick={() => emailInviteMutation.mutate()}
                                disabled={!inviteEmail || emailInviteMutation.isPending}
                                className="btn-primary px-4 py-2 flex items-center gap-2"
                            >
                                {emailInviteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                                Send Invitation
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
