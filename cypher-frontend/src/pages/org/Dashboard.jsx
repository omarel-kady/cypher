import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
    AreaChart, Area, PieChart, Pie, Cell,
    ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import {
    Globe, Users, Zap, DollarSign, CheckCircle,
    ArrowRight, TrendingUp, Star,
} from 'lucide-react';
import { orgsApi, applicationsApi, programsApi, reportsApi, usersApi } from '../../api';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common.jsx';
import { PremiumCard, PremiumShimmer, PremiumStatBox } from '../../components/PremiumUI';
import { ScrollReveal, StaggerChildren } from '../../components/animation';
import { formatMoney } from '../../utils/money';

// ── Design tokens ──────────────────────────────────────────────────────────
const CARD = 'bg-[#111214] border border-white/5 rounded-[32px] p-6';
const LABEL = 'text-xs font-semibold uppercase tracking-widest text-gray-500';
const GRID_COLOR = 'rgba(255,255,255,0.05)';
const AXIS_COLOR = 'rgba(255,255,255,0.25)';

const SEVERITY_COLORS = {
    CRITICAL: '#ef4444', HIGH: '#f97316', MEDIUM: '#f59e0b', LOW: '#3b82f6', NONE: '#6b7280',
};
const STATUS_COLORS = {
    SUBMITTED: '#6366f1', IN_REVIEW: '#3b82f6', ACCEPTED: '#10b981',
    REJECTED: '#ef4444', RESOLVED: '#8b5cf6', NEEDS_INFO: '#f59e0b',
    SELECTED: '#06b6d4', PENDING_ESCROW: '#f59e0b',
};

// ── Tooltip ────────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-[#1a1b1e] border border-white/10 rounded-xl px-3 py-2.5 shadow-2xl">
            <p className="text-xs text-gray-400 mb-1">{label}</p>
            {payload.map((p, i) => (
                <p key={i} className="text-xs font-semibold" style={{ color: p.color || p.fill }}>
                    {p.name}: {p.value}
                </p>
            ))}
        </div>
    );
}

// ── Benchmark grade card ───────────────────────────────────────────────────
function BenchmarkCard({ benchmark }) {
    const grade = benchmark?.grade ?? null;
    const score = Number(benchmark?.overall_score ?? 0);
    const gradeColor = { A: '#10b981', B: '#3b82f6', C: '#f59e0b', D: '#ef4444' }[grade] ?? '#6b7280';
    const circumference = 2 * Math.PI * 40;
    const offset = circumference - ((grade ? score / 100 : 0)) * circumference;

    return (
        <PremiumCard title="Security Benchmark" icon={Globe} className="flex flex-col items-center gap-4">
            <div className="relative w-28 h-28">
                <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                    <circle cx="50" cy="50" r="40" fill="none"
                        stroke={gradeColor} strokeWidth="8" strokeLinecap="round"
                        strokeDasharray={circumference} strokeDashoffset={offset} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    {grade
                        ? <><span className="text-4xl font-black" style={{ color: gradeColor }}>{grade}</span>
                            <span className="text-[10px] text-gray-500">{Math.round(score)}/100</span></>
                        : <span className="text-xs text-gray-600">Not yet</span>
                    }
                </div>
            </div>
            {benchmark?.computed_at && (
                <div className="text-[10px] text-gray-600">
                    Computed {new Date(benchmark.computed_at).toLocaleDateString()}
                </div>
            )}
        </PremiumCard>
    );
}

// ── Reputation arc ─────────────────────────────────────────────────────────
function ReputationCard({ score }) {
    const num = Number(score ?? 0);
    const pct = Math.min(100, num * 20);
    const circumference = 2 * Math.PI * 40;
    const offset = circumference - (pct / 100) * circumference;
    const color = pct >= 80 ? '#10b981' : pct >= 60 ? '#6366f1' : pct >= 40 ? '#f59e0b' : '#ef4444';

    return (
        <PremiumCard title="Org Reputation" icon={Star} className="flex flex-col items-center gap-4">
            <div className="relative w-28 h-28">
                <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                    <circle cx="50" cy="50" r="40" fill="none"
                        stroke={color} strokeWidth="8" strokeLinecap="round"
                        strokeDasharray={circumference} strokeDashoffset={offset} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <Star size={14} className="mb-1" style={{ color }} />
                    <span className="text-2xl font-bold text-white">{num.toFixed(1)}</span>
                    <span className="text-[10px] text-gray-500">/ 5.0</span>
                </div>
            </div>
            <div className="text-[10px] text-gray-600">Based on resolution quality</div>
        </PremiumCard>
    );
}

// ── Team member row ────────────────────────────────────────────────────────
function MemberRow({ member, index }) {
    const name = member.full_name || member.email || '?';
    const initials = name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const colors = ['bg-indigo-500', 'bg-emerald-500', 'bg-blue-500', 'bg-purple-500', 'bg-amber-500'];
    return (
        <div className="flex items-center gap-3 p-4 bg-white/[0.02] border border-white/5 rounded-[24px] hover:bg-white/[0.04] hover:border-indigo-500/20 transition-all">
            <div className={`w-8 h-8 rounded-xl ${colors[index % colors.length]} flex items-center justify-center text-xs font-bold text-white flex-shrink-0`}>
                {initials}
            </div>
            <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-white truncate">{member.full_name || '—'}</div>
                <div className="text-[10px] text-gray-600 truncate">{member.email}</div>
            </div>
            <span className="text-[10px] text-gray-600 bg-white/5 px-2 py-0.5 rounded-lg flex-shrink-0 capitalize">
                {(member.user_type ?? 'member').replace(/_/g, ' ').toLowerCase()}
            </span>
        </div>
    );
}

// ── Main ───────────────────────────────────────────────────────────────────
export default function OrgDashboard() {
    const { data: currentUser, isLoading: isUserLoading } = useQuery({
        queryKey: ['me', 'org-dashboard'],
        queryFn: () => usersApi.getMe().then(r => r.data),
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        retry: false,
    });

    const { data: org } = useQuery({
        queryKey: ['myOrg', currentUser?.user_id],
        queryFn: () => orgsApi.getMy().then(r => r.data),
        enabled: !!currentUser && currentUser.user_type === 'ORG_MEMBER',
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        retry: false,
    });
    const orgId = org?.organization_id;

    const { data: stats, isLoading: statsLoading } = useQuery({
        queryKey: ['orgStats', currentUser?.user_id, orgId],
        queryFn: () => orgsApi.getStats().then(r => r.data),
        enabled: !!orgId,
        refetchInterval: 60000,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        retry: false,
    });

    const { data: detailedStats } = useQuery({
        queryKey: ['orgDetailedStats', orgId],
        queryFn: () => orgsApi.getDashboardStats(orgId).then(r => r.data),
        enabled: !!orgId,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        retry: false,
    });

    const { data: benchmark } = useQuery({
        queryKey: ['orgBenchmark', orgId],
        queryFn: () => orgsApi.getBenchmark(orgId).then(r => r.data),
        enabled: !!orgId,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        retry: false,
    });

    const { data: membersRaw } = useQuery({
        queryKey: ['orgMembers', orgId],
        queryFn: () => orgsApi.getMembers(orgId).then(r => r.data),
        enabled: !!orgId,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        retry: false,
    });

    const { data: appsRaw } = useQuery({
        queryKey: ['orgAppsAll', orgId],
        queryFn: () => applicationsApi.listAllForOrg().then(r => r.data),
        enabled: !!orgId,
        staleTime: 0,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        refetchInterval: 15000,
    });

    const { data: programsRaw } = useQuery({
        queryKey: ['orgPrograms', orgId],
        queryFn: () => programsApi.list({ page_size: 100 }).then(r => r.data),
        enabled: !!orgId,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        retry: false,
    });

    const { data: reportsRaw } = useQuery({
        queryKey: ['orgReports', orgId, 'dashboard'],
        queryFn: () => reportsApi.list({ page: 1, page_size: 100 }).then(r => r.data),
        enabled: !!orgId,
        staleTime: 0,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        retry: false,
    });

    const members       = useMemo(() => Array.isArray(membersRaw) ? membersRaw : (membersRaw?.items ?? []), [membersRaw]);
    const apps          = useMemo(() => Array.isArray(appsRaw)    ? appsRaw    : (appsRaw?.items    ?? []), [appsRaw]);
    const reports       = useMemo(() => Array.isArray(reportsRaw) ? reportsRaw : (reportsRaw?.items ?? []), [reportsRaw]);
    const recentReports = useMemo(() => {
        if (reports.length > 0) {
            return [...reports]
                .filter((r) => r?.submitted_at)
                .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime())
                .slice(0, 5);
        }
        return stats?.recent_reports ?? [];
    }, [reports, stats]);


    // 14-day report trend
    const reportTrend = useMemo(() => {
        const map = {};
        recentReports.forEach(r => {
            const d = (r.submitted_at ?? '').split('T')[0];
            if (d) map[d] = (map[d] || 0) + 1;
        });
        const result = [];
        for (let i = 13; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const iso = d.toISOString().split('T')[0];
            result.push({ date: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }), count: map[iso] ?? 0 });
        }
        return result;
    }, [recentReports]);

    // Application status donut data
    const appStatusData = useMemo(() => {
        const map = {};
        apps.forEach(a => {
            const s = typeof a.status === 'object' ? a.status?.value : a.status;
            if (s) map[s] = (map[s] || 0) + 1;
        });
        return Object.entries(map)
            .map(([name, value]) => ({ name, value, fill: STATUS_COLORS[name] ?? '#6b7280' }))
            .sort((a, b) => b.value - a.value);
    }, [apps]);

    // Build app counts per program_id from applications data
    const appCountsByProgram = useMemo(() => {
        const map = {};
        apps.forEach(a => {
            const key = a.program_id;
            if (!key) return;
            if (!map[key]) map[key] = { total: 0, active: 0 };
            map[key].total += 1;
            const s = typeof a.status === 'object' ? a.status?.value : a.status;
            if (['ACCEPTED', 'SELECTED', 'PENDING_ESCROW'].includes(s)) map[key].active += 1;
        });
        return map;
    }, [apps]);

    // All org programs from programsApi, enriched with application counts
    const programSummary = useMemo(() => {
        const list = Array.isArray(programsRaw) ? programsRaw : (programsRaw?.items ?? []);
        return list.map(p => ({
            program_id: p.program_id,
            title: p.title,
            status: p.status,
            total:  appCountsByProgram[p.program_id]?.total  ?? 0,
            active: appCountsByProgram[p.program_id]?.active ?? 0,
        }));
    }, [programsRaw, appCountsByProgram]);

    if (isUserLoading || statsLoading) {
        return (
            <div className="space-y-5 pb-20">
                <div className="h-10 w-64 bg-white/5 rounded-lg animate-pulse" />
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {Array(6).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-[68px] rounded-[20px]" />)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-52 rounded-[24px]" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-5 min-w-0">
            <ScrollReveal>
                <PageHeader
                    title={org?.name ?? 'Dashboard'}
                    subtitle={[org?.industry, org?.country, org?.verified_status === 'VERIFIED' ? '✓ Verified' : 'Pending verification'].filter(Boolean).join(' · ')}
                />
            </ScrollReveal>

            {/* Row 1 — KPI Strip */}
            <StaggerChildren className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                <StaggerChildren.Item><PremiumStatBox title="Active Programs" value={stats?.active_programs ?? 0} icon={Globe} color="emerald" trend="Running now" /></StaggerChildren.Item>
                <StaggerChildren.Item><PremiumStatBox title="Open Reports" value={stats?.open_reports ?? 0} icon={Zap} color="sky" trend="Awaiting review" /></StaggerChildren.Item>
                <StaggerChildren.Item><PremiumStatBox title="Resolved" value={detailedStats?.resolved_reports ?? 0} icon={CheckCircle} color="indigo" trend="All time" /></StaggerChildren.Item>
                <StaggerChildren.Item><PremiumStatBox title="Total Payouts" value={formatMoney(stats?.total_payouts ?? 0)} icon={DollarSign} color="emerald" trend="All time" /></StaggerChildren.Item>
                <StaggerChildren.Item><PremiumStatBox title="Team Members" value={members.length} icon={Users} color="purple" trend="Your team" /></StaggerChildren.Item>
                <StaggerChildren.Item><PremiumStatBox title="Active Researchers" value={stats?.active_researchers ?? 0} icon={TrendingUp} color="amber" trend="Engaged now" /></StaggerChildren.Item>
            </StaggerChildren>

            {/* Row 2 — Benchmark + Reputation + Resolution */}
            <ScrollReveal>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <BenchmarkCard benchmark={benchmark} />
                    <ReputationCard score={org?.reputation_score} />
                    <PremiumCard title="Resolution Performance" icon={CheckCircle} className="flex flex-col gap-4">
                        <div className="flex flex-col gap-3 flex-1 justify-center">
                            <div className="p-4 bg-white/[0.02] border border-white/5 rounded-[24px] text-center">
                                <div className="text-3xl font-bold text-white">{detailedStats?.avg_resolution_days?.toFixed(1) ?? '—'}</div>
                                <div className={`${LABEL} mt-1`}>Avg. Resolution Days</div>
                            </div>
                            <div className="p-4 bg-white/[0.02] border border-white/5 rounded-[24px] text-center">
                                <div className="text-3xl font-bold text-emerald-400">{detailedStats?.resolved_reports ?? 0}</div>
                                <div className={`${LABEL} mt-1`}>Reports Resolved</div>
                            </div>
                        </div>
                    </PremiumCard>
                </div>
            </ScrollReveal>

            {/* Row 3 — Report Activity chart + Application status donut */}
            <ScrollReveal>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <PremiumCard title="Report Activity" icon={TrendingUp} className="lg:col-span-2" actions={<span className="text-[10px] text-gray-500 uppercase tracking-widest">Last 14 Days</span>}>
                        <ResponsiveContainer width="100%" height={200}>
                            <AreaChart data={reportTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="orgGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} vertical={false} />
                                <XAxis dataKey="date" tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                                <YAxis tick={{ fill: AXIS_COLOR, fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                                <Tooltip content={<ChartTooltip />} />
                                <Area type="monotone" dataKey="count" name="Reports"
                                    stroke="#6366f1" strokeWidth={2} fill="url(#orgGrad)"
                                    dot={false} activeDot={{ r: 5, strokeWidth: 0 }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </PremiumCard>

                    <PremiumCard title="Application Status Mix" icon={Users}>
                        {appStatusData.length > 0 ? (
                            <div className="flex flex-col items-center gap-3">
                                <ResponsiveContainer width="100%" height={140}>
                                    <PieChart>
                                        <Pie data={appStatusData} cx="50%" cy="50%" innerRadius={44} outerRadius={64}
                                            paddingAngle={3} dataKey="value" startAngle={90} endAngle={-270}>
                                            {appStatusData.map((e, i) => <Cell key={i} fill={e.fill} stroke="transparent" />)}
                                        </Pie>
                                        <Tooltip contentStyle={{ background: '#1a1b1e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, fontSize: 12, color: '#d0d6e0' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="space-y-1.5 w-full">
                                    {appStatusData.slice(0, 4).map(s => (
                                        <div key={s.name} className="flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: s.fill }} />
                                            <span className="text-[10px] text-gray-400 flex-1 truncate">{s.name.replace(/_/g, ' ')}</span>
                                            <span className="text-[10px] font-bold text-white">{s.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-40 text-xs text-gray-600">No applications yet</div>
                        )}
                    </PremiumCard>
                </div>
            </ScrollReveal>

            {/* Row 4 — Recent Reports + Team Members */}
            <ScrollReveal>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                    <PremiumCard title="Recent Reports" icon={Zap} actions={<Link to="/org/reports" className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
                                All <ArrowRight size={10} />
                            </Link>}>
                        {recentReports.length > 0 ? (
                            <div className="space-y-2">
                                {recentReports.slice(0, 5).map(r => {
                                    const bugs = r.bugs ?? [];
                                    const sevMap = bugs.reduce((acc, b) => {
                                        const s = b.final_severity || b.reported_severity;
                                        if (s) acc[s] = (acc[s] || 0) + 1;
                                        return acc;
                                    }, {});
                                        return (
                                        <div key={r.report_id} className="flex items-center gap-3 p-4 bg-white/[0.02] border border-white/5 rounded-[24px] hover:bg-white/[0.04] hover:border-indigo-500/20 transition-all">
                                            <div className="flex-1 min-w-0">
                                                <div className="text-xs font-semibold text-white truncate">{r.title}</div>
                                                <div className="text-[10px] text-gray-600 mt-0.5">
                                                    {r.submitted_at ? new Date(r.submitted_at).toLocaleDateString() : '—'}
                                                    {' · '}{r.total_bugs_submitted ?? bugs.length} bug{(r.total_bugs_submitted ?? bugs.length) !== 1 ? 's' : ''}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1 flex-shrink-0">
                                                {Object.entries(sevMap).map(([sev, count]) => (
                                                    <span key={sev} className="text-[9px] font-bold px-1.5 py-0.5 rounded"
                                                        style={{ color: SEVERITY_COLORS[sev], background: SEVERITY_COLORS[sev] + '22' }}>
                                                        {count}{sev[0]}
                                                    </span>
                                                ))}
                                                <StatusBadge status={r.status} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="py-10 text-center text-xs text-gray-600">No reports yet</div>
                        )}
                    </PremiumCard>

                    <PremiumCard title={`Team (${members.length} members)`} icon={Users} actions={<Link to="/org/team" className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
                                Manage <ArrowRight size={10} />
                            </Link>}>
                        {members.length > 0 ? (
                            <div className="space-y-2">
                                {members.slice(0, 6).map((m, i) => <MemberRow key={m.user_id ?? i} member={m} index={i} />)}
                            </div>
                        ) : (
                            <EmptyState icon={Users} title="No team members yet" description="Invite your team to collaborate." />
                        )}
                    </PremiumCard>
                </div>
            </ScrollReveal>

            {/* Row 5 — Programs with researcher counts */}
            {programSummary.length > 0 && (
                <ScrollReveal>
                    <PremiumCard title={`Programs (${programSummary.length})`} icon={Globe} actions={<Link to="/org/programs" className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
                                All <ArrowRight size={10} />
                            </Link>}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {programSummary.map(p => (
                                <Link key={p.program_id ?? p.title} to={p.program_id ? `/programs/${p.program_id}` : '/org/programs'}
                                    className="p-4 bg-white/[0.02] border border-white/5 rounded-[24px] hover:bg-white/[0.04] hover:border-indigo-500/20 transition-all group">
                                    <div className="text-xs font-semibold text-white truncate group-hover:text-indigo-200 transition-colors mb-3">{p.title}</div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-1.5">
                                            <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${p.active > 0 ? 'bg-emerald-400' : 'bg-gray-600'}`} />
                                            <span className="text-[10px] font-semibold text-gray-400">
                                                {p.active} active researcher{p.active !== 1 ? 's' : ''}
                                            </span>
                                        </div>
                                        <span className="text-[10px] text-gray-600">{p.total} application{p.total !== 1 ? 's' : ''}</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </PremiumCard>
                </ScrollReveal>
            )}
        </div>
    );
}
