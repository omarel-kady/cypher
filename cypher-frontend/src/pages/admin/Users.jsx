import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import {
    Users, Search, ChevronLeft, ChevronRight,
    ShieldOff, ShieldCheck, Mail, Phone, Lock, AlertTriangle, Clock,
} from 'lucide-react';
import { adminApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common.jsx';

const ROLE_TABS = [
    { label: 'All',          value: undefined      },
    { label: 'Researchers',  value: 'RESEARCHER'   },
    { label: 'Orgs',         value: 'ORG_MEMBER'   },
    { label: 'Staff',        value: 'STAFF'        },
    { label: 'Admins',       value: 'ADMIN'        },
];

const STATUS_OPTIONS = [
    { label: 'All Status', value: undefined  },
    { label: 'Active',     value: 'active'   },
    { label: 'Banned',     value: 'banned'   },
];

function abuseColor(score) {
    if (score > 70) return 'text-red-400';
    if (score > 40) return 'text-amber-400';
    return 'text-gray-500';
}

function roleColor(type) {
    const map = {
        RESEARCHER: 'bg-indigo-900/40 text-indigo-300 border-indigo-500/30',
        ORG_MEMBER: 'bg-sky-900/40 text-sky-300 border-sky-500/30',
        STAFF:      'bg-violet-900/40 text-violet-300 border-violet-500/30',
        ADMIN:      'bg-amber-900/40 text-amber-300 border-amber-500/30',
    };
    return map[type] ?? 'bg-gray-800 text-gray-400 border-gray-700';
}

export default function AdminUsers() {
    const qc = useQueryClient();

    const [page, setPage]       = useState(1);
    const [search, setSearch]   = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [roleFilter, setRoleFilter]   = useState(undefined);
    const [statusFilter, setStatusFilter] = useState(undefined);
    const [confirmBan, setConfirmBan]   = useState(null); // { user, newStatus }

    // Debounce search input
    const handleSearch = useCallback((val) => {
        setSearch(val);
        clearTimeout(window._searchTimer);
        window._searchTimer = setTimeout(() => {
            setDebouncedSearch(val);
            setPage(1);
        }, 350);
    }, []);

    const { data, isLoading } = useQuery({
        queryKey: ['adminUsers', page, debouncedSearch, roleFilter, statusFilter],
        queryFn: () => adminApi.getUsers({
            page,
            page_size: 15,
            ...(debouncedSearch && { search: debouncedSearch }),
            ...(roleFilter      && { user_type: roleFilter }),
            ...(statusFilter    && { status: statusFilter }),
        }).then(r => r.data),
        keepPreviousData: true,
        staleTime: 30_000,
    });

    const banMutation = useMutation({
        mutationFn: ({ userId, isActive, reason }) =>
            adminApi.setUserStatus(userId, { is_active: isActive, reason }),
        onSuccess: (_, vars) => {
            toast.success(vars.isActive ? 'User activated.' : 'User banned.');
            qc.invalidateQueries({ queryKey: ['adminUsers'] });
            qc.invalidateQueries({ queryKey: ['adminStats'] });
            setConfirmBan(null);
        },
        onError: (err) => {
            toast.error(err.userMessage ?? 'Failed to update user status.');
            setConfirmBan(null);
        },
    });

    const users = data?.items ?? [];
    const total = data?.total ?? 0;
    const pages = data?.pages ?? 1;

    return (
        <div className="pb-12 space-y-6 animate-fadeIn">
            <PageHeader
                title="User Management"
                subtitle={`${total} users on the platform`}
            />

            {/* ── Filters bar ─────────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row gap-3">
                {/* Search */}
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                    <input
                        type="text"
                        placeholder="Search name, email or username…"
                        value={search}
                        onChange={e => handleSearch(e.target.value)}
                        className="input pl-9 w-full text-sm"
                    />
                </div>

                {/* Status filter */}
                <select
                    value={statusFilter ?? ''}
                    onChange={e => { setStatusFilter(e.target.value || undefined); setPage(1); }}
                    className="input text-sm w-36"
                >
                    {STATUS_OPTIONS.map(o => (
                        <option key={o.label} value={o.value ?? ''}>{o.label}</option>
                    ))}
                </select>
            </div>

            {/* ── Role tabs ────────────────────────────────────────────── */}
            <div className="flex gap-1 border-b border-gray-800">
                {ROLE_TABS.map(tab => (
                    <button
                        key={tab.label}
                        onClick={() => { setRoleFilter(tab.value); setPage(1); }}
                        className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                            roleFilter === tab.value
                                ? 'border-indigo-500 text-indigo-400'
                                : 'border-transparent text-gray-400 hover:text-gray-300'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* ── Table ───────────────────────────────────────────────── */}
            <div className="card overflow-hidden">
                {isLoading ? (
                    <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
                ) : users.length === 0 ? (
                    <EmptyState icon={Users} title="No users found"
                                description="Try adjusting your search or filters." />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-800/50 border-b border-gray-800 text-gray-400">
                                <tr>
                                    <th className="px-5 py-3 font-medium text-xs uppercase tracking-wider">User</th>
                                    <th className="px-5 py-3 font-medium text-xs uppercase tracking-wider">Role</th>
                                    <th className="px-5 py-3 font-medium text-xs uppercase tracking-wider">Verification</th>
                                    <th className="px-5 py-3 font-medium text-xs uppercase tracking-wider">Abuse</th>
                                    <th className="px-5 py-3 font-medium text-xs uppercase tracking-wider">Last Login</th>
                                    <th className="px-5 py-3 font-medium text-xs uppercase tracking-wider">Joined</th>
                                    <th className="px-5 py-3 font-medium text-xs uppercase tracking-wider text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {users.map(u => (
                                    <tr key={u.user_id} className="hover:bg-gray-800/20 transition-colors">

                                        {/* User */}
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded-full bg-indigo-900/50 flex items-center
                                                                justify-center text-indigo-400 font-bold text-sm
                                                                border border-indigo-500/30 shrink-0">
                                                    {(u.full_name ?? u.username ?? '?').charAt(0).toUpperCase()}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="font-semibold text-white text-sm truncate max-w-[160px]">
                                                        {u.full_name || u.username}
                                                    </div>
                                                    <div className="text-xs text-gray-500 flex items-center gap-1 truncate max-w-[160px]">
                                                        <Mail className="h-3 w-3 shrink-0" />
                                                        {u.email}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Role */}
                                        <td className="px-5 py-3">
                                            <span className={`px-2 py-0.5 rounded text-xs font-bold border ${roleColor(u.user_type)}`}>
                                                {u.user_type}
                                            </span>
                                        </td>

                                        {/* Verification badges */}
                                        <td className="px-5 py-3">
                                            <div className="flex flex-wrap gap-1">
                                                <span className={`px-1.5 py-0.5 rounded text-xs border flex items-center gap-1 ${
                                                    u.is_active
                                                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                                        : 'bg-red-500/10 text-red-400 border-red-500/20'
                                                }`}>
                                                    {u.is_active ? <ShieldCheck className="h-3 w-3" /> : <ShieldOff className="h-3 w-3" />}
                                                    {u.is_active ? 'Active' : 'Banned'}
                                                </span>
                                                {u.is_verified && (
                                                    <span className="px-1.5 py-0.5 rounded text-xs border bg-blue-500/10 text-blue-400 border-blue-500/20 flex items-center gap-1">
                                                        <Mail className="h-3 w-3" /> Email
                                                    </span>
                                                )}
                                                {u.phone_verified && (
                                                    <span className="px-1.5 py-0.5 rounded text-xs border bg-sky-500/10 text-sky-400 border-sky-500/20 flex items-center gap-1">
                                                        <Phone className="h-3 w-3" /> Phone
                                                    </span>
                                                )}
                                                {u.mfa_enabled && (
                                                    <span className="px-1.5 py-0.5 rounded text-xs border bg-violet-500/10 text-violet-400 border-violet-500/20 flex items-center gap-1">
                                                        <Lock className="h-3 w-3" /> 2FA
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        {/* Abuse score */}
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-1">
                                                {u.abuse_score > 40 && (
                                                    <AlertTriangle className={`h-3.5 w-3.5 ${abuseColor(u.abuse_score)}`} />
                                                )}
                                                <span className={`font-bold text-sm ${abuseColor(u.abuse_score)}`}>
                                                    {u.abuse_score}
                                                </span>
                                            </div>
                                        </td>

                                        {/* Last login */}
                                        <td className="px-5 py-3 text-xs text-gray-500 whitespace-nowrap">
                                            <div className="flex items-center gap-1">
                                                <Clock className="h-3 w-3 shrink-0" />
                                                {u.last_login
                                                    ? new Date(u.last_login).toLocaleString()
                                                    : <span className="text-gray-700">Never</span>}
                                            </div>
                                        </td>

                                        {/* Joined */}
                                        <td className="px-5 py-3 text-xs text-gray-500 whitespace-nowrap">
                                            {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                                        </td>

                                        {/* Actions */}
                                        <td className="px-5 py-3 text-right">
                                            <button
                                                onClick={() => setConfirmBan({ user: u, newStatus: !u.is_active })}
                                                disabled={banMutation.isPending}
                                                className={`text-xs font-semibold px-3 py-1.5 rounded border transition-colors ${
                                                    u.is_active
                                                        ? 'border-red-500/30 text-red-400 hover:bg-red-500/10'
                                                        : 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10'
                                                }`}
                                            >
                                                {u.is_active ? 'Ban' : 'Unban'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* ── Pagination ─────────────────────────────────────── */}
                {pages > 1 && (
                    <div className="flex items-center justify-between px-5 py-3 border-t border-gray-800 bg-gray-800/20">
                        <span className="text-xs text-gray-500">
                            Page {page} of {pages} · {total} users
                        </span>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="p-1.5 rounded border border-gray-700 text-gray-400 hover:text-white
                                           hover:border-gray-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>
                            <button
                                onClick={() => setPage(p => Math.min(pages, p + 1))}
                                disabled={page === pages}
                                className="p-1.5 rounded border border-gray-700 text-gray-400 hover:text-white
                                           hover:border-gray-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ── Ban/Unban confirmation modal ─────────────────────────── */}
            {confirmBan && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="card p-6 w-full max-w-sm shadow-xl">
                        <h3 className="text-base font-bold text-white mb-2">
                            {confirmBan.newStatus ? 'Activate User' : 'Ban User'}
                        </h3>
                        <p className="text-sm text-gray-400 mb-5">
                            {confirmBan.newStatus
                                ? <>Restore access for <span className="text-white font-medium">{confirmBan.user.full_name || confirmBan.user.username}</span>?</>
                                : <>Ban <span className="text-white font-medium">{confirmBan.user.full_name || confirmBan.user.username}</span>? They will be locked out immediately.</>
                            }
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setConfirmBan(null)}
                                className="btn btn-ghost text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => banMutation.mutate({
                                    userId: confirmBan.user.user_id,
                                    isActive: confirmBan.newStatus,
                                })}
                                disabled={banMutation.isPending}
                                className={`btn text-sm ${confirmBan.newStatus ? 'btn-primary' : 'btn-danger'}`}
                            >
                                {banMutation.isPending ? 'Saving…' : confirmBan.newStatus ? 'Activate' : 'Ban'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
