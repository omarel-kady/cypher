import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import {
    Users, Search, ChevronLeft, ChevronRight,
    ShieldOff, ShieldCheck, Mail, Phone, Lock, AlertTriangle, Clock, ExternalLink,
} from 'lucide-react';
import { adminApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common.jsx';

const ROLE_TABS = [
    { label: 'All',         value: undefined       },
    { label: 'Researchers', value: 'RESEARCHER'    },
    { label: 'Orgs',        value: 'ORG_MEMBER'    },
    { label: 'Staff',       value: 'STAFF'         },
    { label: 'Admins',      value: 'ADMIN'         },
    { label: 'High Risk',   value: '__HIGH_RISK__'  },
];

const STATUS_OPTIONS = [
    { label: 'All Status', value: undefined },
    { label: 'Active',     value: 'active'  },
    { label: 'Banned',     value: 'banned'  },
];

function abuseColor(score) {
    if (score > 70) return '#f87171';
    if (score > 40) return '#fbbf24';
    return 'var(--text-4)';
}

function roleColor(type) {
    const map = {
        RESEARCHER: { bg: 'rgba(94,106,210,0.15)',  border: 'rgba(94,106,210,0.3)',  color: '#828fff' },
        ORG_MEMBER: { bg: 'rgba(14,165,233,0.15)',  border: 'rgba(14,165,233,0.3)',  color: '#38bdf8' },
        STAFF:      { bg: 'rgba(167,139,250,0.15)', border: 'rgba(167,139,250,0.3)', color: '#c4b5fd' },
        ADMIN:      { bg: 'rgba(251,191,36,0.15)',  border: 'rgba(251,191,36,0.3)',  color: '#fbbf24' },
    };
    return map[type] ?? { bg: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.1)', color: 'var(--text-3)' };
}

function UserCard({ u, onBan, onAbuse, isPending, onViewSupport }) {
    const role = roleColor(u.user_type);
    const initial = (u.full_name ?? u.username ?? '?').charAt(0).toUpperCase();

    return (
        <div
            className="user-card group"
            onClick={() => onViewSupport(u.email)}
            style={{ cursor: 'pointer' }}
        >
            {/* User Info */}
            <div className="user-card-top">
                <div className="user-card-info">
                    <div className="user-card-name">{u.full_name || u.username}</div>
                    <div className="user-card-email">
                        <Mail size={11} />
                        <span>{u.email}</span>
                    </div>
                </div>
            </div>

            {/* Role badge + status badges */}
            <div className="user-card-badges">
                <span
                    className="user-card-role"
                    style={{ background: role.bg, border: `1px solid ${role.border}`, color: role.color }}
                >
                    {u.user_type}
                </span>

                <span className={`user-card-status-badge ${u.is_active ? 'active' : 'banned'}`}>
                    {u.is_active ? <ShieldCheck size={10} /> : <ShieldOff size={10} />}
                    {u.is_active ? 'Active' : 'Banned'}
                </span>

                {u.is_verified && (
                    <span className="user-card-status-badge verified">
                        <Mail size={10} /> Email
                    </span>
                )}
                {u.phone_verified && (
                    <span className="user-card-status-badge phone">
                        <Phone size={10} /> Phone
                    </span>
                )}
                {u.mfa_enabled && (
                    <span className="user-card-status-badge mfa">
                        <Lock size={10} /> 2FA
                    </span>
                )}
            </div>

            {/* Abuse Score */}
            <div className="user-card-row">
                <div className="user-card-meta-label">
                    <AlertTriangle size={13} style={{ color: abuseColor(u.abuse_score) }} />
                    <span>Abuse Score</span>
                </div>
                <div className="user-card-meta-value font-bold" style={{ color: abuseColor(u.abuse_score) }}>
                    {u.abuse_score ?? 0}
                </div>
            </div>

            {/* Dates */}
            <div className="user-card-row">
                <span className="user-card-meta-label">
                    <Clock size={11} /> Last Login
                </span>
                <span className="user-card-meta-value">
                    {u.last_login ? new Date(u.last_login).toLocaleDateString() : 'Never'}
                </span>
            </div>
            <div className="user-card-row">
                <span className="user-card-meta-label">Joined</span>
                <span className="user-card-meta-value">
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                </span>
            </div>

            {/* View in Support link */}
            <div
                className="user-card-support-hint"
                onClick={e => { e.stopPropagation(); onViewSupport(u.email); }}
            >
                <ExternalLink size={11} /> Open in Support
            </div>

            {/* Action */}
            <button
                onClick={(e) => { e.stopPropagation(); onBan(u, !u.is_active); }}
                disabled={isPending}
                className={`user-card-action-btn ${u.is_active ? 'ban' : 'unban'}`}
            >
                {u.is_active ? 'Ban User' : 'Restore Access'}
            </button>
        </div>
    );
}

export default function AdminUsers() {
    const qc          = useQueryClient();
    const navigate     = useNavigate();

    const [page, setPage]         = useState(1);
    const [search, setSearch]     = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [roleFilter, setRoleFilter]   = useState(undefined);
    const [statusFilter, setStatusFilter] = useState(undefined);
    const [confirmBan, setConfirmBan]   = useState(null);

    const handleSearch = useCallback((val) => {
        setSearch(val);
        clearTimeout(window._searchTimer);
        window._searchTimer = setTimeout(() => {
            setDebouncedSearch(val);
            setPage(1);
        }, 350);
    }, []);

    const isHighRiskTab = roleFilter === '__HIGH_RISK__';

    const { data, isLoading } = useQuery({
        queryKey: ['adminUsers', page, debouncedSearch, roleFilter, statusFilter],
        queryFn: () => {
            if (isHighRiskTab) {
                return adminApi.getHighRiskUsers({ page, page_size: 15 }).then(r => r.data);
            }
            return adminApi.getUsers({
                page,
                page_size: 15,
                ...(debouncedSearch && { search: debouncedSearch }),
                ...(roleFilter      && { user_type: roleFilter }),
                ...(statusFilter    && { status: statusFilter }),
            }).then(r => r.data);
        },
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

            {/* ── Filters ─────────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row gap-3">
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

            {/* ── Role Tabs ─────────────────────────────────────────── */}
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

            {/* ── Cards Grid ───────────────────────────────────────── */}
            {isLoading ? (
                <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
            ) : users.length === 0 ? (
                <EmptyState icon={Users} title="No users found" description="Try adjusting your search or filters." />
            ) : (
                <div className="users-card-grid">
                    {users.map(u => (
                        <UserCard
                            key={u.user_id}
                            u={u}
                            isPending={banMutation.isPending}
                            onBan={(user, newStatus) => setConfirmBan({ user, newStatus })}
                            onViewSupport={(email) => navigate(`/admin/support?search=${encodeURIComponent(email)}`)}
                        />
                    ))}
                </div>
            )}

            {/* ── Pagination ─────────────────────────────────────── */}
            {pages > 1 && (
                <div className="flex items-center justify-between px-1">
                    <span className="text-xs text-gray-500">Page {page} of {pages} · {total} users</span>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page === 1}
                            className="p-1.5 rounded border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                            onClick={() => setPage(p => Math.min(pages, p + 1))}
                            disabled={page === pages}
                            className="p-1.5 rounded border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* ── Ban/Unban modal ─────────────────────────────────── */}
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
                            <button onClick={() => setConfirmBan(null)} className="btn btn-ghost text-sm">Cancel</button>
                            <button
                                onClick={() => banMutation.mutate({ userId: confirmBan.user.user_id, isActive: confirmBan.newStatus })}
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
