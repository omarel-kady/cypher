import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, Circle, Trash2, X, CheckCircle2 } from 'lucide-react';
import { notificationsApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common';

export default function MyNotifications() {
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ['notifications'],
        queryFn: () => notificationsApi.list(50),
        refetchInterval: 30000,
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

    return (
        <div className="space-y-6 max-w-4xl mx-auto pb-16">
            <PageHeader 
                title="Your Notifications" 
                subtitle="Updates and alerts regarding your account and activity"
                actions={
                    unreadCount > 0 && (
                        <button
                            onClick={() => readAllMutation.mutate()}
                            className="btn-secondary text-sm flex items-center gap-2"
                            disabled={readAllMutation.isPending}
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            {readAllMutation.isPending ? 'Marking...' : 'Mark all as read'}
                        </button>
                    )
                }
            />

            <div className="card overflow-hidden">
                {isLoading ? (
                    <div className="p-12 flex justify-center"><LoadingSpinner /></div>
                ) : notifs.length === 0 ? (
                    <EmptyState 
                        icon={Bell} 
                        title="You're all caught up!" 
                        description="There are no notifications for you at this time." 
                    />
                ) : (
                    <div className="divide-y divide-gray-800/80">
                        {notifs.map(n => (
                            <div
                                key={n.notification_id}
                                className={`p-5 transition-colors ${!n.is_read ? 'bg-indigo-900/10' : 'hover:bg-gray-800/20'}`}
                            >
                                <div className="flex gap-4">
                                    <div className="pt-1">
                                        {!n.is_read ? (
                                            <Circle className="h-3 w-3 text-indigo-500 fill-indigo-500" />
                                        ) : (
                                            <Check className="h-3.5 w-3.5 text-gray-600" />
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-start justify-between gap-4">
                                            <p className={`text-base ${!n.is_read ? 'text-white font-medium' : 'text-gray-300'}`}>
                                                {n.title}
                                            </p>
                                            <p className="text-xs text-gray-500 whitespace-nowrap pt-1">
                                                {new Date(n.created_at).toLocaleString()}
                                            </p>
                                        </div>
                                        <p className="text-sm text-gray-400 mt-1.5 leading-relaxed">
                                            {n.message}
                                        </p>
                                        {!n.is_read && (
                                            <button
                                                onClick={() => readMutation.mutate(n.notification_id)}
                                                className="mt-3 text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
                                            >
                                                Mark as read
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
