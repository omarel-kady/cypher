import { useQuery } from '@tanstack/react-query';
import { triageApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { PageHeader, EmptyState } from '../../components/common.jsx';
import { PremiumShimmer } from '../../components/PremiumUI';
import { TrendingUp, CheckCircle, Clock, Inbox, ShieldAlert, Activity, Home, LayoutGrid, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

function StatCard({ label, value, icon: Icon, color = 'indigo', sub }) {
    const colors = {
        indigo:  { bg: 'rgba(99,102,241,0.08)',  border: 'rgba(99,102,241,0.2)',  text: '#818cf8' },
        emerald: { bg: 'rgba(16,185,129,0.08)',  border: 'rgba(16,185,129,0.2)', text: '#34d399' },
        amber:   { bg: 'rgba(245,158,11,0.08)',  border: 'rgba(245,158,11,0.2)', text: '#fbbf24' },
        red:     { bg: 'rgba(239,68,68,0.08)',   border: 'rgba(239,68,68,0.2)',  text: '#f87171' },
        blue:    { bg: 'rgba(59,130,246,0.08)',  border: 'rgba(59,130,246,0.2)', text: '#60a5fa' },
    };
    const c = colors[color];
    return (
        <div className="p-6 rounded-[32px] border" style={{ background: c.bg, borderColor: c.border }}>
            <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: c.text }}>{label}</span>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
                    <Icon size={16} style={{ color: c.text }} />
                </div>
            </div>
            <div className="text-3xl font-semibold text-white mb-1">{value ?? '—'}</div>
            {sub && <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest">{sub}</div>}
        </div>
    );
}

function ProgressRing({ pct = 0, size = 100, stroke = 8, color = '#6366f1' }) {
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    const offset = circ - (pct / 100) * circ;
    return (
        <svg width={size} height={size} className="-rotate-90">
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={stroke} />
            <circle
                cx={size / 2} cy={size / 2} r={r}
                fill="none" stroke={color} strokeWidth={stroke}
                strokeDasharray={circ} strokeDashoffset={offset}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.8s ease' }}
            />
        </svg>
    );
}

export default function MyPerformance() {
    const { user } = useAuthStore();

    const { data: stats, isLoading, isError } = useQuery({
        queryKey: ['triageMyStats'],
        queryFn: () => triageApi.getMyStats().then(r => r.data),
        retry: false,
    });

    if (isLoading) {
        return (
            <div className="space-y-10">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-36 rounded-[32px]" />)}
                </div>
                <PremiumShimmer className="h-64 rounded-[48px]" />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="pb-20">
                <PageHeader title="My Performance" subtitle="Personal triage metrics and resolution history." />
                <EmptyState icon={ShieldAlert} title="Stats Unavailable" description="Could not load your performance data. You may not have a staff record yet." />
            </div>
        );
    }

    const completionRate = stats.total_assigned > 0
        ? Math.round((stats.resolved / stats.total_assigned) * 100)
        : 0;

    return (
        <div className="pb-20 space-y-10">
            <PageHeader
                title="My Performance"
                subtitle={`Analyst dashboard for ${stats.full_name ?? user?.full_name ?? 'you'}. Track your triage throughput and resolution metrics.`}
            />

            {/* Quick action links */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                    { to: '/triage/dashboard',  icon: Home,        label: 'Dashboard',    sub: 'Overview & analytics',       color: 'indigo' },
                    { to: '/triage/team',       icon: LayoutGrid,  label: 'Team Load',    sub: 'Workload distribution',      color: 'blue' },
                    { to: '/triage/queue',      icon: ArrowRight,  label: 'Report Queue', sub: 'Review incoming reports',    color: 'emerald' },
                ].map(({ to, icon: Icon, label, sub, color }) => (
                    <Link key={to} to={to}
                        className={`flex items-center justify-between p-5 bg-white/[0.02] border border-white/5 rounded-[28px] hover:border-${color}-500/30 hover:bg-white/[0.04] transition-all group`}>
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

            {/* Identity strip */}
            <div className="flex items-center gap-5 p-6 rounded-[32px] border border-white/5 bg-white/[0.02]">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center font-semibold text-2xl"
                    style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', color: '#818cf8' }}>
                    {(stats.full_name ?? user?.full_name ?? '?').charAt(0)}
                </div>
                <div>
                    <div className="text-white font-semibold text-lg tracking-tight">{stats.full_name ?? user?.full_name}</div>
                    <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest">
                        @{stats.username ?? user?.username} · {stats.staff_type ?? 'TRIAGE'}
                    </div>
                </div>
                <div className="ml-auto flex items-center gap-2 px-4 py-2 rounded-full border border-emerald-800/40 bg-emerald-900/20">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-emerald-400 text-xs font-semibold uppercase tracking-widest">ACTIVE ANALYST</span>
                </div>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard label="Current Load"   value={stats.current_load}  icon={Activity}     color="amber"   sub="Active reports" />
                <StatCard label="Pending"         value={stats.pending}       icon={Clock}        color="blue"    sub="Awaiting action" />
                <StatCard label="Resolved"        value={stats.resolved}      icon={CheckCircle}  color="emerald" sub="Terminal decisions" />
                <StatCard label="Total Assigned"  value={stats.total_assigned} icon={Inbox}       color="indigo"  sub="All time" />
            </div>

            {/* Completion ring + throughput */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Completion rate */}
                <div className="p-8 rounded-[40px] border border-white/5 bg-white/[0.02] flex flex-col items-center gap-6">
                    <div className="text-xs font-semibold text-indigo-400 uppercase tracking-widest self-start">Completion Rate</div>
                    <div className="relative">
                        <ProgressRing pct={completionRate} size={160} stroke={12} color="#6366f1" />
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-3xl font-semibold text-white">{completionRate}%</span>
                            <span className="text-xs font-semibold text-gray-600 uppercase tracking-widest">resolved</span>
                        </div>
                    </div>
                    <p className="text-xs text-gray-500 text-center leading-relaxed max-w-xs">
                        {stats.resolved} out of {stats.total_assigned} assigned reports have been triaged to a terminal status.
                    </p>
                </div>

                {/* Throughput breakdown */}
                <div className="p-8 rounded-[40px] border border-white/5 bg-white/[0.02]">
                    <div className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-6">Throughput Breakdown</div>
                    <div className="space-y-5">
                        {[
                            { label: 'Total Assigned', value: stats.total_assigned, color: '#6366f1' },
                            { label: 'Resolved',        value: stats.resolved,       color: '#10b981' },
                            { label: 'Pending',         value: stats.pending,        color: '#3b82f6' },
                            { label: 'Active Load',     value: stats.current_load,   color: '#f59e0b' },
                        ].map(({ label, value, color }) => {
                            const pct = stats.total_assigned > 0 ? Math.min(100, Math.round((value / stats.total_assigned) * 100)) : 0;
                            return (
                                <div key={label}>
                                    <div className="flex justify-between mb-1.5">
                                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">{label}</span>
                                        <span className="text-xs font-semibold text-white tabular-nums">{value}</span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                                        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: color }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* All-time review count */}
            <div className="p-6 rounded-[32px] border border-white/5 bg-white/[0.02] flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                        <TrendingUp size={20} className="text-indigo-400" />
                    </div>
                    <div>
                        <div className="text-white font-semibold text-sm">Total Reports Reviewed</div>
                        <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest">All-time completed triage decisions</div>
                    </div>
                </div>
                <div className="text-4xl font-semibold text-white">{stats.total_reviewed}</div>
            </div>
        </div>
    );
}
