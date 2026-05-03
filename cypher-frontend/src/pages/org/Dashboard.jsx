import { useQuery } from '@tanstack/react-query';
import { LayoutDashboard, Users, ShieldAlert, FileText, Plus, DollarSign, Activity, Briefcase, CreditCard, AlertTriangle, Building2, Globe, ShieldCheck, Settings, TrendingUp } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { orgsApi, applicationsApi, programsApi } from '../../api';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common.jsx';
import { PremiumStatBox, PremiumShimmer, PremiumCard } from '../../components/PremiumUI';
import { StaggerChildren, ScrollReveal } from '../../components/animation';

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
    const totalPayouts = `$${(stats?.total_payouts || 0).toLocaleString()}`;

    return (
        <div className="pb-20 space-y-10">
            <StaggerChildren staggerDelay={0.1}>
                <StaggerChildren.Item>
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
                                            {org?.description || 'No organizational description parameters detected. Update profile to synchronize identity data across the platform nodes.'}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-8 pt-4">
                                        <div className="space-y-1">
                                            <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Active Infrastructure</div>
                                            <div className="text-sm font-semibold text-white italic">{stats?.active_programs || 0} Programs / {stats?.open_reports || 0} Reports</div>
                                        </div>
                                        <div className="w-px h-8 bg-white/5" />
                                        <div className="space-y-1">
                                            <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Sector Profile</div>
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
                                                <div className="text-xs font-semibold text-indigo-400 uppercase tracking-widest italic">Reputation Signature</div>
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
                                            <div className="mt-3 text-xs font-semibold text-zinc-500 uppercase tracking-widest">Tier 4 Clearance Enabled</div>
                                        </div>

                                        <div className="flex flex-col gap-3">
                                            <Link to="/org/programs/create" className="w-full px-8 py-4 bg-white text-black hover:bg-indigo-500 hover:text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-white/5 transition-all flex items-center justify-center gap-3 group">
                                                <Plus size={16} className="group-hover:rotate-180 transition-transform duration-500" /> Initialize Program
                                            </Link>
                                            <Link to="/org/profile" className="w-full px-8 py-4 bg-white/5 text-gray-400 hover:text-white border border-white/5 rounded-2xl text-xs font-semibold uppercase tracking-widest transition-all flex items-center justify-center gap-3">
                                                <Settings size={14} /> System Profile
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
                </StaggerChildren.Item>

                <div className="grid grid-cols-2 lg:grid-cols-5 gap-6 pt-10">
                    <StaggerChildren.Item>
                    <PremiumStatBox 
                        title="Active Programs" 
                        value={stats?.active_programs ?? 0} 
                        icon={Briefcase} 
                        color="indigo" 
                        trend="OPTIMIZED" 
                        onClick={() => navigate('/org/programs')}
                    />
                    </StaggerChildren.Item>
                    <StaggerChildren.Item>
                    <PremiumStatBox 
                        title="Open Reports" 
                        value={stats?.open_reports ?? 0} 
                        icon={ShieldAlert} 
                        color="red" 
                        trend="URGENT" 
                        onClick={() => navigate('/org/reports')}
                    />
                    </StaggerChildren.Item>
                    <StaggerChildren.Item>
                    <PremiumStatBox 
                        title="Total Payouts" 
                        value={totalPayouts} 
                        icon={DollarSign} 
                        color="green" 
                        trend="STABLE" 
                        onClick={() => navigate('/org/wallet')}
                    />
                    </StaggerChildren.Item>
                    <StaggerChildren.Item>
                    <PremiumStatBox 
                        title="Active Researchers" 
                        value={stats?.active_researchers ?? 0} 
                        icon={Users} 
                        color="blue" 
                        trend="TOP 1%" 
                        onClick={() => navigate('/org/applications')}
                    />
                    </StaggerChildren.Item>
                    <StaggerChildren.Item>
                    <PremiumStatBox 
                        title="Team Management" 
                        value={members.length} 
                        icon={Users} 
                        color="amber" 
                        trend="INTERNAL" 
                        onClick={() => navigate('/org/team')}
                    />
                    </StaggerChildren.Item>
                </div>
            </StaggerChildren>

            {/* D2: Benchmark + SLA summary */}
            {(benchmark || detailedStats) && (
                <ScrollReveal>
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
                </ScrollReveal>
            )}

            <ScrollReveal>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10">
                <PremiumCard title="Recent Applications" icon={Activity} actions={<Link to="/org/applications" className="text-xs font-semibold text-indigo-400 tracking-widest hover:text-white transition-colors">VIEW ALL</Link>}>
                    {recentApplications.length === 0 ? (
                        <div className="py-24 text-center opacity-10">
                            <Users size={48} className="mx-auto mb-6 text-indigo-500" />
                            <div className="font-semibold text-xs uppercase tracking-widest text-indigo-400">No applications yet</div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {recentApplications.map((app) => (
                                <div key={app.application_id} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white/[0.02] border border-white/5 rounded-3xl hover:bg-white/[0.04] transition-all group gap-4">
                                    <div className="flex items-center gap-4">
                                        <div className="h-1.5 w-1.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(94,106,210,0.5)] shrink-0" />
                                        <div className="min-w-0">
                                            <div className="text-white text-xs font-semibold tracking-tight truncate max-w-[180px] sm:max-w-none uppercase">{app.program_title || 'Secure Protocol Asset'}</div>
                                            <div className="text-xs text-indigo-400/40 font-semibold mt-1 tracking-widest uppercase italic">Received on {new Date(app.created_at).toLocaleDateString()}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-none border-white/5">
                                        <StatusBadge status={app.status} size="sm" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </PremiumCard>

                <PremiumCard title="Recent Reports" icon={ShieldAlert} actions={<Link to="/org/reports" className="text-xs font-semibold text-emerald-400 tracking-widest hover:text-white transition-colors">VIEW ALL</Link>}>
                    {recentReports.length === 0 ? (
                         <div className="py-24 text-center opacity-10">
                            <ShieldAlert size={48} className="mx-auto mb-6 text-emerald-500" />
                            <div className="font-semibold text-xs uppercase tracking-widest text-emerald-400">No reports found</div>
                         </div>
                    ) : (
                        <div className="space-y-3">
                            {recentReports.map((report) => (
                                <div key={report.report_id} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white/[0.02] border border-white/5 rounded-3xl hover:bg-white/[0.04] transition-all group gap-4">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0"><FileText size={18} /></div>
                                        <div className="min-w-0">
                                            <div className="text-white text-xs font-semibold truncate max-w-[180px] sm:max-w-none tracking-tight uppercase italic">{report.title}</div>
                                            <div className="text-xs text-indigo-400/40 font-semibold mt-1 uppercase tracking-widest italic">Submitted on {new Date(report.submitted_at).toLocaleDateString()}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-none border-white/5">
                                        <StatusBadge status={report.status} size="sm" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </PremiumCard>
            </div>
            </ScrollReveal>
        </div>
    );

}
