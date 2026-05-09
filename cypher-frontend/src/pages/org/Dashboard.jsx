import { useQuery } from '@tanstack/react-query';
import { LayoutDashboard, Users, ShieldAlert, FileText, Plus, DollarSign, Activity, Briefcase, CreditCard, AlertTriangle, Building2, Globe, ShieldCheck, Settings, TrendingUp, Fingerprint, Calendar, Bug, ArrowRight, Shield, Zap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { orgsApi, applicationsApi, programsApi } from '../../api';
import { PageHeader, StatusBadge, SeverityBadge, EmptyState } from '../../components/common.jsx';
import { PremiumStatBox, PremiumShimmer, PremiumCard } from '../../components/PremiumUI';
import { ScrollReveal } from '../../components/animation';
import { formatMoney } from '../../utils/money';

// ── Status dot colors ─────────────────────────────────────────────────────────
const STATUS_DOT = {
    PENDING:        'bg-indigo-400',
    SELECTED:       'bg-amber-400',
    ACCEPTED:       'bg-emerald-400',
    ACTIVE:         'bg-emerald-400 animate-pulse',
    PENDING_ESCROW: 'bg-red-500 animate-ping',
    REJECTED:       'bg-gray-600',
    WITHDRAWN:      'bg-gray-600',
};
const SEV_COLOR = {
    CRITICAL: 'text-red-400 bg-red-500/10 border-red-500/20',
    HIGH:     'text-orange-400 bg-orange-500/10 border-orange-500/20',
    MEDIUM:   'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
    LOW:      'text-blue-400 bg-blue-500/10 border-blue-500/20',
};

function topSev(bugs) {
    for (const s of ['CRITICAL','HIGH','MEDIUM','LOW']) {
        if (bugs?.some(b => (b.final_severity || b.reported_severity) === s)) return s;
    }
    return null;
}

export default function OrgDashboard() {
    const navigate = useNavigate();
    const { data: stats, isLoading, isError, refetch } = useQuery({
        queryKey: ['orgStats'],
        queryFn: () => orgsApi.getStats().then(r => r.data),
        retry: false
    });

    const { data: allApps } = useQuery({
        queryKey: ['orgAllApplications'],
        queryFn: () => applicationsApi.listAllForOrg().then(r => r.data),
        retry: false,
    });
    const pendingEscrowCount = (allApps || []).filter(a => {
        const s = typeof a.status === 'object' ? a.status?.value : a.status;
        return s === 'PENDING_ESCROW';
    }).length;

    const { data: org } = useQuery({
        queryKey: ['my-org'],
        queryFn: () => orgsApi.getMy().then(r => r.data),
        staleTime: 30_000,
    });

    const { data: members = [] } = useQuery({
        queryKey: ['org-members', org?.organization_id],
        queryFn: () => orgsApi.getMembers(org?.organization_id).then(r => r.data),
        enabled: !!org?.organization_id,
        staleTime: 15_000,
    });

    const { data: detailedStats } = useQuery({
        queryKey: ['orgDashboardStats', org?.organization_id],
        queryFn: () => orgsApi.getDashboardStats(org.organization_id).then(r => r.data),
        enabled: !!org?.organization_id,
        staleTime: 30_000,
    });

    const { data: benchmark } = useQuery({
        queryKey: ['orgBenchmark', org?.organization_id],
        queryFn: () => orgsApi.getBenchmark(org.organization_id).then(r => r.data),
        enabled: !!org?.organization_id,
        staleTime: 60_000,
    });

    if (isLoading) {
        return (
            <div className="space-y-6 sm:space-y-10">
                <div className="h-10 w-72 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-40 sm:h-52 rounded-[24px] sm:rounded-[32px]" />)}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10">
                    <PremiumShimmer className="h-[400px] sm:h-[500px] rounded-[32px] sm:rounded-[48px]" />
                    <PremiumShimmer className="h-[400px] sm:h-[500px] rounded-[32px] sm:rounded-[48px]" />
                </div>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="pb-20">
                <PageHeader title="Could Not Load Stats" subtitle="We couldn't retrieve your organization metrics at this time." />
                <EmptyState 
                    icon={ShieldAlert} 
                    title="Connection Error" 
                    description="We're having trouble connecting to the server. Please check your connection and try again."
                    action={<button onClick={() => refetch()} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-semibold text-xs uppercase tracking-widest">Retry Connection</button>}
                />
            </div>
        );
    }

    const recentApplications = stats?.recent_applications || [];
    const recentReports = stats?.recent_reports || [];
    const totalPayouts = formatMoney(stats?.total_payouts || 0);

    return (
        <div className="pb-20 space-y-10">
            <div className="reveal-up">
                <PageHeader title="Command Hub" subtitle="Real-time surveillance of your organization's security posture." variant="premium" />
            </div>

            <div className="reveal-up">
                <div className="relative overflow-hidden rounded-[48px] border border-white/5 bg-[#0d0e10]">
                    {/* Dynamic Background Elements */}
                    <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-indigo-600/5 blur-[120px] -mr-40 -mt-40 rounded-full" />
                    <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-600/5 blur-[100px] -ml-20 -mb-20 rounded-full" />
                    
                    <div className="relative p-8 md:p-12">
                        <div className="flex flex-col lg:flex-row justify-between gap-12">
                            {/* Left Section: Identity & Welcome */}
                            <div className="space-y-8 max-w-2xl">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-xs font-semibold text-indigo-400 uppercase tracking-widest italic flex items-center gap-2">
                                            <Activity size={12} className="animate-pulse" /> Command Hub Active
                                        </div>
                                        <div className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-widest border ${org?.verified_status === 'VERIFIED' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-amber-400 bg-amber-500/10 border-amber-500/20'}`}>
                                            {org?.verified_status || 'PENDING'}
                                        </div>
                                    </div>

                                    <h1 className="text-4xl md:text-6xl font-semibold text-white tracking-tighter uppercase italic leading-none">
                                        Welcome back,<br />
                                        <span className="bg-gradient-to-r from-indigo-500 via-purple-400 to-indigo-500 bg-clip-text text-transparent inline-block pr-4 pb-2">{org?.name || 'AGENT'}</span>
                                    </h1>

                                    <p className="text-sm text-gray-500 font-medium italic leading-relaxed max-w-lg">
                                        {org?.description || 'No organization description missing. Update profile to complete your organization profile.'}
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-8 pt-4">
                                    <div className="space-y-1">
                                        <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Active Programs</div>
                                        <div className="text-sm font-semibold text-white italic">{stats?.active_programs || 0} Programs / {stats?.open_reports || 0} Reports</div>
                                    </div>
                                    <div className="w-px h-8 bg-white/5" />
                                    <div className="space-y-1">
                                        <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Industry</div>
                                        <div className="text-sm font-semibold text-white italic uppercase tracking-tight">{org?.industry || 'UNCLASSIFIED'}</div>
                                    </div>
                                    <div className="w-px h-8 bg-white/5" />
                                    <div className="space-y-1">
                                        <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Origin</div>
                                        <div className="text-sm font-semibold text-white italic uppercase tracking-tight">{org?.country || 'GLOBAL'}</div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Section: Reputation & Actions */}
                            <div className="flex flex-col justify-between items-end gap-12">
                                <div className="text-right space-y-6 w-full lg:w-72">
                                    <div className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl backdrop-blur-md">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="text-xs font-semibold text-indigo-400 uppercase tracking-widest italic">Reputation Score</div>
                                            <TrendingUp size={14} className="text-indigo-400" />
                                        </div>
                                        <div className="text-5xl font-semibold text-white tracking-tighter mb-4 italic">
                                            {Number(org?.reputation_score || 0).toFixed(2)}
                                        </div>
                                        <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-gradient-to-r from-indigo-600 to-purple-600 shadow-[0_0_10px_rgba(94,106,210,0.3)] transition-all duration-1000" 
                                                style={{ width: `${Math.min(100, Number(org?.reputation_score || 0) * 20)}%` }}
                                            />
                                        </div>
                                        <div className="mt-3 text-xs font-semibold text-zinc-500 uppercase tracking-widest">Full Access Enabled</div>
                                    </div>

                                    <div className="flex flex-col gap-3">
                                        <Link to="/org/programs/create" className="w-full px-8 py-4 bg-white text-black hover:bg-indigo-500 hover:text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-white/5 transition-all flex items-center justify-center gap-3 group">
                                            <Plus size={16} className="group-hover:rotate-180 transition-transform duration-500" /> Create Program
                                        </Link>
                                        <Link to="/org/profile" className="w-full px-8 py-4 bg-white/5 text-gray-400 hover:text-white border border-white/5 rounded-2xl text-xs font-semibold uppercase tracking-widest transition-all flex items-center justify-center gap-3">
                                            <Settings size={14} /> Organization Profile
                                        </Link>
                                    </div>
                                </div>

                                {pendingEscrowCount > 0 && (
                                    <Link to="/org/applications" className="w-full lg:w-auto px-8 py-4 bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white rounded-2xl text-xs font-semibold uppercase tracking-widest transition-all flex items-center justify-center gap-3">
                                        <AlertTriangle size={16} /> {pendingEscrowCount} ACTION REQUIRED
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="reveal-up grid grid-cols-2 lg:grid-cols-5 gap-6 pt-10">
                <PremiumStatBox 
                    title="Active Programs" 
                    value={stats?.active_programs ?? 0} 
                    icon={Briefcase} 
                    color="indigo" 
                    trend="OPTIMIZED" 
                    onClick={() => navigate('/org/programs')}
                />
                <PremiumStatBox 
                    title="Open Reports" 
                    value={stats?.open_reports ?? 0} 
                    icon={ShieldAlert} 
                    color="red" 
                    trend="URGENT" 
                    onClick={() => navigate('/org/reports')}
                />
                <PremiumStatBox 
                    title="Total Payouts" 
                    value={totalPayouts} 
                    icon={DollarSign} 
                    color="green" 
                    trend="STABLE" 
                    onClick={() => navigate('/org/wallet')}
                />
                <PremiumStatBox 
                    title="Active Researchers" 
                    value={stats?.active_researchers ?? 0} 
                    icon={Users} 
                    color="blue" 
                    trend="TOP 1%" 
                    onClick={() => navigate('/org/applications')}
                />
                <PremiumStatBox 
                    title="Team Management" 
                    value={members.length} 
                    icon={Users} 
                    color="amber" 
                    trend="INTERNAL" 
                    onClick={() => navigate('/org/team')}
                />
            </div>

            <div className="reveal-up">
                {(benchmark || detailedStats) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {benchmark && (
                            <div className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6 flex items-center gap-6">
                                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold border ${
                                    benchmark.grade === 'A' ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400' :
                                    benchmark.grade === 'B' ? 'bg-blue-500/20 border-blue-500/30 text-blue-400' :
                                    benchmark.grade === 'C' ? 'bg-yellow-500/20 border-yellow-500/30 text-yellow-400' :
                                    'bg-red-500/20 border-red-500/30 text-red-400'
                                }`}>
                                    {benchmark.grade || '—'}
                                </div>
                                <div>
                                    <div className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-1">Security Benchmark</div>
                                    <div className="text-white font-semibold text-sm">
                                        {benchmark.overall_score != null ? `${benchmark.overall_score.toFixed(0)}/100` : 'Not computed yet'}
                                    </div>
                                    {benchmark.computed_at && (
                                        <div className="text-xs text-zinc-600 mt-1">{new Date(benchmark.computed_at).toLocaleDateString()}</div>
                                    )}
                                </div>
                            </div>
                        )}
                        {detailedStats && (detailedStats.avg_resolution_days != null) && (
                            <div className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6">
                                <div className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-3">SLA Overview</div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <div className="text-xl font-bold text-indigo-400">{detailedStats.avg_resolution_days?.toFixed(1) || '—'}</div>
                                        <div className="text-xs text-zinc-600 mt-0.5">Avg Resolution (days)</div>
                                    </div>
                                    <div>
                                        <div className="text-xl font-bold text-emerald-400">{detailedStats.resolved_reports || 0}</div>
                                        <div className="text-xs text-zinc-600 mt-0.5">Resolved Reports</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="reveal-up grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
                {/* ── Recent Applications ── */}
                <div className="bg-[#111214] border border-white/5 rounded-[32px] overflow-hidden">
                    <div className="flex items-center justify-between px-7 py-5 border-b border-white/5">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                                <Activity size={14} className="text-indigo-400" />
                            </div>
                            <span className="text-xs font-black uppercase tracking-[0.15em] text-white">Recent Applications</span>
                        </div>
                        <Link to="/org/applications"
                            className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.15em] text-indigo-400 hover:text-white transition-colors">
                            View All <ArrowRight size={11} />
                        </Link>
                    </div>

                    {recentApplications.length === 0 ? (
                        <div className="py-16 text-center">
                            <Users size={28} className="mx-auto mb-3 text-gray-700" />
                            <div className="text-xs font-bold uppercase tracking-widest text-gray-600">No applications yet</div>
                        </div>
                    ) : (
                        <div className="divide-y divide-white/5">
                            {recentApplications.map((app) => {
                                const statusStr = typeof app.status === 'object' ? app.status?.value : app.status;
                                return (
                                    <Link key={app.application_id}
                                        to={`/org/applications?program=${app.program_id}`}
                                        className="flex items-center gap-4 px-7 py-4 hover:bg-white/[0.03] transition-all group">
                                        {/* Status dot */}
                                        <div className={`h-2 w-2 rounded-full shrink-0 ${STATUS_DOT[statusStr] || 'bg-gray-600'}`} />
                                        {/* Researcher icon */}
                                        <div className="w-9 h-9 rounded-[12px] bg-indigo-500/10 border border-indigo-500/15 flex items-center justify-center shrink-0">
                                            <Fingerprint size={14} className="text-indigo-400/70" />
                                        </div>
                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs font-semibold text-white uppercase tracking-tight truncate group-hover:text-indigo-400 transition-colors">
                                                {app.program_title || 'Unknown Program'}
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                <Calendar size={9} className="text-gray-600" />
                                                <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-600">
                                                    {new Date(app.created_at).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>
                                        <StatusBadge status={app.status} />
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* ── Recent Reports ── */}
                <div className="bg-[#111214] border border-white/5 rounded-[32px] overflow-hidden">
                    <div className="flex items-center justify-between px-7 py-5 border-b border-white/5">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                                <Shield size={14} className="text-emerald-400" />
                            </div>
                            <span className="text-xs font-black uppercase tracking-[0.15em] text-white">Recent Reports</span>
                        </div>
                        <Link to="/org/reports"
                            className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.15em] text-emerald-400 hover:text-white transition-colors">
                            View All <ArrowRight size={11} />
                        </Link>
                    </div>

                    {recentReports.length === 0 ? (
                        <div className="py-16 text-center">
                            <ShieldAlert size={28} className="mx-auto mb-3 text-gray-700" />
                            <div className="text-xs font-bold uppercase tracking-widest text-gray-600">No reports found</div>
                        </div>
                    ) : (
                        <div className="divide-y divide-white/5">
                            {recentReports.map((report) => {
                                const sev = topSev(report.bugs);
                                return (
                                    <Link key={report.report_id} to="/org/reports"
                                        className="flex items-center gap-4 px-7 py-4 hover:bg-white/[0.03] transition-all group">
                                        {/* File icon with severity color */}
                                        <div className={`w-9 h-9 rounded-[12px] flex items-center justify-center border shrink-0 ${sev ? SEV_COLOR[sev] : 'bg-emerald-500/10 border-emerald-500/15 text-emerald-400'}`}>
                                            <FileText size={14} />
                                        </div>
                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs font-semibold text-white uppercase tracking-tight line-clamp-1 group-hover:text-indigo-400 transition-colors">
                                                {report.title}
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                <Calendar size={9} className="text-gray-600" />
                                                <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-600">
                                                    {new Date(report.submitted_at).toLocaleDateString()}
                                                </span>
                                                {report.total_bugs_submitted > 0 && (
                                                    <>
                                                        <span className="text-gray-700">·</span>
                                                        <Bug size={9} className="text-gray-600" />
                                                        <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-600">
                                                            {report.total_bugs_submitted} bug{report.total_bugs_submitted !== 1 ? 's' : ''}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                        {/* Severity + status */}
                                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                                            <StatusBadge status={report.status} />
                                            {sev && (
                                                <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-[0.1em] ${SEV_COLOR[sev]}`}>
                                                    <span className="h-1 w-1 rounded-full bg-current" />
                                                    {sev}
                                                </div>
                                            )}
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
