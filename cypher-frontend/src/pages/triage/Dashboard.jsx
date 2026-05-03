import { useQuery } from '@tanstack/react-query';
import { triageApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common.jsx';
import { PremiumShimmer, PremiumCard } from '../../components/PremiumUI';
import { Link } from 'react-router-dom';
import {
    Activity, CheckCircle, Clock, Inbox, ShieldAlert, TrendingUp,
    Users, ArrowRight, BrainCircuit, Zap
} from 'lucide-react';

function StatCard({ label, value, icon: Icon, color = 'indigo', sub, to }) {
    const palette = {
        indigo:  { bg: 'rgba(99,102,241,0.08)',  border: 'rgba(99,102,241,0.2)',  text: '#818cf8' },
        emerald: { bg: 'rgba(16,185,129,0.08)',  border: 'rgba(16,185,129,0.2)', text: '#34d399' },
        amber:   { bg: 'rgba(245,158,11,0.08)',  border: 'rgba(245,158,11,0.2)', text: '#fbbf24' },
        red:     { bg: 'rgba(239,68,68,0.08)',   border: 'rgba(239,68,68,0.2)',  text: '#f87171' },
        blue:    { bg: 'rgba(59,130,246,0.08)',  border: 'rgba(59,130,246,0.2)', text: '#60a5fa' },
    };
    const c = palette[color];
    const inner = (
        <div className="p-6 rounded-[32px] border group hover:opacity-90 transition-opacity"
            style={{ background: c.bg, borderColor: c.border }}>
            <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: c.text }}>{label}</span>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ background: c.bg, border: `1px solid ${c.border}` }}>
                    <Icon size={16} style={{ color: c.text }} />
                </div>
            </div>
            <div className="text-3xl font-semibold text-white mb-1">{value ?? '—'}</div>
            {sub && <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest">{sub}</div>}
            {to && <ArrowRight size={12} className="mt-3 opacity-30 group-hover:opacity-70 transition-opacity" style={{ color: c.text }} />}
        </div>
    );
    return to ? <Link to={to}>{inner}</Link> : inner;
}

function ProgressBar({ label, value, total, color }) {
    const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
    return (
        <div>
            <div className="flex justify-between mb-1.5">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">{label}</span>
                <span className="text-xs font-semibold text-white tabular-nums">{value}</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: color }} />
            </div>
        </div>
    );
}

export default function TriageDashboard() {
    const { user } = useAuthStore();

    const { data: stats, isLoading: statsLoading, isError: statsError } = useQuery({
        queryKey: ['triageMyStats'],
        queryFn: () => triageApi.getMyStats().then(r => r.data),
        retry: false,
    });

    const { data: dashStats } = useQuery({
        queryKey: ['triageDashStats'],
        queryFn: () => triageApi.getDashboardStats().then(r => r.data),
        staleTime: 30_000,
    });

    const { data: queueData, isLoading: queueLoading } = useQuery({
        queryKey: ['triageQueue', { page: 1, page_size: 5, my_queue: false }],
        queryFn: () => triageApi.getQueue({ page: 1, page_size: 5 }).then(r => r.data),
        retry: false,
    });

    const recentReports = queueData?.items || [];

    if (statsLoading || queueLoading) {
        return (
            <div className="space-y-10">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-36 rounded-[32px]" />)}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <PremiumShimmer className="lg:col-span-2 h-64 rounded-[40px]" />
                    <PremiumShimmer className="h-64 rounded-[40px]" />
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10">
            <PageHeader
                title="Triage Dashboard"
                subtitle={`Welcome back, ${stats?.full_name ?? user?.full_name ?? 'Analyst'}. Here's your current status.`}
                actions={
                    <Link to="/triage/queue"
                        className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[24px] font-semibold text-xs transition-all shadow-xl shadow-indigo-600/20">
                        <Inbox size={14} /> OPEN QUEUE
                    </Link>
                }
            />

            {/* Identity strip */}
            <div className="flex items-center gap-5 p-5 rounded-[28px] border border-white/5 bg-white/[0.02]">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-semibold text-xl shrink-0"
                    style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', color: '#818cf8' }}>
                    {(stats?.full_name ?? user?.full_name ?? '?').charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="text-white font-semibold text-sm tracking-tight truncate">{stats?.full_name ?? user?.full_name}</div>
                    <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest">
                        @{stats?.username ?? user?.username} · {stats?.staff_type ?? 'TRIAGE'}
                    </div>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-emerald-800/40 bg-emerald-900/20 shrink-0">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-emerald-400 text-xs font-semibold uppercase tracking-widest">ACTIVE</span>
                </div>
            </div>

            {/* Stat cards */}
            {!statsError && stats && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard label="Current Load"    value={stats.current_load}    icon={Activity}     color="amber"   sub="Active reports"      to="/triage/queue" />
                    <StatCard label="Pending"          value={stats.pending}         icon={Clock}        color="blue"    sub="Awaiting action"     to="/triage/queue" />
                    <StatCard label="Resolved"         value={stats.resolved}        icon={CheckCircle}  color="emerald" sub="Terminal decisions" />
                    <StatCard label="Total Assigned"   value={stats.total_assigned}  icon={Inbox}        color="indigo"  sub="All time" />
                </div>
            )}

            {/* Platform-wide triage stats */}
            {dashStats && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard label="Queue Depth"        value={dashStats.queue_depth ?? '—'}                                              icon={Inbox}       color="indigo"  sub="Platform-wide" />
                    <StatCard label="Resolved Today"     value={dashStats.resolved_today ?? '—'}                                          icon={CheckCircle} color="emerald" sub="Last 24h" />
                    <StatCard label="Resolved This Week" value={dashStats.resolved_this_week ?? '—'}                                      icon={TrendingUp}  color="blue"    sub="Last 7 days" />
                    <StatCard label="Avg Resolution"     value={dashStats.avg_resolution_hours != null ? dashStats.avg_resolution_hours.toFixed(1) + 'h' : '—'} icon={Zap} color="amber" sub="Per report" />
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent queue items */}
                <PremiumCard title="Recent Reports" icon={ShieldAlert} className="lg:col-span-2"
                    actions={<Link to="/triage/queue" className="text-xs font-semibold text-indigo-400 tracking-widest hover:text-white transition-colors">VIEW ALL</Link>}>
                    {recentReports.length === 0 ? (
                        <div className="py-16 text-center opacity-10">
                            <ShieldAlert size={40} className="mx-auto mb-4" />
                            <div className="text-xs font-semibold uppercase tracking-widest">Queue is clear</div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {recentReports.map(r => (
                                <Link key={r.report_id} to={`/triage/reports/${r.report_id}`}
                                    className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-2xl hover:bg-white/[0.04] transition-all group gap-4">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse shrink-0" />
                                        <div className="min-w-0">
                                            <div className="text-white text-xs font-semibold truncate uppercase tracking-tight group-hover:text-indigo-400 transition-colors">
                                                {r.title}
                                            </div>
                                            <div className="text-xs text-gray-600 font-semibold uppercase tracking-widest mt-0.5">
                                                {new Date(r.submitted_at || r.created_at).toLocaleDateString()} · {r.program_title || 'Unknown Program'}
                                            </div>
                                        </div>
                                    </div>
                                    <StatusBadge status={r.status} size="sm" />
                                </Link>
                            ))}
                        </div>
                    )}
                </PremiumCard>

                {/* Throughput breakdown */}
                {!statsError && stats && (
                    <PremiumCard title="Throughput" icon={TrendingUp}>
                        <div className="space-y-5">
                            <ProgressBar label="Resolved"     value={stats.resolved}       total={stats.total_assigned} color="#10b981" />
                            <ProgressBar label="Pending"      value={stats.pending}        total={stats.total_assigned} color="#3b82f6" />
                            <ProgressBar label="Active Load"  value={stats.current_load}   total={stats.total_assigned} color="#f59e0b" />
                        </div>
                        <div className="mt-8 pt-5 border-t border-white/5 flex items-center justify-between">
                            <span className="text-xs font-semibold text-gray-600 uppercase tracking-widest">All-time reviewed</span>
                            <span className="text-2xl font-semibold text-white">{stats.total_reviewed}</span>
                        </div>
                    </PremiumCard>
                )}
            </div>

            {/* Quick action links */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                    { to: '/triage/queue',       icon: Inbox,        label: 'Report Queue',    sub: 'Review incoming reports',     color: 'indigo' },
                    { to: '/triage/team',         icon: Users,        label: 'Team Load',       sub: 'Workload distribution',       color: 'blue' },
                    { to: '/triage/ai-logs',      icon: BrainCircuit, label: 'AI Logs',         sub: 'AI verification status',      color: 'emerald' },
                ].map(({ to, icon: Icon, label, sub, color }) => (
                    <Link key={to} to={to}
                        className={`flex items-center justify-between p-6 bg-white/[0.02] border border-white/5 rounded-[28px] hover:border-${color}-500/30 hover:bg-white/[0.04] transition-all group`}>
                        <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-xl bg-${color}-500/10 flex items-center justify-center text-${color}-400 group-hover:scale-110 transition-transform`}>
                                <Icon size={16} />
                            </div>
                            <div>
                                <div className="text-white text-xs font-semibold uppercase tracking-tight">{label}</div>
                                <div className="text-xs text-gray-600 font-semibold uppercase tracking-widest mt-0.5">{sub}</div>
                            </div>
                        </div>
                        <ArrowRight size={16} className="text-gray-700 group-hover:text-white group-hover:translate-x-1 transition-all" />
                    </Link>
                ))}
            </div>
        </div>
    );
}
