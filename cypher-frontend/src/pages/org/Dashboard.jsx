import { useQuery } from '@tanstack/react-query';
import { LayoutDashboard, Users, ShieldAlert, FileText, Plus, DollarSign, Activity, Briefcase, CreditCard, AlertTriangle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { orgsApi, applicationsApi } from '../../api';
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
                    action={<button onClick={() => refetch()} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-black text-xs uppercase tracking-widest">Retry Connection</button>}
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
                    <div className="relative overflow-hidden p-10 bg-gradient-to-br from-indigo-600/20 via-transparent to-transparent border border-white/10 rounded-[48px] group">
                        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-indigo-600/10 blur-[120px] -mr-40 -mt-40 rounded-full group-hover:bg-indigo-600/20 transition-all duration-1000" />
                        
                        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-10">
                            <div className="space-y-4">
                                <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full">
                                    <Activity size={12} className="text-indigo-400 animate-pulse" />
                                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] italic">Command Hub Active</span>
                                </div>
                                <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase italic leading-none">
                                    Welcome back,<br />
                                    <span className="text-indigo-500">{org?.name || 'AGENT'}</span>
                                </h1>
                                <p className="text-sm text-gray-400 font-medium max-w-md italic leading-relaxed">
                                    You are currently overseeing <span className="text-white font-bold">{stats?.active_programs || 0} active programs</span> and tracking <span className="text-white font-bold">{stats?.open_reports || 0} critical vulnerability reports</span> across your infrastructure.
                                </p>
                            </div>

                            <div className="flex flex-col gap-4 text-center">
                                <Link to="/org/programs/create" className="px-10 py-5 bg-white text-black hover:bg-indigo-500 hover:text-white rounded-3xl text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl shadow-white/5 transition-all flex items-center justify-center gap-4 group/btn">
                                    <Plus size={18} className="group-hover/btn:rotate-180 transition-transform duration-500" />
                                    <span>INITIALIZE NEW PROGRAM</span>
                                </Link>
                                
                                {pendingEscrowCount > 0 && (
                                    <Link to="/org/applications" className="px-10 py-5 bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white rounded-3xl text-[10px] font-black uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-4">
                                        <AlertTriangle size={18} />
                                        <span>{pendingEscrowCount} ACTION REQUIRED</span>
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </StaggerChildren.Item>

                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6 mt-10">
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
                        title="External Researchers" 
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

            <ScrollReveal>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10">
                <PremiumCard title="Recent Applications" icon={Activity} actions={<Link to="/org/applications" className="text-[10px] font-black text-indigo-400 tracking-widest hover:text-white transition-colors">VIEW ALL</Link>}>
                    {recentApplications.length === 0 ? (
                        <div className="py-24 text-center opacity-10">
                            <Users size={48} className="mx-auto mb-6 text-indigo-500" />
                            <div className="font-black text-[10px] uppercase tracking-[0.2em] text-indigo-400">No applications yet</div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {recentApplications.map((app) => (
                                <div key={app.application_id} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white/[0.02] border border-white/5 rounded-3xl hover:bg-white/[0.04] transition-all group gap-4">
                                    <div className="flex items-center gap-4">
                                        <div className="h-1.5 w-1.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(94,106,210,0.5)] shrink-0" />
                                        <div className="min-w-0">
                                            <div className="text-white text-xs font-black tracking-tight truncate max-w-[180px] sm:max-w-none uppercase">{app.program_title || 'Secure Protocol Asset'}</div>
                                            <div className="text-[9px] text-indigo-400/40 font-black mt-1 tracking-widest uppercase italic">Received on {new Date(app.created_at).toLocaleDateString()}</div>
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

                <PremiumCard title="Recent Reports" icon={ShieldAlert} actions={<Link to="/org/reports" className="text-[10px] font-black text-emerald-400 tracking-widest hover:text-white transition-colors">VIEW ALL</Link>}>
                    {recentReports.length === 0 ? (
                         <div className="py-24 text-center opacity-10">
                            <ShieldAlert size={48} className="mx-auto mb-6 text-emerald-500" />
                            <div className="font-black text-[10px] uppercase tracking-[0.2em] text-emerald-400">No reports found</div>
                         </div>
                    ) : (
                        <div className="space-y-3">
                            {recentReports.map((report) => (
                                <div key={report.report_id} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white/[0.02] border border-white/5 rounded-3xl hover:bg-white/[0.04] transition-all group gap-4">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0"><FileText size={18} /></div>
                                        <div className="min-w-0">
                                            <div className="text-white text-xs font-black truncate max-w-[180px] sm:max-w-none tracking-tight uppercase italic">{report.title}</div>
                                            <div className="text-[9px] text-indigo-400/40 font-black mt-1 uppercase tracking-widest italic">Submitted on {new Date(report.submitted_at).toLocaleDateString()}</div>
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
