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
            <PageHeader
                title="Organization Dashboard"
                subtitle="Overview of your programs, reports, and payouts."
                actions={
                    <Link to="/org/programs/create" className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-[24px] font-black text-xs hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-600/20 group">
                        <Plus size={16} /> <span>CREATE PROGRAM</span>
                    </Link>
                }
            />

            {pendingEscrowCount > 0 && (
                <Link to="/org/applications"
                    className="flex items-center gap-4 p-4 bg-red-500/10 border border-red-500/30 rounded-[20px] hover:bg-red-500/15 transition-all group">
                    <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center shrink-0">
                        <AlertTriangle size={16} className="text-red-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="text-red-400 text-xs font-black uppercase tracking-widest">
                            {pendingEscrowCount} Application{pendingEscrowCount > 1 ? 's' : ''} Require Payment
                        </div>
                        <div className="text-[10px] text-red-400/60 font-black uppercase tracking-widest mt-0.5">
                            Researchers are waiting — fund escrow to activate engagements
                        </div>
                    </div>
                    <CreditCard size={16} className="text-red-400/50 group-hover:text-red-400 transition-colors shrink-0" />
                </Link>
            )}

            <StaggerChildren staggerDelay={0.07} className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6">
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
