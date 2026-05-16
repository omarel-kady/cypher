import { useQuery } from '@tanstack/react-query';
import { triageApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common.jsx';
import { PremiumShimmer, PremiumCard, PremiumStatBox } from '../../components/PremiumUI';
import { Link } from 'react-router-dom';
import { ScrollReveal, StaggerChildren } from '../../components/animation';
import {
    Activity, CheckCircle, Clock, Inbox, ShieldAlert, TrendingUp,
    Users, ArrowRight, BrainCircuit, Zap
} from 'lucide-react';

function ProgressBar({ label, value, total, color }) {
    const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
    return (
        <div>
            <div className="flex justify-between mb-1.5">
                <span className="text-xs text-gray-500">{label}</span>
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
            <div className="space-y-6 pb-20">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-40 rounded-[24px]" />)}
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-40 rounded-[24px]" />)}
                </div>
                <PremiumShimmer className="h-28 rounded-[32px]" />
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <PremiumShimmer className="lg:col-span-2 h-64 rounded-[32px]" />
                    <PremiumShimmer className="h-64 rounded-[32px]" />
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-6">
            <ScrollReveal>
                <PageHeader
                    title="Triage Dashboard"
                    subtitle={`Welcome back, ${stats?.full_name ?? user?.full_name ?? 'Analyst'}. Here's your current status.`}
                    actions={
                        <Link to="/triage/queue"
                            className="btn btn-primary flex items-center gap-2 text-xs">
                            <Inbox size={14} /> OPEN QUEUE
                        </Link>
                    }
                />
            </ScrollReveal>

            {/* Identity strip */}
            <ScrollReveal>
                <div className="flex items-center gap-5 p-6 rounded-[32px] border border-white/5 bg-[#111214]">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center font-semibold text-2xl shrink-0 bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
                        {(stats?.full_name ?? user?.full_name ?? '?').charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="text-white font-semibold text-base tracking-tight truncate">{stats?.full_name ?? user?.full_name}</div>
                        <div className="text-xs text-gray-500 mt-1">
                            @{stats?.username ?? user?.username} · {stats?.staff_type ?? 'TRIAGE'}
                        </div>
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-emerald-800/40 bg-emerald-900/20 shrink-0">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="text-emerald-400 text-xs font-semibold uppercase tracking-widest">ACTIVE</span>
                    </div>
                </div>
            </ScrollReveal>

            {/* Stat cards */}
            {!statsError && stats && (
                <StaggerChildren className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    <StaggerChildren.Item><PremiumStatBox title="Current Load" value={stats.current_load} icon={Activity} color="amber" trend="Active reports" onClick={() => { window.location.href = '/triage/queue'; }} /></StaggerChildren.Item>
                    <StaggerChildren.Item><PremiumStatBox title="Pending" value={stats.pending} icon={Clock} color="sky" trend="Awaiting action" onClick={() => { window.location.href = '/triage/queue'; }} /></StaggerChildren.Item>
                    <StaggerChildren.Item><PremiumStatBox title="Resolved" value={stats.resolved} icon={CheckCircle} color="emerald" trend="Terminal decisions" /></StaggerChildren.Item>
                    <StaggerChildren.Item><PremiumStatBox title="Total Assigned" value={stats.total_assigned} icon={Inbox} color="indigo" trend="All time" /></StaggerChildren.Item>
                </StaggerChildren>
            )}

            {/* Platform-wide triage stats */}
            {dashStats && (
                <StaggerChildren className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    <StaggerChildren.Item><PremiumStatBox title="Queue Depth" value={dashStats.queue_depth ?? '—'} icon={Inbox} color="indigo" trend="Platform-wide" /></StaggerChildren.Item>
                    <StaggerChildren.Item><PremiumStatBox title="Resolved Today" value={dashStats.resolved_today ?? '—'} icon={CheckCircle} color="emerald" trend="Last 24h" /></StaggerChildren.Item>
                    <StaggerChildren.Item><PremiumStatBox title="Resolved This Week" value={dashStats.resolved_this_week ?? '—'} icon={TrendingUp} color="sky" trend="Last 7 days" /></StaggerChildren.Item>
                    <StaggerChildren.Item><PremiumStatBox title="Avg Resolution" value={dashStats.avg_resolution_hours != null ? `${dashStats.avg_resolution_hours.toFixed(1)}h` : '—'} icon={Zap} color="amber" trend="Per report" /></StaggerChildren.Item>
                </StaggerChildren>
            )}

            <ScrollReveal>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent queue items */}
                <PremiumCard title="Recent Reports" icon={ShieldAlert} className="lg:col-span-2"
                    actions={<Link to="/triage/queue" className="text-xs text-indigo-400 hover:text-white transition-colors">VIEW ALL</Link>}>
                    {recentReports.length === 0 ? (
                        <div className="py-16 text-center opacity-10">
                            <ShieldAlert size={40} className="mx-auto mb-4" />
                            <div className="text-xs font-semibold uppercase tracking-widest">Queue is clear</div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {recentReports.map(r => (
                                <Link key={r.report_id} to={`/triage/reports/${r.report_id}`}
                                    className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-[24px] hover:bg-white/[0.04] hover:border-indigo-500/20 transition-all group gap-4">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse shrink-0" />
                                        <div className="min-w-0">
                                            <div className="text-white text-xs font-semibold truncate group-hover:text-indigo-400 transition-colors">
                                                {r.title}
                                            </div>
                                            <div className="text-xs text-gray-500 mt-0.5">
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
                            <span className="text-xs text-gray-500">All-time reviewed</span>
                            <span className="text-2xl font-semibold text-white">{stats.total_reviewed}</span>
                        </div>
                    </PremiumCard>
                )}
            </div>
            </ScrollReveal>

            {/* Quick action links */}
            <ScrollReveal>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                        { to: '/triage/queue', icon: Inbox, label: 'Report Queue', sub: 'Review incoming reports', accent: 'indigo' },
                        { to: '/triage/team', icon: Users, label: 'Team Load', sub: 'Workload distribution', accent: 'sky' },
                        { to: '/triage/ai-logs', icon: BrainCircuit, label: 'AI Logs', sub: 'AI verification status', accent: 'emerald' },
                    ].map(({ to, icon: Icon, label, sub, accent }) => (
                        <Link key={to} to={to}
                            className="flex items-center justify-between p-6 bg-white/[0.02] border border-white/5 rounded-[24px] hover:bg-white/[0.04] hover:border-indigo-500/20 transition-all group">
                            <div className="flex items-center gap-4">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${accent === 'emerald' ? 'bg-emerald-500/10 text-emerald-400' : accent === 'sky' ? 'bg-sky-500/10 text-sky-400' : 'bg-indigo-500/10 text-indigo-400'}`}>
                                    <Icon size={16} />
                                </div>
                                <div>
                                    <div className="text-white text-xs font-semibold">{label}</div>
                                    <div className="text-xs text-gray-500 mt-0.5">{sub}</div>
                                </div>
                            </div>
                            <ArrowRight size={16} className="text-gray-700 group-hover:text-white group-hover:translate-x-1 transition-all" />
                        </Link>
                    ))}
                </div>
            </ScrollReveal>
        </div>
    );
}
