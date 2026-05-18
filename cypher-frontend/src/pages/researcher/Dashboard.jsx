import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
    PieChart, Pie, Cell, AreaChart, Area,
    ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import {
    Zap, DollarSign, CheckCircle, Star, TrendingUp,
    ArrowRight, AlertTriangle, Target,
} from 'lucide-react';
import { applicationsApi, reportsApi, walletApi, usersApi, programsApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common.jsx';
import { PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { ScrollReveal, StaggerChildren } from '../../components/animation';
import { formatMoney } from '../../utils/money';

// ── Design tokens ──────────────────────────────────────────────────────────
const CARD = 'bg-[#111214] border border-white/5 rounded-[32px] p-6';
const LABEL = 'text-xs font-semibold uppercase tracking-widest text-gray-500';
const GRID_COLOR = 'rgba(255,255,255,0.05)';
const AXIS_COLOR = 'rgba(255,255,255,0.25)';

// ── Activity Heatmap (GitHub-style, 52 weeks) ──────────────────────────────
function ActivityHeatmap({ reports, isLoading }) {
    const cells = useMemo(() => {
        const map = {};
        (reports ?? []).forEach(r => {
            const d = (r.submitted_at || r.created_at || '').split('T')[0];
            if (d) map[d] = (map[d] || 0) + 1;
        });
        const result = [];
        for (let i = 363; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const iso = d.toISOString().split('T')[0];
            result.push({ date: iso, count: map[iso] ?? 0, day: d.getDay() });
        }
        return result;
    }, [reports]);

    // Group into weeks (columns of 7 rows)
    const weeks = useMemo(() => {
        const w = [];
        for (let i = 0; i < cells.length; i += 7) w.push(cells.slice(i, i + 7));
        return w;
    }, [cells]);

    // Month labels: find first day of each month
    const monthLabels = useMemo(() => {
        const labels = [];
        weeks.forEach((week, wi) => {
            const first = week[0];
            if (first) {
                const d = new Date(first.date);
                if (d.getDate() <= 7) {
                    labels.push({ col: wi, label: d.toLocaleDateString('en', { month: 'short' }) });
                }
            }
        });
        return labels;
    }, [weeks]);

    const getColor = (count) => {
        if (count === 0) return 'rgba(255,255,255,0.04)';
        if (count === 1) return '#312e81';
        if (count === 2) return '#4338ca';
        if (count === 3) return '#6366f1';
        return '#818cf8';
    };

    const totalSubmissions = cells.reduce((s, c) => s + c.count, 0);
    const activeDays = cells.filter(c => c.count > 0).length;

    if (isLoading) return <div className="h-[120px] bg-white/[0.02] rounded-2xl animate-pulse" />;

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <span className={LABEL}>Submission Activity — Last 52 Weeks</span>
                <span className="text-[10px] text-gray-500">
                    {totalSubmissions} submission{totalSubmissions !== 1 ? 's' : ''} · {activeDays} active day{activeDays !== 1 ? 's' : ''}
                </span>
            </div>

            {/* Month labels */}
            <div className="relative">
                <div className="flex gap-[3px] mb-1 ml-0">
                    {weeks.map((_, wi) => {
                        const lbl = monthLabels.find(m => m.col === wi);
                        return (
                            <div key={wi} className="w-3 flex-shrink-0 text-[9px] text-gray-600 text-center">
                                {lbl?.label ?? ''}
                            </div>
                        );
                    })}
                </div>

                {/* Heatmap grid */}
                <div className="flex gap-[3px] overflow-x-auto pb-1">
                    {weeks.map((week, wi) => (
                        <div key={wi} className="flex flex-col gap-[3px] flex-shrink-0">
                            {week.map((cell, di) => (
                                <div key={di}
                                    className="w-3 h-3 rounded-sm cursor-default transition-opacity hover:opacity-80"
                                    style={{ background: getColor(cell.count) }}
                                    title={`${cell.date}: ${cell.count} submission${cell.count !== 1 ? 's' : ''}`}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-2 justify-end">
                <span className="text-[9px] text-gray-600">Less</span>
                {[0, 1, 2, 3, 4].map(v => (
                    <div key={v} className="w-3 h-3 rounded-sm" style={{ background: getColor(v) }} />
                ))}
                <span className="text-[9px] text-gray-600">More</span>
            </div>
        </div>
    );
}

// ── Reputation ring ────────────────────────────────────────────────────────
function ReputationRing({ score, size = 80 }) {
    const pct = Math.min(100, Number(score ?? 0) * 20);
    const r = 32;
    const circumference = 2 * Math.PI * r;
    const offset = circumference - (pct / 100) * circumference;
    const color = pct >= 80 ? '#10b981' : pct >= 60 ? '#6366f1' : pct >= 40 ? '#f59e0b' : '#ef4444';
    return (
        <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
            <svg className="-rotate-90" width={size} height={size} viewBox="0 0 80 80">
                <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
                <circle cx="40" cy="40" r={r} fill="none"
                    stroke={color} strokeWidth="6" strokeLinecap="round"
                    strokeDasharray={circumference} strokeDashoffset={offset} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base font-bold text-white leading-none">{(score ?? 0).toFixed(1)}</span>
                <span className="text-[8px] text-gray-500">/ 5.0</span>
            </div>
        </div>
    );
}

// ── Acceptance donut ───────────────────────────────────────────────────────
function AcceptanceDonut({ accepted, total }) {
    const rate = total > 0 ? Math.round((accepted / total) * 100) : 0;
    const data = [
        { name: 'Accepted', value: accepted, fill: '#10b981' },
        { name: 'Other',    value: Math.max(0, total - accepted), fill: 'rgba(255,255,255,0.04)' },
    ];
    return (
        <div className="flex flex-col items-center gap-2">
            <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                    <Pie data={data} cx="50%" cy="50%" innerRadius={44} outerRadius={64}
                        paddingAngle={2} dataKey="value" startAngle={90} endAngle={-270}>
                        {data.map((e, i) => <Cell key={i} fill={e.fill} stroke="transparent" />)}
                    </Pie>
                </PieChart>
            </ResponsiveContainer>
            <div className="text-center -mt-4">
                <div className="text-3xl font-bold text-emerald-400">{rate}%</div>
                <div className={`${LABEL} mt-0.5`}>Acceptance Rate</div>
                <div className="text-[10px] text-gray-600 mt-1">{accepted} accepted of {total} submitted</div>
            </div>
        </div>
    );
}

// ── Main ───────────────────────────────────────────────────────────────────
export default function ResearcherDashboard() {
    const user = useAuthStore(s => s.user);

    const { data: rStats, isLoading: statsLoading } = useQuery({
        queryKey: ['researcherStats'],
        queryFn: () => usersApi.getResearcherStats().then(r => r.data),
    });

    const { data: reportsRaw, isLoading: reportsLoading } = useQuery({
        queryKey: ['myReports100'],
        queryFn: () => reportsApi.list({ page_size: 100 }).then(r => r.data),
    });

    const { data: appsRaw } = useQuery({
        queryKey: ['myApplications'],
        queryFn: () => applicationsApi.myApplications().then(r => r.data),
    });

    const { data: walletRaw } = useQuery({
        queryKey: ['myWallet'],
        queryFn: () => walletApi.get().then(r => r.data),
    });

    const { data: recommendedRaw } = useQuery({
        queryKey: ['recommendedPrograms'],
        queryFn: () => programsApi.getRecommended().then(r => r.data),
    });

    // Normalize data
    const reports     = useMemo(() => reportsRaw?.items ?? [], [reportsRaw]);
    const applications = useMemo(() => Array.isArray(appsRaw) ? appsRaw : (appsRaw?.items ?? []), [appsRaw]);
    const recommended  = useMemo(() => Array.isArray(recommendedRaw) ? recommendedRaw : (recommendedRaw?.programs ?? recommendedRaw?.items ?? []), [recommendedRaw]);

    // Recent 5 reports for list
    const recentReports = useMemo(() => reports.slice(0, 6), [reports]);

    // Active applications (SELECTED or ACCEPTED requiring action)
    const activeApps = useMemo(() =>
        applications.filter(a => ['SELECTED', 'ACCEPTED', 'PENDING_ESCROW', 'NDA_PENDING'].includes(a.status)),
    [applications]);

    // Earnings trend: group reports by month for area chart
    const earningsTrend = useMemo(() => {
        const now = new Date();
        const months = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push({
                label: d.toLocaleDateString('en', { month: 'short' }),
                count: 0,
            });
        }
        reports.forEach(r => {
            const d = new Date(r.submitted_at || r.created_at || '');
            if (isNaN(d)) return;
            const monthsAgo = (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth();
            if (monthsAgo >= 0 && monthsAgo < 6) {
                months[5 - monthsAgo].count += 1;
            }
        });
        return months;
    }, [reports]);

    const reputation = Number(rStats?.reputation_score ?? user?.researcher?.reputation_score ?? 0);

    if (statsLoading) {
        return (
            <div className="space-y-5 pb-20">
                <div className="h-10 w-64 bg-white/5 rounded-lg animate-pulse" />
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                    {Array(5).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-32 rounded-[24px]" />)}
                </div>
                <PremiumShimmer className="h-36 rounded-[24px]" />
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <PremiumShimmer className="h-52 rounded-[24px]" />
                    <PremiumShimmer className="h-52 rounded-[24px] lg:col-span-2" />
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-5 min-w-0">

            {/* Header with reputation ring */}
            <ScrollReveal>
                <div className="flex items-center gap-5">
                    <ReputationRing score={reputation} size={72} />
                    <div>
                        <PageHeader
                            title={`Welcome back, ${user?.username ?? user?.full_name ?? 'Researcher'}`}
                            subtitle={`Reputation ${reputation.toFixed(2)} / 5.00 · ${rStats?.reports_accepted ?? 0} accepted reports`}
                        />
                    </div>
                </div>
            </ScrollReveal>

            {/* Row 1 — KPI Strip */}
            <StaggerChildren className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {[
                    { title: 'Reports Submitted', value: rStats?.reports_submitted ?? 0,              icon: Zap,         color: 'blue',    trend: 'All time' },
                    { title: 'Reports Accepted',  value: rStats?.reports_accepted  ?? 0,              icon: CheckCircle, color: 'emerald', trend: `${rStats?.reports_submitted > 0 ? Math.round((rStats.reports_accepted / rStats.reports_submitted) * 100) : 0}% rate` },
                    { title: 'Total Earnings',    value: formatMoney(rStats?.total_earnings ?? 0),    icon: DollarSign,  color: 'green',   trend: 'All time' },
                    { title: 'Active Programs',   value: rStats?.active_programs   ?? 0,              icon: Target,      color: 'indigo',  trend: 'Enrolled' },
                    { title: 'Reputation',        value: `${(reputation).toFixed(2)}`,               icon: Star,        color: 'amber',   trend: '/ 5.00' },
                ].map(p => (
                    <StaggerChildren.Item key={p.title}>
                        <PremiumStatBox {...p} />
                    </StaggerChildren.Item>
                ))}
            </StaggerChildren>

            {/* Row 2 — Activity Heatmap (full width) */}
            <ScrollReveal>
                <div className={CARD}>
                    <ActivityHeatmap reports={reports} isLoading={reportsLoading} />
                </div>
            </ScrollReveal>

            {/* Row 3 — Acceptance donut + Recent reports + Submissions trend */}
            <ScrollReveal>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                    {/* Acceptance rate donut */}
                    <div className={CARD}>
                        <div className={`${LABEL} mb-2`}>Acceptance Rate</div>
                        <AcceptanceDonut
                            accepted={rStats?.reports_accepted ?? 0}
                            total={rStats?.reports_submitted ?? 0}
                        />
                    </div>

                    {/* Recent reports list */}
                    <div className={CARD}>
                        <div className="flex items-center justify-between mb-4">
                            <div className={LABEL}>Recent Reports</div>
                            <Link to="/researcher/reports" className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
                                All <ArrowRight size={10} />
                            </Link>
                        </div>
                        {recentReports.length > 0 ? (
                            <div className="space-y-2">
                                {recentReports.map(r => (
                                    <Link key={r.report_id} to={`/researcher/reports/${r.report_id}`}
                                        className="flex items-center gap-3 p-2.5 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/[0.04] transition-colors block">
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs font-semibold text-white truncate">{r.title}</div>
                                            <div className="text-[10px] text-gray-600 mt-0.5">
                                                {(r.submitted_at || r.created_at) ? new Date(r.submitted_at || r.created_at).toLocaleDateString() : '—'}
                                            </div>
                                        </div>
                                        <StatusBadge status={r.status} />
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <EmptyState icon={Zap} title="No reports yet" description="Submit your first vulnerability report." />
                        )}
                    </div>

                    {/* Submissions trend (area chart) */}
                    <div className={CARD}>
                        <div className={`${LABEL} mb-4`}>Submissions — Last 6 Months</div>
                        <ResponsiveContainer width="100%" height={180}>
                            <AreaChart data={earningsTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="resGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.35} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} vertical={false} />
                                <XAxis dataKey="label" tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                                <Tooltip contentStyle={{ background: '#1a1b1e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, fontSize: 12, color: '#d0d6e0' }} />
                                <Area type="monotone" dataKey="count" name="Submissions"
                                    stroke="#6366f1" strokeWidth={2} fill="url(#resGrad)"
                                    dot={false} activeDot={{ r: 5, strokeWidth: 0 }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </ScrollReveal>

            {/* Row 4 — Recommended Programs with match score bars */}
            {recommended.length > 0 && (
                <ScrollReveal>
                    <div className={CARD}>
                        <div className="flex items-center justify-between mb-4">
                            <div className={LABEL}>Recommended Programs</div>
                            <Link to="/researcher/programs" className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
                                Explore all <ArrowRight size={10} />
                            </Link>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {recommended.slice(0, 6).map(p => {
                                const match = Math.round((p.match_score ?? 0) * 100);
                                const matchColor = match >= 75 ? '#10b981' : match >= 50 ? '#6366f1' : '#f59e0b';
                                return (
                                    <Link key={p.program_id} to={`/programs/${p.program_id}`}
                                        className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl hover:bg-white/[0.04] hover:border-indigo-500/20 transition-all group">
                                        <div className="text-xs font-semibold text-white group-hover:text-indigo-200 transition-colors truncate mb-2">{p.title}</div>
                                        {p.description && (
                                            <div className="text-[10px] text-gray-500 line-clamp-2 mb-3">{p.description}</div>
                                        )}
                                        <div>
                                            <div className="flex justify-between items-center mb-1">
                                                <span className={LABEL}>Match</span>
                                                <span className="text-[10px] font-bold" style={{ color: matchColor }}>{match}%</span>
                                            </div>
                                            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                                <div className="h-full rounded-full" style={{ width: `${match}%`, background: matchColor }} />
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </ScrollReveal>
            )}

            {/* Row 5 — Active Applications + Wallet balance */}
            <ScrollReveal>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                    {/* Active Applications */}
                    <div className={`${CARD} lg:col-span-2`}>
                        <div className="flex items-center justify-between mb-4">
                            <div className={LABEL}>Active Applications ({applications.length})</div>
                            <Link to="/researcher/applications" className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
                                All <ArrowRight size={10} />
                            </Link>
                        </div>
                        {applications.length > 0 ? (
                            <div className="space-y-2">
                                {applications.slice(0, 6).map(a => (
                                    <div key={a.application_id} className="flex items-center gap-3 p-3 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/[0.04] transition-colors">
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs font-semibold text-white truncate">{a.program_title}</div>
                                            <div className="text-[10px] text-gray-600 mt-0.5">
                                                Applied {a.created_at ? new Date(a.created_at).toLocaleDateString() : '—'}
                                            </div>
                                        </div>
                                        <StatusBadge status={typeof a.status === 'object' ? a.status?.value : a.status} />
                                        {activeApps.some(x => x.application_id === a.application_id) && (
                                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse flex-shrink-0" title="Action required" />
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <EmptyState icon={Target} title="No applications yet" description="Apply to bug bounty programs to get started." />
                        )}
                    </div>

                    {/* Wallet */}
                    <div className={CARD}>
                        <div className={`${LABEL} mb-4`}>Wallet</div>
                        <div className="flex flex-col items-center justify-center flex-1 py-6 gap-2">
                            <DollarSign size={28} className="text-emerald-400/50" />
                            <div className="text-3xl font-bold text-white">{formatMoney(walletRaw?.balance ?? 0)}</div>
                            <div className={`${LABEL}`}>Available Balance</div>
                            {(walletRaw?.pending_amount ?? 0) > 0 && (
                                <div className="mt-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                                    <span className="text-[10px] font-semibold text-amber-400">
                                        {formatMoney(walletRaw.pending_amount)} pending
                                    </span>
                                </div>
                            )}
                        </div>
                        <Link to="/researcher/wallet"
                            className="flex items-center justify-center gap-2 w-full p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-xs font-semibold text-indigo-400 hover:bg-indigo-500/20 transition-all">
                            Wallet & Withdrawals <ArrowRight size={13} />
                        </Link>
                    </div>
                </div>
            </ScrollReveal>
        </div>
    );
}
