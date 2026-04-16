import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
    AreaChart, Area, BarChart, Bar,
    PieChart, Pie, Cell, ResponsiveContainer,
    Tooltip, Legend, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import {
    Users, Activity, FileText, ShieldCheck, AlertTriangle,
    Flag, Clock, ArrowRight, CheckCircle, DollarSign, TrendingUp,
    ChevronDown, ChevronUp, ExternalLink,
} from 'lucide-react';
import { adminApi, reportsApi, programsApi } from '../../api';
import { PageHeader, LoadingSpinner, StatCard, StatusBadge, SeverityBadge } from '../../components/common.jsx';
import MagicBento from '../../components/MagicBento';

// ── Color palettes ──────────────────────────────────────────────────────────
const SEVERITY_COLORS = {
    CRITICAL: '#ef4444',
    HIGH: '#f97316',
    MEDIUM: '#eab308',
    LOW: '#3b82f6',
    NONE: '#6b7280',
};
const USERTYPE_COLORS = {
    RESEARCHER: '#5e6ad2',
    ORG_MEMBER: '#0ea5e9',
    STAFF: '#8b5cf6',
    ADMIN: '#f59e0b',
};
const PROGRAM_STATUS_COLORS = {
    PUBLISHED: '#10b981',
    DRAFT: '#6b7280',
    CLOSED: '#ef4444',
    ARCHIVED: '#374151',
};

const HEALTH_STYLES = {
    amber:  'bg-amber-900/10 border-amber-500/20 hover:bg-amber-900/20 hover:border-amber-500/40',
    blue:   'bg-blue-900/10 border-blue-500/20 hover:bg-blue-900/20 hover:border-blue-500/40',
    red:    'bg-red-900/10 border-red-500/20 hover:bg-red-900/20 hover:border-red-500/40',
    violet: 'bg-violet-900/10 border-violet-500/20 hover:bg-violet-900/20 hover:border-violet-500/40',
};
const HEALTH_TEXT = {
    amber: 'text-amber-400',
    blue:  'text-blue-400',
    red:   'text-red-400',
    violet:'text-violet-400',
};

const TOOLTIP_STYLE = {
    background: '#191a1b',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 8,
    color: '#d0d6e0',
    fontSize: 12,
};

const PERIOD_OPTIONS = [
    { label: 'Last 7 days',  value: 7   },
    { label: 'Last 30 days', value: 30  },
    { label: 'Last 90 days', value: 90  },
    { label: 'Last year',    value: 365 },
];

// ── Helpers ─────────────────────────────────────────────────────────────────
function SkeletonCard({ h = 'h-64' }) {
    return <div className={`card ${h} animate-pulse bg-gray-800/40`} />;
}

function formatDate(d) {
    return d ? d.slice(5) : '';
}

function abuseColor(score) {
    if (score > 70) return 'text-red-400';
    if (score > 40) return 'text-amber-400';
    return 'text-emerald-400';
}

function DetailTableShell({ headers, children, emptyMsg = 'No data.' }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-800">
                    <tr>
                        {headers.map(h => (
                            <th key={h} className="pb-2 pr-4 font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60">
                    {children}
                </tbody>
            </table>
            {!children || (Array.isArray(children) && children.length === 0) ? (
                <p className="text-xs text-gray-600 text-center py-4">{emptyMsg}</p>
            ) : null}
        </div>
    );
}

// ── Per-chart detail panels ──────────────────────────────────────────────────

function ReportsDetail({ period }) {
    const { data, isLoading } = useQuery({
        queryKey: ['adminReportsDetail', period],
        queryFn: () => reportsApi.list({ page: 1, page_size: 8 }).then(r => r.data),
        staleTime: 60_000,
    });
    if (isLoading) return <div className="flex justify-center py-4"><LoadingSpinner /></div>;
    const items = data?.items ?? [];
    return (
        <DetailTableShell headers={['Title', 'Status', 'Submitted', 'Bugs']}>
            {items.map(r => (
                <tr key={r.report_id} className="hover:bg-gray-800/20">
                    <td className="py-2 pr-4 text-gray-200 max-w-xs truncate font-medium">{r.title}</td>
                    <td className="py-2 pr-4"><StatusBadge status={r.status} /></td>
                    <td className="py-2 pr-4 text-gray-500 whitespace-nowrap">
                        {r.submitted_at ? new Date(r.submitted_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-2 text-gray-400">{r.total_bugs_submitted ?? 0}</td>
                </tr>
            ))}
        </DetailTableShell>
    );
}

function SeverityDetail({ distribution }) {
    const total = (distribution ?? []).reduce((s, r) => s + r.count, 0);
    return (
        <DetailTableShell headers={['Severity', 'Count', 'Share']}>
            {(distribution ?? []).map(r => (
                <tr key={r.severity} className="hover:bg-gray-800/20">
                    <td className="py-2 pr-4">
                        <SeverityBadge severity={r.severity} />
                    </td>
                    <td className="py-2 pr-4 text-gray-200 font-bold">{r.count}</td>
                    <td className="py-2 pr-4 min-w-[120px]">
                        <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                                <div
                                    className="h-full rounded-full"
                                    style={{
                                        width: `${total ? Math.round((r.count / total) * 100) : 0}%`,
                                        background: SEVERITY_COLORS[r.severity] ?? '#6b7280',
                                    }}
                                />
                            </div>
                            <span className="text-gray-500 w-8 text-right">
                                {total ? Math.round((r.count / total) * 100) : 0}%
                            </span>
                        </div>
                    </td>
                </tr>
            ))}
        </DetailTableShell>
    );
}

function UsersDetail() {
    const { data, isLoading } = useQuery({
        queryKey: ['adminUsersDetail'],
        queryFn: () => adminApi.getUsers({ page: 1, page_size: 8 }).then(r => r.data),
        staleTime: 60_000,
    });
    if (isLoading) return <div className="flex justify-center py-4"><LoadingSpinner /></div>;
    const items = data?.items ?? [];
    return (
        <DetailTableShell headers={['Name', 'Role', 'Joined', 'Status']}>
            {items.map(u => (
                <tr key={u.user_id} className="hover:bg-gray-800/20">
                    <td className="py-2 pr-4">
                        <div className="text-gray-200 font-medium truncate max-w-[140px]">{u.full_name}</div>
                        <div className="text-gray-600 truncate max-w-[140px]">{u.email}</div>
                    </td>
                    <td className="py-2 pr-4">
                        <span className="px-1.5 py-0.5 rounded text-xs bg-gray-800 text-gray-400 border border-gray-700">
                            {u.user_type}
                        </span>
                    </td>
                    <td className="py-2 pr-4 text-gray-500 whitespace-nowrap">
                        {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-2">
                        <span className={`px-1.5 py-0.5 rounded text-xs border ${
                            u.is_active
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : 'bg-red-500/10 text-red-400 border-red-500/20'
                        }`}>
                            {u.is_active ? 'Active' : 'Banned'}
                        </span>
                    </td>
                </tr>
            ))}
        </DetailTableShell>
    );
}

function BountyDetail({ trend }) {
    const total = (trend ?? []).reduce((s, r) => s + r.amount, 0);
    return (
        <DetailTableShell headers={['Date', 'Paid Out', 'Running Total']}>
            {[...(trend ?? [])].reverse().map((r, i, arr) => {
                const running = arr.slice(i).reduce((s, x) => s + x.amount, 0);
                return (
                    <tr key={r.date} className="hover:bg-gray-800/20">
                        <td className="py-2 pr-4 text-gray-400 whitespace-nowrap">{r.date}</td>
                        <td className="py-2 pr-4 text-emerald-400 font-bold">
                            ${Number(r.amount).toLocaleString()}
                        </td>
                        <td className="py-2 text-gray-500">
                            ${Number(total - running + r.amount).toLocaleString()}
                        </td>
                    </tr>
                );
            })}
        </DetailTableShell>
    );
}

function UserTypeDetail({ distribution }) {
    const total = (distribution ?? []).reduce((s, r) => s + r.count, 0);
    const COLOR = { RESEARCHER: '#6366f1', ORG_MEMBER: '#0ea5e9', STAFF: '#8b5cf6', ADMIN: '#f59e0b' };
    return (
        <DetailTableShell headers={['Role', 'Count', 'Share']}>
            {(distribution ?? []).map(r => (
                <tr key={r.user_type} className="hover:bg-gray-800/20">
                    <td className="py-2 pr-4">
                        <span className="font-medium" style={{ color: COLOR[r.user_type] ?? '#6b7280' }}>
                            {r.user_type}
                        </span>
                    </td>
                    <td className="py-2 pr-4 text-gray-200 font-bold">{r.count}</td>
                    <td className="py-2 pr-4 min-w-[120px]">
                        <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                                <div
                                    className="h-full rounded-full"
                                    style={{
                                        width: `${total ? Math.round((r.count / total) * 100) : 0}%`,
                                        background: COLOR[r.user_type] ?? '#6b7280',
                                    }}
                                />
                            </div>
                            <span className="text-gray-500 w-8 text-right">
                                {total ? Math.round((r.count / total) * 100) : 0}%
                            </span>
                        </div>
                    </td>
                </tr>
            ))}
        </DetailTableShell>
    );
}

function ProgramsDetail() {
    const { data, isLoading } = useQuery({
        queryKey: ['adminProgramsDetail'],
        queryFn: () => programsApi.list({ page: 1, page_size: 8 }).then(r => r.data),
        staleTime: 60_000,
    });
    if (isLoading) return <div className="flex justify-center py-4"><LoadingSpinner /></div>;
    const items = data?.items ?? [];
    return (
        <DetailTableShell headers={['Program', 'Status', 'Visibility', 'Created']}>
            {items.map(p => (
                <tr key={p.program_id} className="hover:bg-gray-800/20">
                    <td className="py-2 pr-4 text-gray-200 font-medium max-w-[160px] truncate">{p.title}</td>
                    <td className="py-2 pr-4"><StatusBadge status={p.status} /></td>
                    <td className="py-2 pr-4 text-gray-500">{p.visibility}</td>
                    <td className="py-2 text-gray-500 whitespace-nowrap">
                        {p.created_at ? new Date(p.created_at).toLocaleDateString() : '—'}
                    </td>
                </tr>
            ))}
        </DetailTableShell>
    );
}

// ── Expandable ChartCard ─────────────────────────────────────────────────────
function ChartCard({ title, subtitle, detailTitle, detailContent, children }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="card overflow-hidden">
            <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                    <div>
                        <h3 className="text-sm font-bold text-white">{title}</h3>
                        {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
                    </div>
                    {detailContent && (
                        <button
                            onClick={() => setOpen(o => !o)}
                            className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 shrink-0 transition-colors"
                        >
                            {open ? 'Hide' : 'View Details'}
                            {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                        </button>
                    )}
                </div>
                {children}
            </div>

            {open && detailContent && (
                <div className="border-t border-gray-800 px-5 pt-4 pb-5">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                            {detailTitle ?? 'Breakdown'}
                        </span>
                    </div>
                    {detailContent}
                </div>
            )}
        </div>
    );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function CommandCenter() {
    const navigate = useNavigate();
    const [period, setPeriod] = useState(30);

    const { data: stats, isLoading: statsLoading } = useQuery({
        queryKey: ['adminStats'],
        queryFn: () => adminApi.getStats().then(r => r.data),
        staleTime: 60_000,
    });

    const { data: analytics, isLoading: analyticsLoading } = useQuery({
        queryKey: ['adminAnalytics', period],
        queryFn: () => adminApi.getAnalytics(period).then(r => r.data),
        staleTime: 60_000,
    });

    const { data: auditData } = useQuery({
        queryKey: ['auditLogsStream'],
        queryFn: () => adminApi.getAuditLogs({ page: 1, page_size: 12 }).then(r => r.data),
        staleTime: 30_000,
    });

    const fin = analytics?.financial_summary;

    return (
        <div className="pb-16 space-y-8 animate-fadeIn">

            {/* ── Header ─────────────────────────────────────────────── */}
            <PageHeader
                title="Command Center"
                subtitle="Platform-wide analytics, health monitoring, and active-user intelligence."
                actions={
                    <select
                        value={period}
                        onChange={e => setPeriod(Number(e.target.value))}
                        className="input text-sm py-1.5 pr-8"
                    >
                        {PERIOD_OPTIONS.map(o => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                }
            />

            {/* ── KPI Rows ───────────────────────────────────────────── */}
            {statsLoading ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Array(8).fill(0).map((_, i) => <SkeletonCard key={i} h="h-24" />)}
                </div>
            ) : (
                <section className="space-y-4">
                    <MagicBento className="grid grid-cols-2 md:grid-cols-4 gap-4" enableTilt={true} enableMagnetism={true}>
                        <StatCard title="Total Users"       value={stats?.total_users ?? 0}          icon={Users}         color="indigo" />
                        <StatCard title="Active Programs"   value={stats?.active_programs ?? 0}      icon={Activity}      color="green"  />
                        <StatCard title="Total Reports"     value={stats?.total_reports ?? 0}        icon={FileText}      color="blue"   />
                        <StatCard title="Bounties Paid"
                            value={`$${Number(stats?.total_bounties_paid ?? 0).toLocaleString()}`}
                            icon={DollarSign} color="green" />
                    </MagicBento>
                    <MagicBento className="grid grid-cols-2 md:grid-cols-4 gap-4" enableTilt={true} enableMagnetism={true}>
                        <StatCard title="Pending KYC"       value={stats?.pending_verifications ?? 0} icon={ShieldCheck}   color="yellow" />
                        <StatCard title="Open Disputes"     value={stats?.open_disputes ?? 0}         icon={Flag}          color="red"    />
                        <StatCard title="High Abuse Users"  value={stats?.high_abuse_users ?? 0}      icon={AlertTriangle} color="red"    />
                        <StatCard title="Reports in Triage" value={stats?.reports_in_triage ?? 0}     icon={Clock}         color="yellow" />
                    </MagicBento>
                </section>
            )}

            {/* ── Financial Summary Strip ─────────────────────────────── */}
            {fin && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                        { label: 'Total Bounties Paid',     value: `$${Number(fin.total_bounties_paid).toLocaleString()}`,     color: 'text-emerald-400' },
                        { label: 'Platform Fees Collected', value: `$${Number(fin.platform_fees_collected).toLocaleString()}`, color: 'text-indigo-400'  },
                        { label: 'Pending Withdrawals',     value: fin.pending_withdrawals_count,                              color: 'text-amber-400'   },
                    ].map(({ label, value, color }) => (
                        <div key={label} className="card p-4 flex items-center gap-4">
                            <TrendingUp className="h-5 w-5 text-gray-600 shrink-0" />
                            <div>
                                <div className={`text-xl font-black ${color}`}>{value}</div>
                                <div className="text-xs text-gray-500 mt-0.5">{label}</div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* ── Charts Grid ─────────────────────────────────────────── */}
            <MagicBento className="grid grid-cols-1 lg:grid-cols-2 gap-6" enableStars={true} particleCount={3}>

                {/* 1. Reports Over Time */}
                {analyticsLoading ? <SkeletonCard /> : (
                    <ChartCard
                        title="Reports Submitted"
                        subtitle={`Vulnerability reports over the last ${period} days`}
                        detailTitle="Latest 8 Reports"
                        detailContent={<ReportsDetail period={period} />}
                    >
                        <ResponsiveContainer width="100%" height={200}>
                            <AreaChart data={analytics?.reports_over_time ?? []}>
                                <defs>
                                    <linearGradient id="gradIndigo" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.35} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}    />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                                <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} tickFormatter={formatDate} />
                                <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} allowDecimals={false} width={28} />
                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                <Area type="monotone" dataKey="count" name="Reports"
                                      stroke="#6366f1" fill="url(#gradIndigo)" strokeWidth={2} dot={false} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </ChartCard>
                )}

                {/* 2. Bug Severity Distribution */}
                {analyticsLoading ? <SkeletonCard /> : (
                    <ChartCard
                        title="Bug Severity Distribution"
                        subtitle="Final severity of all confirmed bugs"
                        detailTitle="Severity Breakdown"
                        detailContent={<SeverityDetail distribution={analytics?.bug_severity_distribution} />}
                    >
                        <ResponsiveContainer width="100%" height={200}>
                            <PieChart>
                                <Pie
                                    data={analytics?.bug_severity_distribution ?? []}
                                    dataKey="count" nameKey="severity"
                                    cx="50%" cy="50%"
                                    innerRadius={52} outerRadius={82}
                                    paddingAngle={3}
                                >
                                    {(analytics?.bug_severity_distribution ?? []).map(entry => (
                                        <Cell key={entry.severity} fill={SEVERITY_COLORS[entry.severity] ?? '#6b7280'} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                <Legend iconType="circle" iconSize={8}
                                    formatter={v => <span style={{ color: '#9ca3af', fontSize: 11 }}>{v}</span>} />
                            </PieChart>
                        </ResponsiveContainer>
                    </ChartCard>
                )}

                {/* 3. User Registrations */}
                {analyticsLoading ? <SkeletonCard /> : (
                    <ChartCard
                        title="User Registrations"
                        subtitle={`New accounts over the last ${period} days`}
                        detailTitle="Recently Registered Users"
                        detailContent={<UsersDetail />}
                    >
                        <ResponsiveContainer width="100%" height={200}>
                            <AreaChart data={analytics?.user_registration_trend ?? []}>
                                <defs>
                                    <linearGradient id="gradEmerald" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%"  stopColor="#10b981" stopOpacity={0.35} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}    />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                                <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} tickFormatter={formatDate} />
                                <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} allowDecimals={false} width={28} />
                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                <Area type="monotone" dataKey="count" name="Users"
                                      stroke="#10b981" fill="url(#gradEmerald)" strokeWidth={2} dot={false} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </ChartCard>
                )}

                {/* 4. Bounty Payouts Trend */}
                {analyticsLoading ? <SkeletonCard /> : (
                    <ChartCard
                        title="Bounty Payouts"
                        subtitle={`Paid bounties by day over the last ${period} days`}
                        detailTitle="Daily Payout Log"
                        detailContent={<BountyDetail trend={analytics?.bounty_trend} />}
                    >
                        <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={analytics?.bounty_trend ?? []} barCategoryGap="35%">
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                                <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} tickFormatter={formatDate} />
                                <YAxis tick={{ fill: '#6b7280', fontSize: 11 }}
                                       tickFormatter={v => `$${v}`} width={44} />
                                <Tooltip contentStyle={TOOLTIP_STYLE}
                                         formatter={v => [`$${Number(v).toLocaleString()}`, 'Paid']} />
                                <Bar dataKey="amount" name="Bounties" fill="#10b981" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                )}

                {/* 5. User Type Breakdown */}
                {analyticsLoading ? <SkeletonCard /> : (
                    <ChartCard
                        title="User Type Breakdown"
                        subtitle="Platform role distribution (all time)"
                        detailTitle="Role Distribution"
                        detailContent={<UserTypeDetail distribution={analytics?.user_type_distribution} />}
                    >
                        <ResponsiveContainer width="100%" height={200}>
                            <PieChart>
                                <Pie
                                    data={analytics?.user_type_distribution ?? []}
                                    dataKey="count" nameKey="user_type"
                                    cx="50%" cy="50%"
                                    innerRadius={52} outerRadius={82}
                                    paddingAngle={3}
                                >
                                    {(analytics?.user_type_distribution ?? []).map(entry => (
                                        <Cell key={entry.user_type} fill={USERTYPE_COLORS[entry.user_type] ?? '#6b7280'} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                <Legend iconType="circle" iconSize={8}
                                    formatter={v => <span style={{ color: '#9ca3af', fontSize: 11 }}>{v}</span>} />
                            </PieChart>
                        </ResponsiveContainer>
                    </ChartCard>
                )}

                {/* 6. Program Status Distribution */}
                {analyticsLoading ? <SkeletonCard /> : (
                    <ChartCard
                        title="Program Status"
                        subtitle="Programs by lifecycle stage (all time)"
                        detailTitle="Recent Programs"
                        detailContent={<ProgramsDetail />}
                    >
                        <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={analytics?.program_status_distribution ?? []} barCategoryGap="35%">
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                                <XAxis dataKey="status" tick={{ fill: '#6b7280', fontSize: 11 }} />
                                <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} allowDecimals={false} width={28} />
                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                <Bar dataKey="count" name="Programs" radius={[4, 4, 0, 0]}>
                                    {(analytics?.program_status_distribution ?? []).map(entry => (
                                        <Cell key={entry.status} fill={PROGRAM_STATUS_COLORS[entry.status] ?? '#8b5cf6'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                )}
            </MagicBento>

            {/* ── Active Users Monitor ────────────────────────────────── */}
            <section>
                <div className="card overflow-hidden">
                    <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
                        <div>
                            <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                <Activity className="h-4 w-4 text-indigo-400" />
                                Active Users Monitor
                            </h3>
                            <p className="text-xs text-gray-500 mt-0.5">
                                Users who logged in within the last {period} days — click a row to view profile
                            </p>
                        </div>
                        <Link to="/admin/users"
                              className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                            Manage All Users <ExternalLink className="h-3 w-3" />
                        </Link>
                    </div>

                    {analyticsLoading ? (
                        <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
                    ) : (analytics?.active_users ?? []).length === 0 ? (
                        <div className="py-12 text-center text-sm text-gray-500">
                            No active users in the selected period.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-800/50 text-gray-400 border-b border-gray-800">
                                    <tr>
                                        <th className="px-6 py-3 font-medium text-xs uppercase tracking-wider">User</th>
                                        <th className="px-6 py-3 font-medium text-xs uppercase tracking-wider">Last Login</th>
                                        <th className="px-6 py-3 font-medium text-xs uppercase tracking-wider">Last Action</th>
                                        <th className="px-6 py-3 font-medium text-xs uppercase tracking-wider">Abuse Score</th>
                                        <th className="px-6 py-3 font-medium text-xs uppercase tracking-wider">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {(analytics?.active_users ?? []).map(u => (
                                        <tr
                                            key={u.user_id}
                                            onClick={() => navigate(`/admin/users?highlight=${u.user_id}`)}
                                            className="hover:bg-gray-800/30 cursor-pointer transition-colors"
                                        >
                                            <td className="px-6 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-7 w-7 rounded-full bg-indigo-900/50 flex items-center
                                                                    justify-center text-indigo-400 font-bold text-xs
                                                                    border border-indigo-500/30 shrink-0">
                                                        {u.full_name?.charAt(0)?.toUpperCase() ?? '?'}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-medium text-white text-xs truncate">{u.full_name}</div>
                                                        <div className="text-xs text-gray-500 truncate">{u.email}</div>
                                                    </div>
                                                    <span className="ml-1 px-1.5 py-0.5 rounded text-xs font-bold
                                                                     bg-gray-800 text-gray-400 border border-gray-700 shrink-0">
                                                        {u.user_type}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-3 text-xs text-gray-400 whitespace-nowrap">
                                                {u.last_login ? new Date(u.last_login).toLocaleString() : '—'}
                                            </td>
                                            <td className="px-6 py-3">
                                                <div className="text-xs text-gray-300 max-w-xs truncate">
                                                    {u.last_action ?? '—'}
                                                </div>
                                                {u.last_action_at && (
                                                    <div className="text-xs text-gray-600 mt-0.5 whitespace-nowrap">
                                                        {new Date(u.last_action_at).toLocaleString()}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-3">
                                                <span className={`text-sm font-bold ${abuseColor(u.abuse_score)}`}>
                                                    {u.abuse_score}
                                                </span>
                                            </td>
                                            <td className="px-6 py-3">
                                                <span className={`px-2 py-0.5 rounded text-xs font-bold border ${
                                                    u.is_active
                                                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                                        : 'bg-red-500/10 text-red-400 border-red-500/20'
                                                }`}>
                                                    {u.is_active ? 'Active' : 'Banned'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </section>

            {/* ── Bottom Row: Health + Activity ───────────────────────── */}
            <MagicBento className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Platform Health Panel */}
                <div className="card p-6">
                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-indigo-400" />
                        Platform Health
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { label: 'Triage Queue',      value: stats?.reports_in_triage    ?? 0, color: 'amber',  link: '/admin/documents', icon: Clock         },
                            { label: 'KYC Queue',         value: stats?.pending_verifications ?? 0, color: 'blue',  link: '/admin/documents', icon: ShieldCheck   },
                            { label: 'Open Disputes',     value: stats?.open_disputes         ?? 0, color: 'red',   link: '/admin/disputes',  icon: Flag          },
                            { label: 'High Abuse Users',  value: stats?.high_abuse_users      ?? 0, color: 'violet',link: '/admin/users',     icon: AlertTriangle },
                        ].map(({ label, value, color, link, icon: Icon }) => (
                            <Link to={link} key={label}
                                  className={`p-4 rounded-lg border transition-colors ${HEALTH_STYLES[color]}`}>
                                <div className={`text-2xl font-black mb-1 ${HEALTH_TEXT[color]}`}>{value}</div>
                                <div className="text-xs text-gray-400 font-medium flex items-center gap-1.5">
                                    <Icon className="h-3 w-3" />
                                    {label}
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Activity Stream */}
                <div className="card p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Activity className="h-4 w-4 text-gray-400" />
                            Recent Activity
                        </h3>
                    </div>
                    <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                        {(auditData?.items ?? []).map(log => (
                            <div key={log.log_id}
                                 className="flex gap-3 p-2.5 bg-gray-800/20 rounded border border-gray-800/60">
                                <div className="shrink-0 mt-1.5">
                                    <div className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-xs text-gray-500 flex items-center gap-1 whitespace-nowrap">
                                        <Clock className="h-2.5 w-2.5 shrink-0" />
                                        {new Date(log.timestamp).toLocaleString()}
                                        {log.target_entity && (
                                            <span className="text-gray-700 ml-1">· {log.target_entity}</span>
                                        )}
                                    </div>
                                    <div className="text-xs text-gray-300 truncate mt-0.5">{log.action}</div>
                                </div>
                            </div>
                        ))}
                        {(auditData?.items ?? []).length === 0 && (
                            <p className="text-xs text-gray-600 text-center py-8">No recent activity.</p>
                        )}
                    </div>
                </div>

                {/* Triage Performance */}
                <TriagePerformanceSection analytics={analytics} />

                {/* KYC Funnel */}
                <KYCFunnelSection analytics={analytics} />

                {/* Program Health */}
                <ProgramHealthSection analytics={analytics} />
            </MagicBento>
        </div>
    );
}

// ── Triage Performance ──────────────────────────────────────────────────────
function TriagePerformanceSection({ analytics }) {
    const tp = analytics?.triage_performance;
    if (!tp) return null;
    const cards = [
        { label: 'Avg Resolution', value: `${tp.avg_resolution_hours}h` },
        { label: 'Acceptance Rate', value: `${tp.acceptance_rate}%` },
        { label: 'AI Accuracy', value: `${tp.ai_accuracy_rate}%` },
        { label: 'Pending Queue', value: tp.pending_queue_size },
        { label: 'Resolved (period)', value: tp.resolved_last_period },
    ];
    return (
        <div className="card p-6">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-indigo-400" /> Triage Performance
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {cards.map(({ label, value }) => (
                    <div key={label} className="bg-white/5 rounded-lg p-3 text-center">
                        <div className="text-xl font-bold text-white">{value}</div>
                        <div className="text-xs text-gray-500 mt-0.5">{label}</div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ── KYC Funnel ──────────────────────────────────────────────────────────────
function KYCFunnelSection({ analytics }) {
    const kyc = analytics?.kyc_analytics;
    if (!kyc) return null;
    return (
        <div className="card p-6">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-green-400" /> KYC Funnel
            </h3>
            <div className="flex items-center gap-2 mb-4 flex-wrap">
                {[
                    { label: 'Submitted', value: kyc.submitted, color: 'bg-indigo-500' },
                    { label: '→ Processing', value: kyc.processing, color: 'bg-yellow-500' },
                    { label: '→ Approved', value: kyc.approved, color: 'bg-green-500' },
                    { label: '→ Rejected', value: kyc.rejected, color: 'bg-red-500' },
                ].map(({ label, value, color }) => (
                    <div key={label} className="flex items-center gap-2">
                        <div className={`h-2 w-2 rounded-full ${color}`} />
                        <span className="text-white font-bold text-sm">{value}</span>
                        <span className="text-gray-500 text-xs">{label}</span>
                    </div>
                ))}
            </div>
            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white/5 rounded-lg p-3 text-center">
                    <div className="text-xl font-bold text-green-400">{kyc.approval_rate}%</div>
                    <div className="text-xs text-gray-500 mt-0.5">Approval Rate</div>
                </div>
                <div className="bg-white/5 rounded-lg p-3 text-center">
                    <div className="text-xl font-bold text-indigo-400">{(kyc.avg_face_match * 100).toFixed(1)}%</div>
                    <div className="text-xs text-gray-500 mt-0.5">Avg Face Match</div>
                </div>
                <div className="bg-white/5 rounded-lg p-3 text-center">
                    <div className="text-xl font-bold text-yellow-400">{kyc.processing}</div>
                    <div className="text-xs text-gray-500 mt-0.5">In Progress</div>
                </div>
            </div>
        </div>
    );
}

// ── Program Health ───────────────────────────────────────────────────────────
function ProgramHealthSection({ analytics }) {
    const ph = analytics?.program_health;
    const [open, setOpen] = useState(null);
    if (!ph) return null;

    const sections = [
        { key: 'stale', label: 'Stale Programs (30d inactive)', items: ph.stale_programs, color: 'text-yellow-400' },
        { key: 'expiring', label: 'Expiring Soon (7 days)', items: ph.expiring_soon, color: 'text-red-400' },
        { key: 'no_researchers', label: 'No Researchers', items: ph.no_researchers, color: 'text-gray-400' },
    ];

    return (
        <div className="card p-6">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Flag className="h-4 w-4 text-yellow-400" /> Program Health
            </h3>
            <div className="space-y-2">
                {sections.map(({ key, label, items, color }) => (
                    <div key={key} className="border border-white/10 rounded-lg overflow-hidden">
                        <button
                            className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors"
                            onClick={() => setOpen(open === key ? null : key)}
                        >
                            <span className="text-sm text-gray-300">{label}</span>
                            <span className={`font-bold text-sm ${color}`}>{items.length}</span>
                        </button>
                        {open === key && items.length > 0 && (
                            <div className="border-t border-white/10 divide-y divide-white/5">
                                {items.map((p, i) => (
                                    <div key={i} className="flex items-center justify-between px-4 py-2 text-xs">
                                        <span className="text-gray-300">{p.title}</span>
                                        <span className="text-gray-600">
                                            {p.org_name || p.end_date || ''}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
