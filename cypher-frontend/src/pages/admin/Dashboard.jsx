import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { adminApi } from '../../api';
import { PageHeader, EmptyState } from '../../components/common.jsx';
import {
    Users, Activity, ShieldCheck, ShieldAlert, ArrowRight,
    Bot, Zap, Globe, FileText, TrendingUp, DollarSign,
    AlertTriangle, Clock, CheckCircle, XCircle,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import { PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { StaggerChildren, ScrollReveal } from '../../components/animation';
import { formatMoney } from '../../utils/money';
import {
    AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

/* ── Constants ───────────────────────────────────────────────── */
const SEVERITY_COLORS = {
    CRITICAL: '#ef4444',
    HIGH:     '#f97316',
    MEDIUM:   '#f59e0b',
    LOW:      '#10b981',
    NONE:     '#6b7280',
    INFO:     '#6b7280',
};

const USER_TYPE_COLORS = {
    RESEARCHER: '#6366f1',
    ORG_MEMBER: '#3b82f6',
    STAFF:      '#10b981',
    ADMIN:      '#f59e0b',
};

const CHART_BG   = 'transparent';
const GRID_COLOR = 'var(--grid-color)';
const AXIS_COLOR = 'var(--axis-color)';

/* ── Helpers ─────────────────────────────────────────────────── */
function fmtDate(dateStr) {
    try {
        const [, m, d] = dateStr.split('-');
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        return `${months[+m - 1]} ${+d}`;
    } catch { return dateStr; }
}

/* ── Dark tooltip ────────────────────────────────────────────── */
function ChartTooltip({ active, payload, label, prefix = '', suffix = '' }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-[#1a1b1e] border border-white/10 rounded-xl px-3 py-2.5 shadow-2xl">
            <p className="text-xs text-gray-400 mb-1.5">{label}</p>
            {payload.map((p, i) => (
                <p key={i} className="text-xs font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color || p.fill }} />
                    <span style={{ color: p.color || p.fill }}>{p.name}: {prefix}{typeof p.value === 'number' ? p.value.toLocaleString() : p.value}{suffix}</span>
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
            <p className="text-xs font-semibold" style={{ color: p.payload.fill }}>{p.name}: {p.value}</p>
        </div>
    );
}

/* ── Card shell ──────────────────────────────────────────────── */
function ChartCard({ title, subtitle, icon: Icon, children, className = '' }) {
    return (
        <div className={`bg-[#111214] border border-white/5 rounded-[32px] p-6 flex flex-col gap-4 ${className}`}>
            <div className="flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        {Icon && <Icon size={15} className="text-indigo-400" />}
                        <span className="text-xs font-semibold uppercase tracking-widest text-white">{title}</span>
                    </div>
                    {subtitle && <p className="text-xs text-gray-600 mt-0.5">{subtitle}</p>}
                </div>
            </div>
            {children}
        </div>
    );
}

/* ── Radial metric ───────────────────────────────────────────── */
function RadialMetric({ label, value, max = 100, color, suffix = '%' }) {
    const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
    return (
        <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 flex-shrink-0">
                <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15" fill="none" stroke="var(--radial-track)" strokeWidth="3" />
                    <circle
                        cx="18" cy="18" r="15" fill="none"
                        stroke={color} strokeWidth="3"
                        strokeDasharray={`${(pct / 100) * 94.2} 94.2`}
                        strokeLinecap="round"
                    />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white">
                    {Math.round(pct)}
                </span>
            </div>
            <div className="min-w-0 flex-1">
                <div className="text-xs text-gray-500 truncate">{label}</div>
                <div className="text-sm font-bold text-white">{typeof value === 'number' ? value.toLocaleString() : value}{suffix}</div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════ */
export default function AdminDashboard() {
    const [activeTab, setActiveTab] = useState('overview');
    const qc = useQueryClient();

    const { data: stats, isLoading: isStatsLoading, isError: isStatsError } = useQuery({
        queryKey: ['adminStats'],
        queryFn: () => adminApi.getStats().then(r => r.data),
        retry: false,
        refetchInterval: 60000,
    });

    const { data: analytics, isLoading: isAnalyticsLoading } = useQuery({
        queryKey: ['adminAnalytics'],
        queryFn: () => adminApi.getAnalytics(30).then(r => r.data),
        retry: false,
    });

    const { data: editReqData } = useQuery({
        queryKey: ['adminEditRequests'],
        queryFn: () => adminApi.getEditRequests({ status: 'PENDING', page_size: 50 }).then(r => r.data),
        enabled: activeTab === 'edit-requests',
    });

    const { data: aiVerifData } = useQuery({
        queryKey: ['adminAiVerifications'],
        queryFn: () => adminApi.getAiVerifications({ page_size: 50 }).then(r => r.data),
        enabled: activeTab === 'ai-verifications',
    });

    const editReqMutation = useMutation({
        mutationFn: ({ id, approved, admin_note }) => adminApi.reviewEditRequest(id, { approved, admin_note }),
        onSuccess: () => { toast.success('Response synchronized'); qc.invalidateQueries(['adminEditRequests']); },
        onError: err => toast.error(err.response?.data?.detail || 'Action failed'),
    });

    /* ── Data transforms ──────────────────────────────────── */

    // Fill every day in the last N days so the chart always shows a full range
    const fillDates = (arr, key, days = 14) => {
        const map = {};
        arr.forEach(r => { map[r.date] = r; });
        const result = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const iso = d.toISOString().split('T')[0];
            result.push({ date: fmtDate(iso), [key]: map[iso]?.[key] ?? 0 });
        }
        return result;
    };

    const activityData = useMemo(() => {
        const reports = analytics?.reports_over_time ?? [];
        const regs    = analytics?.user_registration_trend ?? [];
        const rMap = {}, uMap = {};
        reports.forEach(r => { rMap[r.date] = r.count; });
        regs.forEach(r => { uMap[r.date] = r.count; });
        const result = [];
        for (let i = 13; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const iso = d.toISOString().split('T')[0];
            result.push({ date: fmtDate(iso), reports: rMap[iso] ?? 0, users: uMap[iso] ?? 0 });
        }
        return result;
    }, [analytics]);

    const bountyData = useMemo(() => fillDates(
        (analytics?.bounty_trend ?? []).map(b => ({ date: b.date, amount: Math.round(b.amount) })),
        'amount', 14,
    ), [analytics]);

    // Severity: use stats.bugs_by_severity (loads with stats, not analytics)
    const severityData = useMemo(() => {
        const src = stats?.bugs_by_severity ?? {};
        return Object.entries(src)
            .filter(([, v]) => v > 0)
            .map(([rawName, value]) => {
                // Strip any "Severity." prefix the backend may include
                const name = rawName.includes('.') ? rawName.split('.').pop() : rawName;
                return { name, value, fill: SEVERITY_COLORS[name] ?? '#6b7280' };
            })
            .sort((a, b) => {
                const order = ['CRITICAL','HIGH','MEDIUM','LOW','NONE','INFO'];
                return order.indexOf(a.name) - order.indexOf(b.name);
            });
    }, [stats]);

    // User types: build from stats immediately (no analytics wait)
    const userTypeData = useMemo(() => {
        if (!stats) return [];
        return [
            { name: 'Researchers', value: stats.total_researchers ?? 0, fill: USER_TYPE_COLORS.RESEARCHER },
            { name: 'Orgs',        value: stats.total_orgs        ?? 0, fill: USER_TYPE_COLORS.ORG_MEMBER },
            { name: 'Staff',       value: stats.total_staff       ?? 0, fill: USER_TYPE_COLORS.STAFF },
        ].filter(u => u.value > 0);
    }, [stats]);

    const triage  = analytics?.triage_performance ?? {};
    const kyc     = analytics?.kyc_analytics ?? {};
    const finance = analytics?.financial_summary ?? {};

    /* ── Loading state ────────────────────────────────────── */
    if (isStatsLoading && activeTab === 'overview') {
        return (
            <div className="space-y-6">
                <div className="h-10 w-72 bg-white/5 rounded-lg animate-pulse" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-36 rounded-[24px]" />)}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <PremiumShimmer className="h-64 rounded-[24px] lg:col-span-2" />
                    <PremiumShimmer className="h-64 rounded-[24px]" />
                </div>
            </div>
        );
    }

    if (isStatsError && activeTab === 'overview') {
        return (
            <div className="pb-20">
                <PageHeader title="Connection Error" subtitle="Could not retrieve administrative data." />
                <EmptyState icon={ShieldAlert} title="Access Error" description="Check your connection and try again."
                    action={<button onClick={() => qc.invalidateQueries(['adminStats'])} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-semibold text-xs uppercase tracking-widest">Retry</button>} />
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-6">
            <ScrollReveal once={false} delay={0.05} distance={16}>
                <PageHeader title="Admin Dashboard" subtitle="Real-time platform overview — users, reports, bounties, and performance." />
            </ScrollReveal>

            {/* Tabs */}
            <div className="flex gap-2 p-1 bg-[#111214] border border-white/5 rounded-2xl w-full overflow-x-auto no-scrollbar">
                {[
                    { key: 'overview',         label: 'Overview' },
                    { key: 'edit-requests',    label: 'Edit Requests' },
                    { key: 'ai-verifications', label: 'AI Verifications' },
                ].map(({ key, label }) => (
                    <button key={key}
                        className={`px-5 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-widest transition-all whitespace-nowrap
                            ${activeTab === key ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
                        onClick={() => setActiveTab(key)}>
                        {label}
                    </button>
                ))}
            </div>

            {/* ══ OVERVIEW TAB ══ */}
            {activeTab === 'overview' && stats && (
                <div className="space-y-5">

                    {/* Row 1 — KPI stat boxes */}
                    <StaggerChildren className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <StaggerChildren.Item>
                            <PremiumStatBox title="Total Users" value={stats.total_users || 0} icon={Users} color="indigo"
                                trend={stats.new_users_last_7_days > 0 ? `+${stats.new_users_last_7_days} this week` : 'Stable'} />
                        </StaggerChildren.Item>
                        <StaggerChildren.Item>
                            <PremiumStatBox title="Active Programs" value={stats.active_programs || 0} icon={Globe} color="emerald" trend="Live" />
                        </StaggerChildren.Item>
                        <StaggerChildren.Item>
                            <PremiumStatBox title="Total Reports" value={stats.total_reports || 0} icon={Zap} color="blue"
                                trend={`${stats.reports_in_triage || 0} in triage`} />
                        </StaggerChildren.Item>
                        <StaggerChildren.Item>
                            <PremiumStatBox title="Bounties Paid" value={formatMoney(stats.total_bounties_paid || 0)} icon={DollarSign} color="green" trend="All time" />
                        </StaggerChildren.Item>
                    </StaggerChildren>

                    {/* Row 2 — Activity area chart + Severity donut */}
                    <ScrollReveal once={false} delay={0.08} distance={16}>
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                            {/* Area chart — Reports & Registrations */}
                            <ChartCard title="Platform Activity" subtitle="Reports submitted & new registrations (last 14 days)" icon={Activity} className="lg:col-span-2">
                                {isAnalyticsLoading ? (
                                    <div className="h-[220px] bg-white/[0.02] rounded-2xl animate-pulse" />
                                ) : (
                                    <ResponsiveContainer width="100%" height={220}>
                                        <AreaChart data={activityData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="gradReports" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.35} />
                                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                                </linearGradient>
                                                <linearGradient id="gradUsers" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%"  stopColor="#10b981" stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} vertical={false} />
                                            <XAxis dataKey="date" tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                                            <YAxis tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                                            <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgba(99, 102, 241, 0.25)', strokeWidth: 1 }} />
                                            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10, color: '#9ca3af', paddingTop: 8 }} />
                                            <Area type="monotone" dataKey="reports" name="Reports"       stroke="#6366f1" strokeWidth={2} fill="url(#gradReports)" dot={false} activeDot={{ r: 4, fill: '#6366f1' }} />
                                            <Area type="monotone" dataKey="users"   name="Registrations" stroke="#10b981" strokeWidth={2} fill="url(#gradUsers)"   dot={false} activeDot={{ r: 4, fill: '#10b981' }} />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                )}
                            </ChartCard>

                            {/* Donut — Bug severity */}
                            <ChartCard title="Bug Severity" subtitle="Distribution by severity level" icon={AlertTriangle}>
                                {severityData.length > 0 ? (
                                    <div className="flex flex-col items-center gap-3">
                                        <ResponsiveContainer width="100%" height={160}>
                                            <PieChart>
                                                <Pie data={severityData} cx="50%" cy="50%" innerRadius={48} outerRadius={72}
                                                    paddingAngle={3} dataKey="value" startAngle={90} endAngle={-270}>
                                                    {severityData.map((entry, i) => (
                                                        <Cell key={i} fill={entry.fill} stroke="transparent" />
                                                    ))}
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
                                ) : (
                                    <div className="flex items-center justify-center h-40 text-xs text-gray-600">
                                        {stats ? 'No bug severity data recorded yet' : 'Loading…'}
                                    </div>
                                )}
                            </ChartCard>
                        </div>
                    </ScrollReveal>

                    {/* Row 3 — Bounty bar chart + User type donut */}
                    <ScrollReveal once={false} delay={0.1} distance={16}>
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                            {/* Bar chart — Bounty payouts */}
                            <ChartCard title="Bounty Payouts" subtitle="Daily bounty amounts over last 14 days (EGP)" icon={DollarSign} className="lg:col-span-2">
                                {isAnalyticsLoading ? (
                                    <div className="h-[200px] bg-white/[0.02] rounded-2xl animate-pulse" />
                                ) : (
                                    <ResponsiveContainer width="100%" height={200}>
                                        <BarChart data={bountyData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barSize={14}>
                                            <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} vertical={false} />
                                            <XAxis dataKey="date" tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                                            <YAxis tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                                            <Tooltip content={<ChartTooltip prefix="" suffix=" EGP" />} cursor={{ fill: 'rgba(99, 102, 241, 0.04)', radius: [4, 4, 0, 0] }} />
                                            <Bar dataKey="amount" name="Amount" radius={[4, 4, 0, 0]} activeBar={{ fill: '#818cf8', radius: [4, 4, 0, 0] }}>
                                                {bountyData.map((_, i) => (
                                                    <Cell key={i} fill={`rgba(99,102,241,${0.4 + (i / Math.max(bountyData.length - 1, 1)) * 0.6})`} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </ChartCard>

                            {/* Donut — User type */}
                            <ChartCard title="User Types" subtitle="Platform member breakdown" icon={Users}>
                                {userTypeData.length > 0 ? (
                                    <div className="flex flex-col items-center gap-3">
                                        <ResponsiveContainer width="100%" height={150}>
                                            <PieChart>
                                                <Pie data={userTypeData} cx="50%" cy="50%" innerRadius={44} outerRadius={66}
                                                    paddingAngle={3} dataKey="value" startAngle={90} endAngle={-270}>
                                                    {userTypeData.map((entry, i) => (
                                                        <Cell key={i} fill={entry.fill} stroke="transparent" />
                                                    ))}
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
                                                    <div className="w-16 h-1 bg-white/5 rounded-full overflow-hidden">
                                                        <div className="h-full rounded-full" style={{ width: `${Math.round((u.value / (stats?.total_users || 1)) * 100)}%`, background: u.fill }} />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-center h-40 text-xs text-gray-600">No data yet</div>
                                )}
                            </ChartCard>
                        </div>
                    </ScrollReveal>

                    {/* Row 4 — Triage + KYC + Finance metrics */}
                    <ScrollReveal once={false} delay={0.12} distance={16}>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                            {/* Triage performance */}
                            <ChartCard title="Triage Performance" icon={CheckCircle}>
                                <div className="space-y-4">
                                    <RadialMetric label="Acceptance Rate" value={triage.acceptance_rate ?? 0} color="#6366f1" />
                                    <RadialMetric label="AI Accuracy"     value={triage.ai_accuracy_rate ?? 0} color="#10b981" />
                                    <div className="flex items-center gap-3 pt-1 border-t border-white/5">
                                        <Clock size={14} className="text-indigo-400 flex-shrink-0" />
                                        <div>
                                            <div className="text-xs text-gray-500">Avg Resolution</div>
                                            <div className="text-sm font-bold text-white">{triage.avg_resolution_hours ?? 0}h</div>
                                        </div>
                                        <div className="ml-auto text-right">
                                            <div className="text-xs text-gray-500">Queue</div>
                                            <div className="text-sm font-bold text-amber-400">{triage.pending_queue_size ?? 0}</div>
                                        </div>
                                    </div>
                                </div>
                            </ChartCard>

                            {/* KYC analytics */}
                            <ChartCard title="KYC Analytics" icon={ShieldCheck}>
                                <div className="space-y-3">
                                    <RadialMetric label="Approval Rate" value={kyc.approval_rate ?? 0} color="#10b981" />
                                    <RadialMetric label="Face Match Avg" value={kyc.avg_face_match ?? 0} color="#3b82f6" />
                                    <div className="grid grid-cols-3 gap-2 pt-1 border-t border-white/5">
                                        {[
                                            { label: 'Submitted', value: kyc.submitted ?? 0, color: 'text-indigo-400' },
                                            { label: 'Approved',  value: kyc.approved  ?? 0, color: 'text-emerald-400' },
                                            { label: 'Rejected',  value: kyc.rejected  ?? 0, color: 'text-red-400' },
                                        ].map(item => (
                                            <div key={item.label} className="text-center">
                                                <div className={`text-sm font-bold ${item.color}`}>{item.value}</div>
                                                <div className="text-[9px] text-gray-600 uppercase tracking-widest mt-0.5">{item.label}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </ChartCard>

                            {/* Financial summary */}
                            <ChartCard title="Financial Summary" icon={DollarSign}>
                                <div className="space-y-3">
                                    <div className="p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
                                        <div className="text-xs text-gray-500 mb-0.5">Total Bounties Paid</div>
                                        <div className="text-lg font-bold text-white">{formatMoney(finance.total_bounties_paid ?? 0)}</div>
                                    </div>
                                    <div className="p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
                                        <div className="text-xs text-gray-500 mb-0.5">Platform Fees</div>
                                        <div className="text-lg font-bold text-emerald-400">{formatMoney(finance.platform_fees_collected ?? 0)}</div>
                                    </div>
                                    <div className="flex items-center justify-between px-1">
                                        <span className="text-xs text-gray-500">Pending Withdrawals</span>
                                        <span className="text-sm font-bold text-amber-400">{finance.pending_withdrawals_count ?? 0}</span>
                                    </div>
                                </div>
                            </ChartCard>
                        </div>
                    </ScrollReveal>

                    {/* Row 5 — Quick nav links */}
                    <ScrollReveal once={false} delay={0.14} distance={16}>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {[
                                { to: '/admin/users',         icon: Users,       label: 'User Management',          sub: 'Access Controls',                            color: 'indigo', hover: 'hover:border-indigo-500/30' },
                                { to: '/admin/organizations', icon: ShieldCheck, label: 'Organization Verification', sub: `${stats.pending_verifications || 0} Pending`, color: 'sky',    hover: 'hover:border-sky-500/30' },
                                { to: '/admin/disputes',      icon: ShieldAlert, label: 'Disputes',                 sub: `${stats.open_disputes || 0} Active`,          color: 'red',    hover: 'hover:border-red-500/30' },
                            ].map(({ to, icon: Icon, label, sub, color, hover }) => (
                                <Link key={to} to={to}
                                    className={`p-5 bg-[#0b0d14] border border-white/5 rounded-[24px] ${hover} transition-all group flex items-center justify-between`}>
                                    <div className="flex items-center gap-4">
                                        <div className={`w-10 h-10 rounded-xl bg-${color}-500/10 flex items-center justify-center text-${color}-400 group-hover:scale-110 transition-transform`}>
                                            <Icon size={16} />
                                        </div>
                                        <div>
                                            <div className="text-white text-xs font-semibold uppercase tracking-tight">{label}</div>
                                            <div className="text-[10px] text-indigo-400 font-semibold mt-0.5 uppercase tracking-widest">{sub}</div>
                                        </div>
                                    </div>
                                    <ArrowRight size={16} className="text-gray-700 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
                                </Link>
                            ))}
                        </div>
                    </ScrollReveal>
                </div>
            )}

            {/* ══ EDIT REQUESTS TAB ══ */}
            {activeTab === 'edit-requests' && (
                <div className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6">
                    <div className="flex items-center gap-2 mb-5">
                        <FileText size={15} className="text-indigo-400" />
                        <span className="text-xs font-semibold uppercase tracking-widest text-white">Edit Requests</span>
                    </div>
                    {editReqData?.items?.length > 0 ? (
                        <div className="space-y-3">
                            {editReqData.items.map(req => (
                                <div key={req.id} className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-2xl gap-4">
                                    <div className="min-w-0 flex-1">
                                        <div className="text-sm font-semibold text-white truncate">{req.field_name || req.request_type}</div>
                                        <div className="text-xs text-gray-500 truncate mt-0.5">{req.user_email || req.user_id}</div>
                                    </div>
                                    <div className="flex gap-2 flex-shrink-0">
                                        <button onClick={() => editReqMutation.mutate({ id: req.id, approved: true })}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-600 hover:text-white text-xs font-semibold transition-all">
                                            <CheckCircle size={12} /> Approve
                                        </button>
                                        <button onClick={() => editReqMutation.mutate({ id: req.id, approved: false })}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-600 hover:text-white text-xs font-semibold transition-all">
                                            <XCircle size={12} /> Reject
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-16 text-center">
                            <CheckCircle size={40} className="mx-auto mb-3 text-emerald-500/30" />
                            <div className="text-xs font-semibold uppercase tracking-widest text-gray-600">No Pending Requests</div>
                        </div>
                    )}
                </div>
            )}

            {/* ══ AI VERIFICATIONS TAB ══ */}
            {activeTab === 'ai-verifications' && (
                <div className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6">
                    <div className="flex items-center gap-2 mb-5">
                        <Bot size={15} className="text-indigo-400" />
                        <span className="text-xs font-semibold uppercase tracking-widest text-white">AI Verifications</span>
                    </div>
                    {aiVerifData?.items?.length > 0 ? (
                        <div className="space-y-3">
                            {aiVerifData.items.map(v => (
                                <div key={v.id} className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-2xl">
                                    <div className="min-w-0 flex-1">
                                        <div className="text-sm font-semibold text-white truncate">{v.report_title || v.report_id}</div>
                                        <div className="text-xs text-gray-500 mt-0.5">Score: {v.ai_score ?? '—'} · {v.status}</div>
                                    </div>
                                    <StatusBadge status={v.status} />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-16 text-center">
                            <Bot size={40} className="mx-auto mb-3 text-indigo-500/20" />
                            <div className="text-xs font-semibold uppercase tracking-widest text-gray-600">No AI Verifications Pending</div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
