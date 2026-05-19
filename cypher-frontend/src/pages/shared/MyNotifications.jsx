import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, Circle, CheckCircle2, Zap, Clock, ShieldAlert } from 'lucide-react';
import { notificationsApi } from '../../api';
import { PageHeader, EmptyState } from '../../components/common';
import { PremiumCard, PremiumShimmer } from '../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';

const MotionDiv = motion.div;

export default function MyNotifications() {
    const queryClient = useQueryClient();

    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: ['notifications'],
        queryFn: () => notificationsApi.list(50),
        refetchInterval: 30000,
        retry: false
    });

    const notifs = data?.data?.items || [];
    const unreadCount = data?.data?.unread_count || 0;

    const unreadNotifs = notifs.filter(n => !n.is_read);
    const readNotifs = notifs.filter(n => n.is_read);

    const navigate = useNavigate();

    const readMutation = useMutation({
        mutationFn: (id) => notificationsApi.markRead(id),
        onSuccess: () => queryClient.invalidateQueries(['notifications']),
    });

    const readAllMutation = useMutation({
        mutationFn: () => notificationsApi.markAllRead(),
        onSuccess: () => queryClient.invalidateQueries(['notifications']),
    });

    const handleNotifClick = (n) => {
        if (!n.is_read) readMutation.mutate(n.notification_id);
        
        // Navigation logic based on title/message patterns
        const text = (n.title + ' ' + n.message).toLowerCase();
        
        const prefix = window.location.pathname.startsWith('/researcher') ? '/researcher' : 
                      window.location.pathname.startsWith('/org') ? '/org' :
                      window.location.pathname.startsWith('/triage') ? '/triage' : '/admin';

        // VPN Access
        if (text.includes('vpn')) {
            if (prefix === '/researcher') navigate('/researcher/vpn');
            else navigate('/admin/vpn/sessions'); // Example for admin
            return;
        }
        
        // Report specific ID redirects
        const reportIdMatch = (n.title + ' ' + n.message).match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
        const reportMatch = text.match(/report\s+#?(\d+)/i);
        if (reportMatch || text.includes('report')) {
            const id = reportIdMatch?.[0] || (reportMatch ? reportMatch[1] : null);
            if (id) {
                if (prefix === '/triage') navigate(`/triage/reports/${id}`);
                else if (prefix === '/org') navigate(`/org/reports/${id}`);
                else navigate(`/researcher/reports/${id}`);
            } else {
                const reportTitle = n.title?.match(/^report update:\s*(.+)$/i)?.[1]?.trim();
                if (prefix === '/triage') navigate(`/triage/queue`);
                else if (prefix === '/org' && reportTitle) navigate(`/org/reports?reportTitle=${encodeURIComponent(reportTitle)}`);
                else if (prefix === '/org') navigate(`/org/reports`);
                else navigate(`/researcher/reports`);
            }
            return;
        }

        // Applications & NDA
        if (text.includes('application') || text.includes('selected') || text.includes('nda') || text.includes('declined')) {
            if (prefix === '/researcher') navigate('/researcher/applications');
            else navigate('/org/applications');
            return;
        }

        // Wallet, Escrow, Payments
        if (text.includes('wallet') || text.includes('payment') || text.includes('withdraw') || text.includes('escrow') || text.includes('invoice') || text.includes('funded')) {
             if (prefix === '/researcher') navigate('/researcher/wallet');
             else navigate('/org/wallet');
             return;
        }

        // Program / Custom
        if (text.includes('program') || text.includes('bounty')) {
            if (prefix === '/researcher') navigate('/programs');
            else navigate('/org/programs');
            return;
        }
    };

    if (isError) {
        return (
            <div className="pb-20 space-y-6">
                <PageHeader title="Notification Stream Offline" subtitle="Could not synchronize with the alert dispatcher." />
                <EmptyState 
                    icon={ShieldAlert} 
                    title="Handshake Failed" 
                    description="The server returned an error while retrieving your alerts. Please verify your connection."
                    action={<button onClick={() => refetch()} className="btn btn-primary flex items-center gap-2 text-xs">Retry Connection</button>}
                />
            </div>
        );
    }

    const NotificationItem = ({ n, idx }) => (
        <MotionDiv
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            key={n.notification_id}
            onClick={() => handleNotifClick(n)}
            className={`group relative p-6 rounded-[24px] border transition-all duration-300 flex gap-4 cursor-pointer ${
                !n.is_read 
                ? 'bg-indigo-500/[0.03] border-indigo-500/20 shadow-[0_10px_30px_rgba(94,106,210,0.1)] hover:bg-indigo-500/[0.06]' 
                : 'bg-black/20 border-white/5 hover:border-white/10 hover:bg-white/[0.02]'
            }`}
        >
            <div className="pt-1 shrink-0 relative">
                {!n.is_read ? (
                    <div className="h-2 w-2 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
                ) : (
                    <Clock size={12} className="text-gray-700" />
                )}
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start gap-4">
                    <h4 className={`text-sm tracking-tight truncate ${!n.is_read ? 'text-white font-semibold' : 'text-gray-400 font-semibold'}`}>
                        {n.title}
                    </h4>
                    <span className="text-xs text-gray-500 shrink-0 mt-1">
                        {new Date(n.created_at).toLocaleDateString()}
                    </span>
                </div>
                <p className={`text-xs mt-2 line-clamp-2 leading-relaxed ${!n.is_read ? 'text-gray-300 font-medium' : 'text-gray-500 font-medium'}`}>
                    {n.message}
                </p>
            </div>
        </MotionDiv>
    );

    return (
        <div className="pb-20 space-y-6 leading-none">
            <PageHeader 
                title="Mission Intelligence" 
                subtitle={`Global alert dispatcher reports ${unreadCount} pending transmissions.`}
                actions={
                    unreadCount > 0 && (
                        <button
                            onClick={() => readAllMutation.mutate()}
                            className="px-6 py-3 bg-white/5 border border-white/10 rounded-2xl text-xs font-semibold uppercase tracking-widest hover:bg-indigo-600 hover:border-indigo-500 transition-all flex items-center gap-2 group"
                            disabled={readAllMutation.isPending}
                        >
                            <CheckCircle2 className="h-4 w-4 group-hover:scale-110 transition-transform" />
                            {readAllMutation.isPending ? 'SYNCHRONIZING...' : 'ACKNOWLEDGE ALL'}
                        </button>
                    )
                }
            />

            {isLoading ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="space-y-4">
                        {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-32 rounded-2xl" />)}
                    </div>
                    <div className="space-y-4">
                        {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-32 rounded-2xl" />)}
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                    {/* Column 1: Need Action */}
                    <div className="space-y-6">
                        <div className="flex items-center justify-between px-4">
                            <h3 className="text-xs text-gray-500 flex items-center gap-2">
                                <Zap size={12} fill="currentColor" /> Need Immediate Action
                            </h3>
                            <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 text-xs font-semibold border border-indigo-500/20">
                                {unreadNotifs.length} PENDING
                            </span>
                        </div>
                        
                        <div className="space-y-4">
                            {unreadNotifs.length === 0 ? (
                                <div className="p-5 border border-dashed border-white/5 rounded-2xl text-center opacity-30">
                                    <div className="text-xs text-gray-500">No pending directives</div>
                                </div>
                            ) : (
                                <AnimatePresence mode="popLayout">
                                    {unreadNotifs.map((n, idx) => (
                                        <NotificationItem key={n.notification_id} n={n} idx={idx} />
                                    ))}
                                </AnimatePresence>
                            )}
                        </div>
                    </div>

                    {/* Column 2: History */}
                    <div className="space-y-6">
                        <div className="flex items-center justify-between px-4">
                            <h3 className="text-xs text-gray-500 flex items-center gap-2">
                                <Clock size={12} /> Intelligence History
                            </h3>
                            <span className="px-2 py-0.5 rounded bg-white/5 text-gray-500 text-xs font-semibold border border-white/10">
                                {readNotifs.length} ARCHIVED
                            </span>
                        </div>

                        <div className="space-y-4">
                            {readNotifs.length === 0 ? (
                                <div className="p-5 border border-dashed border-white/5 rounded-2xl text-center opacity-30">
                                    <div className="text-xs text-gray-500">History empty</div>
                                </div>
                            ) : (
                                <AnimatePresence mode="popLayout">
                                    {readNotifs.map((n, idx) => (
                                        <NotificationItem key={n.notification_id} n={n} idx={idx} />
                                    ))}
                                </AnimatePresence>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
