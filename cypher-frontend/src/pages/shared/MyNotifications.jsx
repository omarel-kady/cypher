import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, Circle, CheckCircle2, Zap, Clock, ShieldAlert } from 'lucide-react';
import { notificationsApi } from '../../api';
import { PageHeader, EmptyState } from '../../components/common';
import { PremiumCard, PremiumShimmer } from '../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';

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

    const readMutation = useMutation({
        mutationFn: (id) => notificationsApi.markRead(id),
        onSuccess: () => queryClient.invalidateQueries(['notifications']),
    });

    const readAllMutation = useMutation({
        mutationFn: () => notificationsApi.markAllRead(),
        onSuccess: () => queryClient.invalidateQueries(['notifications']),
    });

    if (isError) {
        return (
            <div className="pb-20 space-y-10">
                <PageHeader title="Notification Stream Offline" subtitle="Could not synchronize with the alert dispatcher." />
                <EmptyState 
                    icon={ShieldAlert} 
                    title="Handshake Failed" 
                    description="The server returned an error while retrieving your alerts. Please verify your connection."
                    action={<button onClick={() => refetch()} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-black text-xs uppercase tracking-widest">Retry Connection</button>}
                />
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader 
                title="Mission Intelligence" 
                subtitle={`You have ${unreadCount} unread transmissions requiring your attention.`}
                actions={
                    unreadCount > 0 && (
                        <button
                            onClick={() => readAllMutation.mutate()}
                            className="px-6 py-3 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:border-indigo-500 transition-all flex items-center gap-2 group"
                            disabled={readAllMutation.isPending}
                        >
                            <CheckCircle2 className="h-4 w-4 group-hover:scale-110 transition-transform" />
                            {readAllMutation.isPending ? 'SYNCHRONIZING...' : 'ACKNOWLEDGE ALL'}
                        </button>
                    )
                }
            />

            <PremiumCard title="Operation Stream" icon={Bell}>
                <div className="space-y-4">
                    {isLoading ? (
                        <div className="space-y-4">
                            {Array(5).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-24 rounded-[32px]" />)}
                        </div>
                    ) : notifs.length === 0 ? (
                        <div className="py-40 text-center opacity-10">
                            <Zap size={80} className="mx-auto mb-6" />
                            <div className="font-black text-xl uppercase tracking-tighter">No Active Signals Detected</div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <AnimatePresence mode="popLayout">
                                {notifs.map((n, idx) => (
                                    <motion.div
                                        layout
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: idx * 0.05 }}
                                        key={n.notification_id}
                                        className={`group relative p-8 rounded-[32px] border transition-all duration-300 flex gap-6 ${
                                            !n.is_read 
                                            ? 'bg-indigo-500/[0.03] border-indigo-500/20 shadow-[0_10px_30px_rgba(94,106,210,0.1)]' 
                                            : 'bg-black/40 border-white/5 hover:border-white/10'
                                        }`}
                                    >
                                        <div className="pt-1 relative">
                                            {!n.is_read ? (
                                                <>
                                                    <div className="absolute inset-0 bg-indigo-500 blur-md opacity-50 scale-150 animate-pulse" />
                                                    <Circle className="h-4 w-4 text-indigo-400 fill-indigo-400 relative z-10" />
                                                </>
                                            ) : (
                                                <Check className="h-4 w-4 text-gray-700" />
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-start justify-between gap-6">
                                                <div>
                                                    <h4 className={`text-base tracking-tight ${!n.is_read ? 'text-white font-black' : 'text-gray-200 font-black'}`}>
                                                        {n.title}
                                                    </h4>
                                                    <div className="flex items-center gap-4 mt-2">
                                                        <div className="flex items-center gap-1.5 text-[9px] font-black text-indigo-400/80 uppercase tracking-widest">
                                                            <Clock size={10} />
                                                            {new Date(n.created_at).toLocaleString()}
                                                        </div>
                                                        {!n.is_read && (
                                                            <div className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 text-[8px] font-black uppercase tracking-widest rounded border border-indigo-500/20">
                                                                New Transmission
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                {!n.is_read && (
                                                    <button
                                                        onClick={() => readMutation.mutate(n.notification_id)}
                                                        className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest text-indigo-400 transition-all opacity-0 group-hover:opacity-100"
                                                    >
                                                        Acknowledge
                                                    </button>
                                                )}
                                            </div>
                                            <p className={`text-sm mt-4 leading-relaxed ${!n.is_read ? 'text-gray-300 font-medium' : 'text-gray-400 font-bold'}`}>
                                                {n.message}
                                            </p>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    )}
                </div>
            </PremiumCard>
        </div>
    );
}
