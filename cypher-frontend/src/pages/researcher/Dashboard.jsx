import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Wallet, ShieldAlert, AlertTriangle, Search, Star, ArrowRight, Target, TrendingUp, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { applicationsApi, reportsApi, walletApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common.jsx';
import { PremiumStatBox, PremiumShimmer, PremiumCard } from '../../components/PremiumUI';

export default function ResearcherDashboard() {
    const currentUser = useAuthStore((s) => s.user);
    const reputationScore = currentUser?.researcher?.reputation_score ?? 0;

    const { data: applications, isLoading: appsLoading, isError: appsError, refetch: refetchApps } = useQuery({
        queryKey: ['myApplications'],
        queryFn: () => applicationsApi.myApplications().then(r => r.data),
        retry: false
    });

    const { data: reportsData, isLoading: reportsLoading, isError: reportsError, refetch: refetchReports } = useQuery({
        queryKey: ['myReports'],
        queryFn: () => reportsApi.list({ page: 1, page_size: 5 }).then(r => r.data),
        retry: false
    });

    const { data: wallet, isLoading: walletLoading, isError: walletError, refetch: refetchWallet } = useQuery({
        queryKey: ['wallet'],
        queryFn: () => walletApi.get().then(r => r.data),
        retry: false
    });

    const isLoading = appsLoading || reportsLoading || walletLoading;
    const isError = appsError || reportsError || walletError;

    const handleRetry = () => {
        refetchApps();
        refetchReports();
        refetchWallet();
    };

    if (isError) {
        return (
            <div className="pb-20">
                <PageHeader title="Intelligence Stream Offline" subtitle="Could not synchronize your contribution and reward metrics." />
                <EmptyState 
                    icon={ShieldAlert} 
                    title="Protocol Sync Failure" 
                    description="The decentralized stream is currently unreachable. Your credentials may have expired or the security endpoint is restricted."
                    action={<button onClick={handleRetry} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-black text-xs uppercase tracking-widest">Retry Protocol Handshake</button>}
                />
            </div>
        );
    }

    const appsList = applications || [];
    const reportsList = reportsData?.items || [];
    const selectedApps = appsList.filter((app) => app.status === 'SELECTED');
    const acceptedApps = appsList.filter((app) => app.status === 'ACCEPTED');
    const actionRequired = [...selectedApps, ...acceptedApps];

    return (
        <div className="pb-20 space-y-10">
            <PageHeader
                title="Intelligence Hub"
                subtitle={`Identity Authenticated: ${currentUser?.username}. Monitor your contributions and growth.`}
                actions={
                    <Link to="/programs" className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-[24px] font-black text-xs hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-600/20">
                        <Search size={16} /> BROWSE PROGRAMS
                    </Link>
                }
            />

            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6">
                <PremiumStatBox title="Active Track" value={appsList.length} icon={Send} color="indigo" trend="LIVE" />
                <PremiumStatBox title="Action Items" value={actionRequired.length} icon={AlertTriangle} color="red" trend="URGENT" />
                <PremiumStatBox title="Vulnerabilities" value={reportsData?.total ?? 0} icon={Zap} color="blue" trend="+3" />
                <PremiumStatBox title="Total Revenue" value={`$${(wallet?.current_balance ?? 0).toLocaleString()}`} icon={Wallet} color="green" trend="STABLE" />
                <PremiumStatBox title="Protocol Cred" value={`${reputationScore}/5`} icon={Star} color="amber" trend="TOP 4%" />
            </div>

            <AnimatePresence>
                {actionRequired.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="bg-red-500/5 border border-red-500/20 rounded-[48px] p-10 overflow-hidden relative">
                        <div className="absolute top-0 right-0 w-80 h-80 bg-red-500/5 blur-[100px] -mr-40 -mt-40" />
                        <h3 className="text-red-400 font-black text-2xl mb-8 flex items-center gap-4 relative z-10 uppercase tracking-tighter">
                            <ShieldAlert size={28} /> Critical Operations Required
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 relative z-10">
                            {actionRequired.map((app) => (
                                <Link key={app.application_id} to="/researcher/applications" className="flex items-center justify-between p-4 sm:p-6 bg-black/60 border border-white/5 rounded-2xl sm:rounded-3xl hover:border-red-500/40 transition-all group">
                                    <div className="flex items-center gap-3 sm:gap-4">
                                        <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)] animate-pulse" />
                                        <div>
                                            <div className="text-white text-xs sm:text-sm font-black tracking-tight">{app.program_title || 'Secure Protocol Access'}</div>
                                            <div className="text-[9px] sm:text-[10px] text-gray-600 mt-1 uppercase font-black tracking-widest">{app.status === 'SELECTED' ? 'Selection Review' : 'NDA Execution'}</div>
                                        </div>
                                    </div>
                                    <ArrowRight size={16} className="text-gray-700 group-hover:text-red-400 group-hover:translate-x-1 transition-all" />
                                </Link>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <PremiumCard title="Recent Technical Submissions" icon={Target} actions={<Link to="/researcher/reports" className="text-[10px] font-black text-indigo-400 tracking-widest hover:text-white transition-colors">HISTORY</Link>}>
                    {reportsList.length === 0 ? (
                        <div className="py-24 text-center opacity-10"><Zap size={60} className="mx-auto mb-4" /><div className="font-black text-xs uppercase tracking-widest">Awaiting First Discovery</div></div>
                    ) : (
                        <div className="space-y-4">
                            {reportsList.map((report) => (
                                <Link key={report.report_id} to={`/researcher/reports/${report.report_id}`} className="flex items-center justify-between p-6 bg-white/[0.02] border border-white/5 rounded-[32px] hover:bg-white/[0.04] hover:border-indigo-500/20 transition-all group">
                                    <div className="flex items-center gap-5">
                                        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 group-hover:rotate-12 transition-transform"><Zap size={20} /></div>
                                        <div>
                                            <div className="text-white text-sm font-black truncate max-w-[240px] tracking-tight">{report.title}</div>
                                            <div className="text-[10px] text-gray-600 font-extrabold mt-1 uppercase tracking-widest">{new Date(report.submitted_at || report.created_at).toLocaleDateString()}</div>
                                        </div>
                                    </div>
                                    <StatusBadge status={report.status} />
                                </Link>
                            ))}
                        </div>
                    )}
                </PremiumCard>

                <PremiumCard title="Active Protocol Applications" icon={TrendingUp} actions={<Link to="/researcher/applications" className="text-[10px] font-black text-emerald-400 tracking-widest hover:text-white transition-colors">ALL TRACKS</Link>}>
                    {appsList.length === 0 ? (
                        <div className="py-24 text-center opacity-10"><Search size={60} className="mx-auto mb-4" /><div className="font-black text-xs uppercase tracking-widest">No Active Vectors</div></div>
                    ) : (
                        <div className="space-y-4">
                            {appsList.slice(0, 5).map((app) => (
                                <div key={app.application_id} className="flex items-center justify-between p-6 bg-white/[0.02] border border-white/5 rounded-[32px] transition-all">
                                    <div className="flex items-center gap-5">
                                         <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.4)]" />
                                         <div>
                                            <div className="text-white text-sm font-black tracking-tight">{app.program_title || 'Classified Asset'}</div>
                                            <div className="text-[10px] text-gray-600 font-extrabold mt-1 uppercase tracking-widest">{new Date(app.created_at).toLocaleDateString()}</div>
                                         </div>
                                    </div>
                                    <StatusBadge status={app.status} />
                                </div>
                            ))}
                        </div>
                    )}
                </PremiumCard>
            </div>
        </div>
    );
}
