import { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
    AreaChart, Area, BarChart, Bar,
    PieChart, Pie, Cell, ResponsiveContainer,
    Tooltip, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import {
    Users, Activity, Zap, Globe, DollarSign, ShieldCheck,
    AlertTriangle, Clock, CheckCircle, ArrowRight, Filter,
    Building2, UserCheck, ShieldAlert, TrendingUp, Search, X,
} from 'lucide-react';
import { adminApi } from '../../api';
import { PageHeader, EmptyState } from '../../components/common.jsx';
import { PremiumStatBox, PremiumShimmer, PremiumDropdown } from '../../components/PremiumUI';
import { ScrollReveal, StaggerChildren } from '../../components/animation';
import { formatMoney } from '../../utils/money';

// ── Constants ──────────────────────────────────────────────────────────────
const SEVERITY_COLORS = {
    CRITICAL: '#ef4444', HIGH: '#f97316', MEDIUM: '#f59e0b', LOW: '#3b82f6', NONE: '#6b7280',
};
const USER_TYPE_COLORS = {
    RESEARCHER: '#a855f7',  // purple
    ORG_MEMBER:  '#22c55e', // green
    STAFF:       '#f1f5f9', // near-white
    ADMIN:       '#f59e0b', // amber
    TRIAGE:      '#06b6d4', // cyan
};

// Backend sends "Severity.CRITICAL" or just "CRITICAL" — normalize both
const normSev = (s) => (s ?? '').split('.').pop().toUpperCase();
const STATUS_COLORS = {
    SUBMITTED: '#6366f1', IN_REVIEW: '#3b82f6', NEEDS_INFO: '#f59e0b',
    ACCEPTED: '#10b981', REJECTED: '#ef4444', RESOLVED: '#10b981',
    DUPLICATE: '#8b5cf6', WONT_FIX: '#6b7280',
};
const GRID = 'var(--grid-color)';
const AXIS = 'var(--axis-color)';

const TABS = [
    { id: 'platform',      label: 'Platform',       icon: Globe },
    { id: 'researchers',   label: 'Researchers',     icon: Users },
    { id: 'organizations', label: 'Organizations',   icon: Building2 },
    { id: 'triage',        label: 'Triage',          icon: Activity },
    { id: 'financials',    label: 'Site Fees',       icon: DollarSign },
];

// ── Helpers ────────────────────────────────────────────────────────────────
function fmtDate(dateStr) {
    try {
        const [, m, d] = dateStr.split('-');
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        return `${months[+m - 1]} ${+d}`;
    } catch { return dateStr; }
}

function fillDates(arr, key, days) {
    const map = {};
    arr.forEach(r => { map[r.date] = r; });
    const result = [];
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const iso = d.toISOString().split('T')[0];
        result.push({ date: fmtDate(iso), [key]: map[iso]?.[key] ?? 0 });
    }
    return result;
}

function compactMoney(amount) {
    if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M EGP`;
    if (amount >= 1_000)     return `${Math.round(amount / 1_000)}K EGP`;
    return `${amount} EGP`;
}

// ── Shared UI ──────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label, suffix = '' }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-[#1a1b1e] border border-white/10 rounded-xl px-3 py-2.5 shadow-2xl">
            <p className="text-xs text-gray-400 mb-1.5">{label}</p>
            {payload.map((p, i) => (
                <p key={i} className="text-xs font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color || p.fill }} />
                    <span style={{ color: p.color || p.fill }}>
                        {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}{suffix}
                    </span>
                </p>
            ))}
        </div>
    );
}

function PieTooltip({ active, payload }) {
    if (!active || !payload?.length) return null;
    const p = payload[0];
    return (
        <div className="bg-[#1a1b1e] border border-white/10 rounded-xl px-3 py-2 shadow-2xl">
            <p className="text-xs font-semibold" style={{ color: p.payload?.fill || p.fill }}>
                {p.name}: {p.value}
            </p>
        </div>
    );
}

function ChartCard({ title, subtitle, icon: Icon, children, className = '', linkTo, linkLabel }) {
    return (
        <div className={`bg-[#0b0d14] border border-white/10 rounded-[24px] p-5 flex flex-col gap-4 ${className}`}>
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                    <div className="flex items-center gap-2">
                        {Icon && <Icon size={14} className="text-indigo-400 flex-shrink-0" />}
                        <span className="text-sm font-semibold text-white">{title}</span>
                    </div>
                    {subtitle && <p className="text-[10px] text-gray-600 mt-0.5">{subtitle}</p>}
                </div>
                {linkTo && (
                    <Link to={linkTo} className="flex items-center gap-1 text-[10px] text-gray-500 hover:text-indigo-300 transition-colors">
                        {linkLabel || 'View all'} <ArrowRight size={10} />
                    </Link>
                )}
            </div>
            {children}
        </div>
    );
}

// ── Search-Select (replaces long dropdowns for researcher / org filter) ────
function SearchSelect({ options, value, onChange, placeholder, icon: Icon }) {
    const [query, setQuery]   = useState('');
    const [open, setOpen]     = useState(false);
    const ref                 = useRef(null);

    useEffect(() => {
        const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const selected   = options.find(o => o.value === value) ?? null;
    const filtered   = options.filter(o =>
        o.label.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 12);

    function select(opt) {
        onChange(opt.value);
        setQuery('');
        setOpen(false);
    }

    function clear(e) {
        e.stopPropagation();
        onChange(null);
        setQuery('');
    }

    return (
        <div ref={ref} className="relative">
            {selected ? (
                /* Selected state — show tag with clear button */
                <div className="flex items-center gap-2 px-3 py-2 bg-indigo-500/10 border border-indigo-500/30 rounded-xl">
                    {Icon && <Icon size={13} className="text-indigo-400 flex-shrink-0" />}
                    <span className="text-xs font-semibold text-indigo-300 max-w-[180px] truncate">{selected.label}</span>
                    <button onClick={clear} className="ml-1 text-indigo-400/60 hover:text-red-400 transition-colors flex-shrink-0">
                        <X size={12} />
                    </button>
                </div>
            ) : (
                /* Search input */
                <div className="relative flex items-center">
                    <Search size={13} className="absolute left-3 text-gray-500 pointer-events-none" />
                    <input
                        type="text"
                        value={query}
                        onChange={e => { setQuery(e.target.value); setOpen(true); }}
                        onFocus={() => setOpen(true)}
                        placeholder={placeholder}
                        className="pl-8 pr-3 py-2 bg-[#1a1b1e] border border-white/10 rounded-xl text-xs text-white placeholder-gray-600 outline-none focus:border-indigo-500/50 transition-colors w-52"
                    />
                </div>
            )}

            {/* Results dropdown */}
            {open && !selected && (
                <div className="absolute z-50 top-full mt-1.5 left-0 w-64 bg-[#1a1b1e] border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
                    <div className="max-h-52 overflow-y-auto">
                        {filtered.length > 0 ? filtered.map(opt => (
                            <button key={String(opt.value)} onClick={() => select(opt)}
                                className="w-full text-left px-4 py-2.5 text-xs text-gray-300 hover:bg-white/5 hover:text-white transition-colors truncate">
                                {opt.label}
                            </button>
                        )) : (
                            <div className="px-4 py-3 text-xs text-gray-600">No results for "{query}"</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

function RadialMetric({ label, value, color, suffix = '%' }) {
    const pct = Math.min(100, Math.max(0, value ?? 0));
    return (
        <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 flex-shrink-0">
                <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15" fill="none" stroke="var(--radial-track)" strokeWidth="3" />
                    <circle cx="18" cy="18" r="15" fill="none" stroke={color} strokeWidth="3"
                        strokeDasharray={`${(pct / 100) * 94.2} 94.2`} strokeLinecap="round" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white">{Math.round(pct)}</span>
            </div>
            <div className="min-w-0 flex-1">
                <div className="text-[10px] text-gray-500 truncate">{label}</div>
                <div className="text-sm font-bold text-white">{typeof value === 'number' ? value.toFixed(1) : value}{suffix}</div>
            </div>
        </div>
    );
}

function StatBar({ label, count, total, color }) {
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    return (
        <div>
            <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider">{label.replace(/_/g, ' ')}</span>
                <span className="text-[10px] font-bold text-white">{count}</span>
            </div>
            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }} />
            </div>
        </div>
    );
}

function ChartSkeleton({ height = 220 }) {
    return <div className="bg-white/[0.02] rounded-2xl animate-pulse" style={{ height }} />;
}

function TabShimmer() {
    return (
        <div className="space-y-4 mt-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-32 rounded-[24px]" />)}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <PremiumShimmer className="h-[280px] rounded-[24px] lg:col-span-2" />
                <PremiumShimmer className="h-[280px] rounded-[24px]" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-[180px] rounded-[24px]" />)}
            </div>
        </div>
    );
}

// ── Platform Tab ───────────────────────────────────────────────────────────
function PlatformTab({ stats, analytics, auditData, isAnalyticsLoading, period }) {
    const registrationData = useMemo(() => fillDates(
        (analytics?.user_registration_trend ?? []).map(r => ({ date: r.date, count: r.count })),
        'count', period,
    ), [analytics, period]);

    const userTypeData = useMemo(() =>
        (analytics?.user_type_distribution ?? [])
            .filter(x => x.count > 0)
            .map(x => {
                const k = (x.user_type ?? '').split('.').pop().toUpperCase();
                return { name: k, value: x.count, fill: USER_TYPE_COLORS[k] ?? '#6b7280' };
            }),
    [analytics]);

    const activeUsers = (analytics?.active_users ?? []).slice(0, 8);

    return (
        <div className="space-y-4">
            <StaggerChildren className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                    { title: 'Researchers', value: stats?.total_researchers ?? 0, icon: Users, color: 'indigo', trend: `${stats?.new_users_last_7_days ?? 0} new this week` },
                    { title: 'Orgs',        value: stats?.total_orgs        ?? 0, icon: Building2, color: 'blue',   trend: `${stats?.pending_verifications ?? 0} pending verify` },
                    { title: 'Staff',       value: (stats?.total_staff ?? 0) + (stats?.total_admin ?? 0), icon: ShieldCheck, color: 'emerald', trend: 'Internal team' },
                    { title: 'Banned',      value: stats?.banned_users_count ?? 0, icon: ShieldAlert, color: 'red',    trend: `${stats?.high_abuse_users ?? 0} high risk` },
                ].map(p => (
                    <StaggerChildren.Item key={p.title}>
                        <PremiumStatBox {...p} />
                    </StaggerChildren.Item>
                ))}
            </StaggerChildren>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <ChartCard title="User Registrations" subtitle={`New accounts over last ${period} days`} icon={TrendingUp} className="lg:col-span-2">
                    {isAnalyticsLoading ? <ChartSkeleton height={240} /> : (
                        <ResponsiveContainer width="100%" height={240}>
                            <AreaChart data={registrationData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="gradReg" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.35} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                                <XAxis dataKey="date" tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                                <YAxis tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                                <Tooltip content={<ChartTooltip />} />
                                <Area type="monotone" dataKey="count" name="Registrations"
                                    stroke="#6366f1" strokeWidth={2} fill="url(#gradReg)"
                                    dot={false} activeDot={{ r: 5, strokeWidth: 0, fill: '#6366f1' }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    )}
                </ChartCard>

                <ChartCard title="User Types" subtitle="Platform member breakdown" icon={Users}>
                    {isAnalyticsLoading ? <ChartSkeleton height={240} /> : userTypeData.length > 0 ? (
                        <div className="flex flex-col items-center gap-3">
                            <ResponsiveContainer width="100%" height={155}>
                                <PieChart>
                                    <Pie data={userTypeData} cx="50%" cy="50%" innerRadius={48} outerRadius={70}
                                        paddingAngle={3} dataKey="value" startAngle={90} endAngle={-270}>
                                        {userTypeData.map((e, i) => <Cell key={i} fill={e.fill} stroke="transparent" />)}
                                    </Pie>
                                    <Tooltip content={<PieTooltip />} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="space-y-1.5 w-full">
                                {userTypeData.map(u => (
                                    <div key={u.name} className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: u.fill }} />
                                        <span className="text-[10px] text-gray-400 flex-1">{u.name}</span>
                                        <span className="text-[10px] font-bold text-white">{u.value}</span>
                                        <div className="w-14 h-1 bg-white/5 rounded-full overflow-hidden">
                                            <div className="h-full rounded-full" style={{ width: `${Math.round((u.value / (stats?.total_users || 1)) * 100)}%`, background: u.fill }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : <div className="flex items-center justify-center h-40 text-xs text-gray-600">No data</div>}
                </ChartCard>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <ChartCard title="Active Users" subtitle="Recently active platform members" icon={Activity}
                    className="lg:col-span-2" linkTo="/admin/users" linkLabel="Users">
                    {activeUsers.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs min-w-[400px]">
                                <thead>
                                    <tr className="border-b border-white/5">
                                        {['Name', 'Type', 'Last Login', 'Risk'].map(h => (
                                            <th key={h} className="text-left pb-2 text-[10px] text-gray-600 uppercase tracking-widest font-semibold pr-4">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {activeUsers.map(u => (
                                        <tr key={u.user_id} className="hover:bg-white/[0.02] transition-colors">
                                            <td className="py-2 pr-4">
                                                <div className="font-semibold text-white truncate max-w-[150px]">{u.full_name}</div>
                                                <div className="text-[10px] text-gray-600 truncate max-w-[150px]">{u.email}</div>
                                            </td>
                                            <td className="py-2 pr-4">
                                                <span className="flex items-center gap-1.5">
                                                    <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: USER_TYPE_COLORS[(u.user_type ?? '').split('.').pop().toUpperCase()] ?? '#6b7280' }} />
                                                    <span className="text-[10px] text-gray-400">{u.user_type}</span>
                                                </span>
                                            </td>
                                            <td className="py-2 pr-4 text-[10px] text-gray-500">
                                                {u.last_login ? new Date(u.last_login).toLocaleDateString() : '—'}
                                            </td>
                                            <td className="py-2">
                                                <span className={`text-xs font-bold ${u.abuse_score > 70 ? 'text-red-400' : u.abuse_score > 40 ? 'text-amber-400' : 'text-gray-600'}`}>
                                                    {u.abuse_score}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : <div className="py-10 text-center text-xs text-gray-600">No recent activity</div>}
                </ChartCard>

                <ChartCard title="Live Audit Feed" subtitle="Last 10 system events" icon={Activity}
                    linkTo="/admin/audit-logs" linkLabel="All logs">
                    <div className="space-y-1.5">
                        {(auditData?.items ?? []).slice(0, 10).map(log => (
                            <div key={log.log_id} className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-white/[0.02] transition-colors">
                                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/60 mt-1.5 flex-shrink-0" />
                                <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold text-gray-200 truncate">{log.action}</div>
                                    <div className="text-[10px] text-gray-600">{new Date(log.timestamp).toLocaleTimeString()}</div>
                                </div>
                            </div>
                        ))}
                        {!(auditData?.items?.length) && <div className="py-8 text-center text-xs text-gray-600">No recent events</div>}
                    </div>
                </ChartCard>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <ChartCard title="Disputes" icon={ShieldAlert} linkTo="/admin/disputes" linkLabel="Disputes">
                    <div className="flex flex-col items-center justify-center flex-1 py-4 gap-3">
                        <div className="text-3xl font-bold text-red-400">{stats?.pending_disputes_count ?? 0}</div>
                        <div className="text-[10px] text-gray-600 uppercase tracking-widest">Open Disputes</div>
                    </div>
                </ChartCard>
                <ChartCard title="KYC Queue" icon={ShieldCheck} linkTo="/admin/documents" linkLabel="Documents">
                    <div className="flex flex-col items-center justify-center flex-1 py-4 gap-3">
                        <div className="text-3xl font-bold text-amber-400">{stats?.pending_kyc_count ?? 0}</div>
                        <div className="text-[10px] text-gray-600 uppercase tracking-widest">Pending Review</div>
                        <div className="text-xs text-gray-500">{stats?.pending_verifications ?? 0} docs pending</div>
                    </div>
                </ChartCard>
                <ChartCard title="High Risk Users" icon={AlertTriangle} linkTo="/admin/users" linkLabel="Users">
                    <div className="flex flex-col items-center justify-center flex-1 py-4 gap-3">
                        <div className="text-3xl font-bold text-orange-400">{stats?.high_abuse_users ?? 0}</div>
                        <div className="text-[10px] text-gray-600 uppercase tracking-widest">Abuse Score {'>'} 70</div>
                        <div className="text-xs text-gray-500">{stats?.banned_users_count ?? 0} accounts banned</div>
                    </div>
                </ChartCard>
            </div>
        </div>
    );
}

// ── Financials Tab ─────────────────────────────────────────────────────────
function FinancialsTab({ stats, analytics, isAnalyticsLoading, period }) {
    const incomeTrendData = useMemo(() => fillDates(
        (analytics?.income_trend ?? []).map(r => ({ date: r.date, amount: Math.round(r.amount) })),
        'amount', period,
    ), [analytics, period]);

    const recentPayouts = analytics?.recent_payouts ?? [];

    return (
        <div className="space-y-4">
            <StaggerChildren className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                    { title: 'Total Revenue (Site Fees)', value: formatMoney(analytics?.financial_summary?.platform_fees_collected ?? 0), icon: DollarSign, color: 'emerald', trend: 'Calculated from payouts' },
                    { title: 'Total Bounties Volume', value: formatMoney(analytics?.financial_summary?.total_bounties_paid ?? 0), icon: DollarSign, color: 'indigo', trend: 'Bounties paid to date' },
                    { title: 'Pending Withdrawals', value: analytics?.financial_summary?.pending_withdrawals_count ?? 0, icon: Clock, color: 'amber', trend: 'Awaiting process' },
                ].map(p => (
                    <StaggerChildren.Item key={p.title}>
                        <PremiumStatBox {...p} />
                    </StaggerChildren.Item>
                ))}
            </StaggerChildren>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <ChartCard title="Platform Revenue (Site Fees)" subtitle={`Fees collected from bounties over last ${period} days`} icon={DollarSign} className="lg:col-span-2">
                    {isAnalyticsLoading ? <ChartSkeleton height={240} /> : (
                        <ResponsiveContainer width="100%" height={240}>
                            <AreaChart data={incomeTrendData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="gradIncome" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%"  stopColor="#10b981" stopOpacity={0.35} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                                <XAxis dataKey="date" tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                                <YAxis tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                                <Tooltip content={<ChartTooltip suffix=" EGP" />} />
                                <Area type="monotone" dataKey="amount" name="Revenue"
                                    stroke="#10b981" strokeWidth={2} fill="url(#gradIncome)"
                                    dot={false} activeDot={{ r: 5, strokeWidth: 0, fill: '#10b981' }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    )}
                </ChartCard>

                <ChartCard title="Bounty Income Breakdown" subtitle="Platform cut from paid bounties" icon={DollarSign}>
                    <div className="flex flex-col h-[240px] justify-between">
                        <div className="space-y-4">
                            <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl flex items-center justify-between">
                                <div>
                                    <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold">Total Revenue</div>
                                    <div className="text-2xl font-bold text-emerald-400 mt-1">{formatMoney(analytics?.financial_summary?.platform_fees_collected ?? 0)}</div>
                                </div>
                                <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400">
                                    <DollarSign size={20} />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                                    <div className="text-[9px] text-zinc-500 uppercase tracking-wider font-semibold">Bounties Volume</div>
                                    <div className="text-sm font-bold text-white mt-0.5 truncate">{compactMoney(analytics?.financial_summary?.total_bounties_paid ?? 0)}</div>
                                </div>
                                <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                                    <div className="text-[9px] text-zinc-500 uppercase tracking-wider font-semibold">Pending Payouts</div>
                                    <div className="text-sm font-bold text-amber-400 mt-0.5">{analytics?.financial_summary?.pending_withdrawals_count ?? 0}</div>
                                </div>
                            </div>
                        </div>

                        <div className="text-[10px] text-gray-500 flex items-center gap-1">
                            <TrendingUp size={12} className="text-emerald-400" />
                            <span>Calculated dynamically from live ledger payments.</span>
                        </div>
                    </div>
                </ChartCard>
            </div>

            <div className="grid grid-cols-1 gap-4">
                <ChartCard title="Site Fee Breakdown Per Bounty Paid" subtitle="Platform commission taken from individual bug validation payouts" icon={ShieldCheck}>
                    {recentPayouts.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs min-w-[600px]">
                                <thead>
                                    <tr className="border-b border-white/5 text-gray-500">
                                        <th className="text-left pb-2 text-[10px] uppercase tracking-widest font-semibold pr-4">Report</th>
                                        <th className="text-left pb-2 text-[10px] uppercase tracking-widest font-semibold pr-4">Researcher</th>
                                        <th className="text-center pb-2 text-[10px] uppercase tracking-widest font-semibold pr-4">Severity</th>
                                        <th className="text-right pb-2 text-[10px] uppercase tracking-widest font-semibold pr-4">Bounty Amount</th>
                                        <th className="text-right pb-2 text-[10px] uppercase tracking-widest font-semibold pr-4">Site Income (Commission)</th>
                                        <th className="text-right pb-2 text-[10px] uppercase tracking-widest font-semibold">Payout Date</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {recentPayouts.map(p => (
                                        <tr key={p.payout_id} className="hover:bg-white/[0.02] transition-colors">
                                            <td className="py-3 pr-4 font-semibold text-white max-w-[200px] truncate">{p.report_title}</td>
                                            <td className="py-3 pr-4 text-gray-400">{p.researcher_name}</td>
                                            <td className="py-3 pr-4 text-center">
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg animate-pulse-subtle"
                                                      style={{
                                                          backgroundColor: `${SEVERITY_COLORS[p.severity] || '#6b7280'}15`,
                                                          color: SEVERITY_COLORS[p.severity] || '#6b7280'
                                                      }}>
                                                    {p.severity}
                                                </span>
                                            </td>
                                            <td className="py-3 pr-4 text-right text-gray-300 font-semibold">{formatMoney(p.researcher_amount)}</td>
                                            <td className="py-3 pr-4 text-right text-emerald-400 font-bold">{formatMoney(p.platform_fee)}</td>
                                            <td className="py-3 text-right text-gray-500 text-[10px]">{new Date(p.created_at).toLocaleDateString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="py-10 text-center text-xs text-gray-600">No recent bounty payouts processed yet</div>
                    )}
                </ChartCard>
            </div>
        </div>
    );
}

// ── Researchers Tab ────────────────────────────────────────────────────────
function ResearchersTab({ stats, analytics, researcherOptions, researcherId, setResearcherId, isAnalyticsLoading, period }) {
    const kyc = analytics?.kyc_analytics ?? {};
    const severityData = useMemo(() =>
        (analytics?.bug_severity_distribution ?? [])
            .filter(x => x.count > 0)
            .map(x => { const k = normSev(x.severity); return { name: k, value: x.count, fill: SEVERITY_COLORS[k] ?? '#6b7280' }; }),
    [analytics]);

    const bountyData = useMemo(() => fillDates(
        (analytics?.bounty_trend ?? []).map(b => ({ date: b.date, amount: Math.round(b.amount) })),
        'amount', period,
    ), [analytics, period]);

    const researcherUsers = (analytics?.active_users ?? [])
        .filter(u => u.user_type === 'RESEARCHER')
        .slice(0, 6);

    return (
        <div className="space-y-4">
            {/* Researcher filter */}
            <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-gray-500">Filter researcher:</span>
                <SearchSelect
                    options={researcherOptions}
                    value={researcherId}
                    onChange={setResearcherId}
                    placeholder="Search by name or email…"
                    icon={UserCheck}
                />
            </div>

            <StaggerChildren className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                    { title: 'Total Researchers', value: stats?.total_researchers ?? 0, icon: Users, color: 'indigo', trend: `+${stats?.new_users_last_7_days ?? 0} this week` },
                    { title: 'KYC Pending',       value: stats?.pending_kyc_count   ?? 0, icon: ShieldCheck, color: 'amber', trend: 'Awaiting review' },
                    { title: 'KYC Approval Rate', value: `${(kyc.approval_rate ?? 0).toFixed(1)}%`, icon: CheckCircle, color: 'emerald', trend: `${kyc.approved ?? 0} approved` },
                    { title: 'High Risk',          value: stats?.high_abuse_users    ?? 0, icon: AlertTriangle, color: 'red', trend: `${stats?.banned_users_count ?? 0} banned` },
                ].map(p => (
                    <StaggerChildren.Item key={p.title}>
                        <PremiumStatBox {...p} />
                    </StaggerChildren.Item>
                ))}
            </StaggerChildren>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <ChartCard title="KYC Analytics" subtitle="Identity verification performance" icon={ShieldCheck}
                    className="lg:col-span-1" linkTo="/admin/documents" linkLabel="Documents">
                    <div className="space-y-4">
                        <RadialMetric label="Approval Rate"  value={kyc.approval_rate  ?? 0} color="#10b981" />
                        <RadialMetric label="Face Match Avg" value={(kyc.avg_face_match ?? 0) * 100} color="#3b82f6" />
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/5">
                            {[
                                { label: 'Submitted', value: kyc.submitted  ?? 0, color: 'text-indigo-400' },
                                { label: 'Approved',  value: kyc.approved   ?? 0, color: 'text-emerald-400' },
                                { label: 'Rejected',  value: kyc.rejected   ?? 0, color: 'text-red-400' },
                            ].map(item => (
                                <div key={item.label} className="text-center">
                                    <div className={`text-lg font-bold ${item.color}`}>{item.value}</div>
                                    <div className="text-[9px] text-gray-600 uppercase tracking-widest mt-0.5">{item.label}</div>
                                </div>
                            ))}
                        </div>
                        {kyc.processing > 0 && (
                            <div className="p-2 bg-amber-500/5 border border-amber-500/10 rounded-xl text-center">
                                <span className="text-[10px] text-amber-400 font-semibold">{kyc.processing} in processing</span>
                            </div>
                        )}
                    </div>
                </ChartCard>

                <ChartCard title="Bounty Payouts" subtitle={`Researcher payouts over last ${period} days`} icon={DollarSign} className="lg:col-span-2">
                    {isAnalyticsLoading ? <ChartSkeleton height={240} /> : (
                        <ResponsiveContainer width="100%" height={240}>
                            <BarChart data={bountyData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barSize={12}>
                                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                                <XAxis dataKey="date" tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                                <YAxis tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                                <Tooltip content={<ChartTooltip suffix=" EGP" />} cursor={{ fill: 'rgba(16, 185, 129, 0.04)', radius: [4, 4, 0, 0] }} />
                                <Bar dataKey="amount" name="Payout" radius={[4, 4, 0, 0]} activeBar={{ fill: '#10b981', radius: [4, 4, 0, 0] }}>
                                    {bountyData.map((_, i) => (
                                        <Cell key={i} fill={`rgba(16,185,129,${0.4 + (i / Math.max(bountyData.length - 1, 1)) * 0.6})`} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </ChartCard>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <ChartCard title="Bug Severity Submitted" subtitle="All bugs by severity across researchers" icon={AlertTriangle}>
                    {isAnalyticsLoading ? <ChartSkeleton height={200} /> : severityData.length > 0 ? (
                        <div className="flex flex-col items-center gap-3">
                            <ResponsiveContainer width="100%" height={140}>
                                <PieChart>
                                    <Pie data={severityData} cx="50%" cy="50%" innerRadius={42} outerRadius={62}
                                        paddingAngle={3} dataKey="value" startAngle={90} endAngle={-270}>
                                        {severityData.map((e, i) => <Cell key={i} fill={e.fill} stroke="transparent" />)}
                                    </Pie>
                                    <Tooltip content={<PieTooltip />} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 w-full">
                                {severityData.map(s => (
                                    <div key={s.name} className="flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: s.fill }} />
                                        <span className="text-[10px] text-gray-400 truncate">{s.name}</span>
                                        <span className="text-[10px] font-bold text-white ml-auto">{s.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : <div className="flex items-center justify-center h-36 text-xs text-gray-600">No severity data</div>}
                </ChartCard>

                <ChartCard title="Active Researchers" subtitle="Researchers with recent platform activity" icon={Users}
                    className="lg:col-span-2" linkTo="/admin/users" linkLabel="Users">
                    {researcherUsers.length > 0 ? (
                        <div className="space-y-2">
                            {researcherUsers.map(u => (
                                <div key={u.user_id} className="flex items-center justify-between gap-3 p-2.5 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/[0.04] transition-colors">
                                    <div className="min-w-0 flex-1">
                                        <div className="text-xs font-semibold text-white truncate">{u.full_name}</div>
                                        <div className="text-[10px] text-gray-600 truncate">{u.email}</div>
                                    </div>
                                    <div className="flex items-center gap-3 flex-shrink-0">
                                        <div className="text-right">
                                            <div className="text-[10px] text-gray-500">Last login</div>
                                            <div className="text-[10px] text-white">{u.last_login ? new Date(u.last_login).toLocaleDateString() : '—'}</div>
                                        </div>
                                        <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${u.abuse_score > 70 ? 'text-red-400 bg-red-500/10' : u.abuse_score > 40 ? 'text-amber-400 bg-amber-500/10' : 'text-gray-600 bg-white/5'}`}>
                                            {u.abuse_score}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : <div className="py-10 text-center text-xs text-gray-600">No researcher activity data</div>}
                </ChartCard>
            </div>
        </div>
    );
}

// ── Organizations Tab ──────────────────────────────────────────────────────
function OrganizationsTab({ stats, analytics, orgOptions, orgId, setOrgId, isAnalyticsLoading, period }) {
    const health  = analytics?.program_health  ?? {};
    const finance = analytics?.financial_summary ?? {};

    const programStatusData = useMemo(() =>
        (analytics?.program_status_distribution ?? [])
            .filter(x => x.count > 0)
            .map(x => ({ name: x.status, value: x.count, fill: STATUS_COLORS[x.status] ?? '#6b7280' })),
    [analytics]);

    const bountyData = useMemo(() => fillDates(
        (analytics?.bounty_trend ?? []).map(b => ({ date: b.date, amount: Math.round(b.amount) })),
        'amount', period,
    ), [analytics, period]);

    const reportsData = useMemo(() => {
        const rMap = {};
        (analytics?.reports_over_time ?? []).forEach(r => { rMap[r.date] = r.count; });
        const result = [];
        for (let i = period - 1; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const iso = d.toISOString().split('T')[0];
            result.push({ date: fmtDate(iso), reports: rMap[iso] ?? 0 });
        }
        return result;
    }, [analytics, period]);

    return (
        <div className="space-y-4">
            {/* Org filter */}
            <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-gray-500">Filter organization:</span>
                <SearchSelect
                    options={orgOptions}
                    value={orgId}
                    onChange={setOrgId}
                    placeholder="Search by organization name…"
                    icon={Building2}
                />
            </div>

            <StaggerChildren className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                    { title: 'Organizations',    value: stats?.total_orgs      ?? 0, icon: Building2,  color: 'blue',   trend: `${stats?.pending_verifications ?? 0} need verify` },
                    { title: 'Active Programs',  value: stats?.active_programs ?? 0, icon: Globe,      color: 'emerald', trend: `${stats?.total_programs ?? 0} total` },
                    { title: 'Total Reports',    value: stats?.total_reports   ?? 0, icon: Zap,        color: 'indigo', trend: `${stats?.reports_in_triage ?? 0} in triage` },
                    { title: 'Bounties Paid',    value: compactMoney(finance.total_bounties_paid ?? stats?.total_bounties_paid ?? 0), icon: DollarSign, color: 'green', trend: `${formatMoney(finance.platform_fees_collected ?? 0)} fees` },
                ].map(p => (
                    <StaggerChildren.Item key={p.title}>
                        <PremiumStatBox {...p} />
                    </StaggerChildren.Item>
                ))}
            </StaggerChildren>

            {/* Program Health */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {[
                    { title: 'Stale Programs',   subtitle: 'No activity in 30+ days', icon: Globe,  items: health.stale_programs ?? [],  tag: p => p.last_activity ? new Date(p.last_activity).toLocaleDateString() : 'Never', sub: p => p.org_name },
                    { title: 'Expiring Soon',    subtitle: 'Ending within 7 days',    icon: Clock,  items: health.expiring_soon  ?? [],  tag: p => new Date(p.end_date).toLocaleDateString(), sub: () => null },
                    { title: 'No Submissions',   subtitle: 'Zero reports received',   icon: AlertTriangle, items: health.no_researchers ?? [], tag: () => 'Empty', sub: () => null },
                ].map(({ title, subtitle, icon, items, tag, sub }) => (
                    <ChartCard key={title} title={title} subtitle={subtitle} icon={icon} linkTo="/admin/organizations" linkLabel="View">
                        {items.length > 0 ? (
                            <div className="space-y-2">
                                {items.slice(0, 5).map((item, i) => (
                                    <div key={i} className="flex items-center justify-between gap-3 p-2.5 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/[0.04] transition-colors">
                                        <div className="min-w-0 flex-1">
                                            <div className="text-xs font-semibold text-white truncate">{item.title}</div>
                                            {sub(item) && <div className="text-[10px] text-gray-600 truncate">{sub(item)}</div>}
                                        </div>
                                        <span className="text-[10px] text-gray-500 bg-white/5 px-2 py-0.5 rounded-lg font-semibold flex-shrink-0">{tag(item)}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="py-8 text-center text-xs text-gray-600">All clear</div>
                        )}
                    </ChartCard>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <ChartCard title="Bounty Payouts" subtitle={`Last ${period} days`} icon={DollarSign} className="lg:col-span-2">
                    {isAnalyticsLoading ? <ChartSkeleton height={220} /> : (
                        <ResponsiveContainer width="100%" height={220}>
                            <BarChart data={bountyData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barSize={12}>
                                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                                <XAxis dataKey="date" tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                                <YAxis tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                                <Tooltip content={<ChartTooltip suffix=" EGP" />} cursor={{ fill: 'rgba(99, 102, 241, 0.04)', radius: [4, 4, 0, 0] }} />
                                <Bar dataKey="amount" name="Amount" radius={[4, 4, 0, 0]} activeBar={{ fill: '#818cf8', radius: [4, 4, 0, 0] }}>
                                    {bountyData.map((_, i) => (
                                        <Cell key={i} fill={`rgba(99,102,241,${0.4 + (i / Math.max(bountyData.length - 1, 1)) * 0.6})`} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </ChartCard>

                <ChartCard title="Program Status" subtitle="Distribution of program states" icon={Globe}>
                    {isAnalyticsLoading ? <ChartSkeleton height={220} /> : programStatusData.length > 0 ? (
                        <div className="flex flex-col items-center gap-3">
                            <ResponsiveContainer width="100%" height={140}>
                                <PieChart>
                                    <Pie data={programStatusData} cx="50%" cy="50%" innerRadius={42} outerRadius={62}
                                        paddingAngle={3} dataKey="value" startAngle={90} endAngle={-270}>
                                        {programStatusData.map((e, i) => <Cell key={i} fill={e.fill} stroke="transparent" />)}
                                    </Pie>
                                    <Tooltip content={<PieTooltip />} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="space-y-1.5 w-full">
                                {programStatusData.map(s => (
                                    <div key={s.name} className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: s.fill }} />
                                        <span className="text-[10px] text-gray-400 flex-1">{s.name}</span>
                                        <span className="text-[10px] font-bold text-white">{s.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : <div className="flex items-center justify-center h-40 text-xs text-gray-600">No program data</div>}
                </ChartCard>
            </div>

            <ChartCard title="Report Activity" subtitle={`Reports submitted over last ${period} days`} icon={Zap}>
                {isAnalyticsLoading ? <ChartSkeleton height={200} /> : (
                    <ResponsiveContainer width="100%" height={200}>
                        <AreaChart data={reportsData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                            <defs>
                                <linearGradient id="gradOrgReports" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                            <XAxis dataKey="date" tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                            <YAxis tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                            <Tooltip content={<ChartTooltip />} />
                            <Area type="monotone" dataKey="reports" name="Reports"
                                stroke="#6366f1" strokeWidth={2} fill="url(#gradOrgReports)"
                                dot={false} activeDot={{ r: 5, strokeWidth: 0 }} />
                        </AreaChart>
                    </ResponsiveContainer>
                )}
            </ChartCard>
        </div>
    );
}

// ── Triage Tab ─────────────────────────────────────────────────────────────
function TriageTab({ stats, analytics, isAnalyticsLoading, period }) {
    const triage = analytics?.triage_performance ?? {};

    const severityData = useMemo(() =>
        (analytics?.bug_severity_distribution ?? [])
            .filter(x => x.count > 0)
            .map(x => { const k = normSev(x.severity); return { name: k, value: x.count, fill: SEVERITY_COLORS[k] ?? '#6b7280' }; })
            .sort((a, b) => ['CRITICAL','HIGH','MEDIUM','LOW','NONE'].indexOf(a.name) - ['CRITICAL','HIGH','MEDIUM','LOW','NONE'].indexOf(b.name)),
    [analytics]);

    const statusData = useMemo(() => {
        const src = stats?.reports_by_status ?? {};
        const total = Object.values(src).reduce((s, v) => s + v, 0) || 1;
        return Object.entries(src)
            .filter(([, v]) => v > 0)
            .map(([name, count]) => ({ name, count, total, color: STATUS_COLORS[name] ?? '#6b7280' }))
            .sort((a, b) => b.count - a.count);
    }, [stats]);

    const activityData = useMemo(() => {
        const rMap = {};
        (analytics?.reports_over_time ?? []).forEach(r => { rMap[r.date] = r.count; });
        const result = [];
        for (let i = period - 1; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const iso = d.toISOString().split('T')[0];
            result.push({ date: fmtDate(iso), reports: rMap[iso] ?? 0 });
        }
        return result;
    }, [analytics, period]);

    return (
        <div className="space-y-4">
            <StaggerChildren className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                    { title: 'Acceptance Rate',   value: `${(triage.acceptance_rate ?? 0).toFixed(1)}%`,    icon: CheckCircle,  color: 'emerald', trend: 'Of reviewed triages' },
                    { title: 'Avg Resolution',    value: `${triage.avg_resolution_hours ?? 0}h`,            icon: Clock,        color: 'blue',    trend: 'Per report' },
                    { title: 'Queue Size',        value: triage.pending_queue_size    ?? 0,                 icon: Activity,     color: 'amber',   trend: 'Awaiting triage' },
                    { title: 'Resolved Period',   value: triage.resolved_last_period  ?? 0,                 icon: TrendingUp,   color: 'indigo',  trend: `Last ${period} days` },
                ].map(p => (
                    <StaggerChildren.Item key={p.title}>
                        <PremiumStatBox {...p} />
                    </StaggerChildren.Item>
                ))}
            </StaggerChildren>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <ChartCard title="Triage Metrics" subtitle="Team performance indicators" icon={CheckCircle} linkTo="/triage" linkLabel="Triage">
                    <div className="space-y-4">
                        <RadialMetric label="Acceptance Rate"    value={triage.acceptance_rate    ?? 0} color="#10b981" />
                        <RadialMetric label="AI Accuracy Rate"   value={triage.ai_accuracy_rate   ?? 0} color="#6366f1" />
                        <div className="pt-2 border-t border-white/5 grid grid-cols-2 gap-3">
                            <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl text-center">
                                <div className="text-lg font-bold text-amber-400">{triage.pending_queue_size ?? 0}</div>
                                <div className="text-[9px] text-gray-600 uppercase tracking-widest mt-0.5">Pending</div>
                            </div>
                            <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl text-center">
                                <div className="text-lg font-bold text-emerald-400">{triage.resolved_last_period ?? 0}</div>
                                <div className="text-[9px] text-gray-600 uppercase tracking-widest mt-0.5">Resolved</div>
                            </div>
                        </div>
                    </div>
                </ChartCard>

                <ChartCard title="Report Activity" subtitle={`Submissions over last ${period} days`} icon={Zap} className="lg:col-span-2">
                    {isAnalyticsLoading ? <ChartSkeleton height={240} /> : (
                        <ResponsiveContainer width="100%" height={240}>
                            <AreaChart data={activityData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="gradTriage" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%"  stopColor="#f59e0b" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                                <XAxis dataKey="date" tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                                <YAxis tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                                <Tooltip content={<ChartTooltip />} />
                                <Area type="monotone" dataKey="reports" name="Reports"
                                    stroke="#f59e0b" strokeWidth={2} fill="url(#gradTriage)"
                                    dot={false} activeDot={{ r: 5, strokeWidth: 0, fill: '#f59e0b' }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    )}
                </ChartCard>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <ChartCard title="Report Status Breakdown" subtitle="Current state of all reports" icon={Activity}
                    className="lg:col-span-2" linkTo="/admin/reports" linkLabel="Reports">
                    <div className="space-y-2.5">
                        {statusData.length > 0 ? statusData.slice(0, 7).map(s => (
                            <StatBar key={s.name} label={s.name} count={s.count} total={s.total} color={s.color} />
                        )) : <div className="py-8 text-center text-xs text-gray-600">No report data</div>}
                    </div>
                </ChartCard>

                <ChartCard title="Bug Severity" subtitle="Findings by severity level" icon={AlertTriangle}>
                    {isAnalyticsLoading ? <ChartSkeleton height={240} /> : severityData.length > 0 ? (
                        <div className="flex flex-col items-center gap-3">
                            <ResponsiveContainer width="100%" height={155}>
                                <PieChart>
                                    <Pie data={severityData} cx="50%" cy="50%" innerRadius={48} outerRadius={70}
                                        paddingAngle={3} dataKey="value" startAngle={90} endAngle={-270}>
                                        {severityData.map((e, i) => <Cell key={i} fill={e.fill} stroke="transparent" />)}
                                    </Pie>
                                    <Tooltip content={<PieTooltip />} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 w-full">
                                {severityData.map(s => (
                                    <div key={s.name} className="flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: s.fill }} />
                                        <span className="text-[10px] text-gray-400 truncate">{s.name}</span>
                                        <span className="text-[10px] font-bold text-white ml-auto">{s.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : <div className="flex items-center justify-center h-40 text-xs text-gray-600">No severity data</div>}
                </ChartCard>
            </div>
        </div>
    );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function CommandCenter() {
    const qc = useQueryClient();
    const [activeTab, setActiveTab] = useState('platform');
    const [period,       setPeriod]       = useState(30);
    const [orgId,        setOrgId]        = useState(null);
    const [researcherId, setResearcherId] = useState(null);

    // Apply filter only to the relevant tab
    const filterParams = {
        ...(activeTab === 'organizations' && orgId        && { organization_id: orgId }),
        ...(activeTab === 'researchers'   && researcherId && { researcher_id: researcherId }),
    };

    const { data: stats, isLoading: isStatsLoading, isError } = useQuery({
        queryKey: ['ccStats', activeTab, orgId, researcherId],
        queryFn: () => adminApi.getStats(filterParams).then(r => r.data),
        refetchInterval: 60000,
    });

    const { data: analytics, isLoading: isAnalyticsLoading } = useQuery({
        queryKey: ['ccAnalytics', period, activeTab, orgId, researcherId],
        queryFn: () => adminApi.getAnalytics({ period, ...filterParams }).then(r => r.data),
        refetchInterval: 60000,
    });

    const { data: auditData } = useQuery({
        queryKey: ['ccAuditLogs'],
        queryFn: () => adminApi.getAuditLogs({ page: 1, page_size: 10 }).then(r => r.data),
        refetchInterval: 30000,
        enabled: activeTab === 'platform',
    });

    const { data: orgsRaw } = useQuery({
        queryKey: ['ccOrgs'],
        queryFn: () => adminApi.getOrganizations({ page_size: 100 }),
    });

    const { data: researchersRaw } = useQuery({
        queryKey: ['ccResearchers'],
        queryFn: () => adminApi.getUsers({ user_type: 'RESEARCHER', page_size: 100 }),
    });

    const orgOptions = useMemo(() => {
        const items = orgsRaw?.data?.items ?? [];
        return items.map(o => ({ value: o.org_id, label: o.name }));
    }, [orgsRaw]);

    const researcherOptions = useMemo(() => {
        const items = researchersRaw?.data?.items ?? [];
        return items.map(u => ({ value: u.user_id, label: u.full_name || u.email }));
    }, [researchersRaw]);

    if (isStatsLoading || isAnalyticsLoading) {
        return (
            <div className="space-y-5">
                <div className="h-10 w-64 bg-white/5 rounded-lg animate-pulse" />
                <div className="h-12 bg-white/5 rounded-2xl animate-pulse" />
                <TabShimmer />
            </div>
        );
    }

    if (isError) {
        return (
            <EmptyState icon={AlertTriangle} title="Connection Error" description="Could not retrieve analytics data."
                action={
                    <button onClick={() => qc.invalidateQueries({ queryKey: ['ccStats'] })}
                        className="btn btn-primary text-xs">
                        Retry
                    </button>
                }
            />
        );
    }

    return (
        <div className="pb-20 space-y-5 min-w-0">
            <ScrollReveal>
                <PageHeader title="Command Center" subtitle="Deep-dive analytics — platform, researchers, organizations, triage." />
            </ScrollReveal>

            {/* Global period filter + tab bar */}
            <div className="flex flex-wrap items-center gap-2">
                {/* Period */}
                <div className="flex items-center gap-2 p-1.5 bg-[#0b0d14] border border-white/10 rounded-2xl">
                    <Filter size={12} className="text-indigo-400 ml-1.5" />
                    <PremiumDropdown
                        options={[
                            { value: 7,   label: 'Last 7 days' },
                            { value: 30,  label: 'Last 30 days' },
                            { value: 90,  label: 'Last 90 days' },
                            { value: 365, label: 'Full year' },
                        ]}
                        value={period}
                        onChange={v => setPeriod(Number(v))}
                        placeholder="Last 30 days"
                        icon={Clock}
                        className="min-w-[130px]"
                    />
                </div>

                {/* Tab switcher */}
                <div className="flex gap-1 p-1.5 bg-[#0b0d14] border border-white/10 rounded-2xl flex-1 overflow-x-auto no-scrollbar">
                    {TABS.map(({ id, label }) => (
                        <button key={id} onClick={() => setActiveTab(id)}
                            className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-widest transition-all whitespace-nowrap
                                ${activeTab === id
                                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                                    : 'text-gray-500 hover:text-white hover:bg-white/5'}`}>
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Tab content */}
            {activeTab === 'platform' && (
                <PlatformTab stats={stats} analytics={analytics} auditData={auditData}
                    isAnalyticsLoading={isAnalyticsLoading} period={period} />
            )}
            {activeTab === 'researchers' && (
                <ResearchersTab stats={stats} analytics={analytics}
                    researcherOptions={researcherOptions} researcherId={researcherId} setResearcherId={setResearcherId}
                    isAnalyticsLoading={isAnalyticsLoading} period={period} />
            )}
            {activeTab === 'organizations' && (
                <OrganizationsTab stats={stats} analytics={analytics}
                    orgOptions={orgOptions} orgId={orgId} setOrgId={setOrgId}
                    isAnalyticsLoading={isAnalyticsLoading} period={period} />
            )}
            {activeTab === 'triage' && (
                <TriageTab stats={stats} analytics={analytics}
                    isAnalyticsLoading={isAnalyticsLoading} period={period} />
            )}
            {activeTab === 'financials' && (
                <FinancialsTab stats={stats} analytics={analytics}
                    isAnalyticsLoading={isAnalyticsLoading} period={period} />
            )}
        </div>
    );
}
