import { useQuery } from '@tanstack/react-query';
import { LayoutDashboard, Users, ShieldAlert, FileText, Plus, DollarSign, Activity, Briefcase } from 'lucide-react';
import { Link } from 'react-router-dom';
import { orgsApi } from '../../api';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common.jsx';
import { PremiumStatBox, PremiumShimmer, PremiumCard } from '../../components/PremiumUI';

export default function OrgDashboard() {
    const { data: stats, isLoading, isError, refetch } = useQuery({
        queryKey: ['orgStats'],
        queryFn: () => orgsApi.getStats().then(r => r.data),
        retry: false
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
                <PageHeader title="Sync Protocol Offline" subtitle="Operational metrics could not be retrieved from the main server." />
                <EmptyState 
                    icon={ShieldAlert} 
                    title="Communication Interrupted" 
                    description="The server returned an error during the sync sequence. Please verify your credentials and network connection."
                    action={<button onClick={() => refetch()} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-black text-xs uppercase tracking-widest">Re-Establish Connection</button>}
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
                title="Sovereign Control"
                subtitle="High-level overview of program health, researcher engagement, and capital flow."
                actions={
                    <Link to="/org/programs/create" className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-[24px] font-black text-xs hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-600/20 group">
                        <Plus size={16} /> <span>INITIATE PROGRAM</span>
                    </Link>
                }
            />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                <PremiumStatBox title="Active Assets" value={stats?.active_programs ?? 0} icon={Briefcase} color="indigo" trend="OPTIMIZED" />
                <PremiumStatBox title="Open Incidents" value={stats?.open_reports ?? 0} icon={ShieldAlert} color="red" trend="URGENT" />
                <PremiumStatBox title="Capital Outflow" value={totalPayouts} icon={DollarSign} color="green" trend="STABLE" />
                <PremiumStatBox title="Talent Pool" value={stats?.active_researchers ?? 0} icon={Users} color="blue" trend="TOP 1%" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <PremiumCard title="Talent Acquisition Acquisition" icon={Activity} actions={<Link to="/org/applications" className="text-[10px] font-black text-indigo-400 tracking-widest hover:text-white transition-colors">REVIEW ALL</Link>}>
                    {recentApplications.length === 0 ? (
                        <div className="py-24 text-center opacity-10"><Users size={60} className="mx-auto mb-4" /><div className="font-black text-xs uppercase tracking-widest">Awaiting Verification Applications</div></div>
                    ) : (
                        <div className="space-y-4">
                            {recentApplications.map((app) => (
                                <div key={app.application_id} className="flex items-center justify-between p-6 bg-white/[0.02] border border-white/5 rounded-[32px] hover:bg-white/[0.04] hover:border-indigo-500/20 transition-all group">
                                    <div className="flex items-center gap-5">
                                        <div className="w-2 h-2 rounded-full bg-indigo-500 group-hover:scale-150 transition-all shadow-[0_0_10px_rgba(94,106,210,0.5)]" />
                                        <div>
                                            <div className="text-white text-sm font-black tracking-tight">{app.program_title || 'Secure Protocol Asset'}</div>
                                            <div className="text-[10px] text-gray-600 font-extrabold mt-1 tracking-widest uppercase">{new Date(app.created_at).toLocaleDateString()}</div>
                                        </div>
                                    </div>
                                    <StatusBadge status={app.status} />
                                </div>
                            ))}
                        </div>
                    )}
                </PremiumCard>

                <PremiumCard title="Incident Response Stream" icon={ShieldAlert} actions={<Link to="/org/reports" className="text-[10px] font-black text-emerald-400 tracking-widest hover:text-white transition-colors">FULL ACCESS</Link>}>
                    {recentReports.length === 0 ? (
                         <div className="py-24 text-center opacity-10"><ShieldAlert size={60} className="mx-auto mb-4" /><div className="font-black text-xs uppercase tracking-widest">Infiltration Secure</div></div>
                    ) : (
                        <div className="space-y-4">
                            {recentReports.map((report) => (
                                <div key={report.report_id} className="flex items-center justify-between p-6 bg-white/[0.02] border border-white/5 rounded-[32px] hover:bg-white/[0.04] hover:border-emerald-500/20 transition-all group">
                                    <div className="flex items-center gap-5">
                                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 group-hover:rotate-12 transition-all"><FileText size={20} /></div>
                                        <div>
                                            <div className="text-white text-sm font-black truncate max-w-[240px] tracking-tight">{report.title}</div>
                                            <div className="text-[10px] text-gray-600 font-extrabold mt-1 uppercase tracking-widest">{new Date(report.submitted_at).toLocaleDateString()}</div>
                                        </div>
                                    </div>
                                    <StatusBadge status={report.status} />
                                </div>
                            ))}
                        </div>
                    )}
                </PremiumCard>
            </div>
        </div>
    );
}
