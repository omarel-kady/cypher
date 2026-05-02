import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, CheckCircle2, Circle, Trash2, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { notificationsApi } from '../api/index';
import { LoadingSpinner } from './common';
import { useAuthStore } from '../store/authStore';

export function NotificationBell() {
    const [isOpen, setIsOpen] = useState(false);
    const [sseConnected, setSseConnected] = useState(false);
    const dropdownRef = useRef(null);
    const esRef = useRef(null);
    const queryClient = useQueryClient();
    const token = useAuthStore(s => s.token);

    const { data, isLoading } = useQuery({
        queryKey: ['notifications'],
        queryFn: () => notificationsApi.list(20),
        refetchInterval: 30000, // Poll every 30s
    });

    const notifs = data?.data?.items || [];
    const unreadCount = data?.data?.unread_count || 0;

    // SSE connection for real-time notifications
    useEffect(() => {
        if (!token) return;
        const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
        const es = new EventSource(`${baseUrl}/notifications/stream?token=${token}`);
        esRef.current = es;

        es.onopen = () => setSseConnected(true);

        es.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                queryClient.invalidateQueries(['notifications']);
                toast.info(data.title || data.message || 'New notification', { position: 'bottom-right' });
            } catch {
                // ignore parse errors
            }
        };

        es.onerror = () => {
            setSseConnected(false);
            es.close();
            esRef.current = null;
            // Fall back to polling via existing useQuery
        };

        return () => {
            es.close();
            esRef.current = null;
            setSseConnected(false);
        };
    }, [token]);

    const readMutation = useMutation({
        mutationFn: (id) => notificationsApi.markRead(id),
        onSuccess: () => queryClient.invalidateQueries(['notifications']),
    });

    const readAllMutation = useMutation({
        mutationFn: () => notificationsApi.markAllRead(),
        onSuccess: () => queryClient.invalidateQueries(['notifications']),
    });

    // Handle click outside to close
    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 rounded-full hover:bg-gray-800 transition-colors relative"
                aria-label="Notifications"
            >
                <Bell className="h-5 w-5 text-gray-300 hover:text-white" />
                {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 h-2.5 w-2.5 bg-red-500 rounded-full ring-2 ring-[#0a0e1a]"></span>
                )}
                {/* SSE connection status indicator */}
                <div className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${
                    sseConnected ? 'bg-emerald-400' : 'bg-zinc-600'
                } transition-colors`} />
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#131b2f] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col">
                    {/* Header */}
                    <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#1a233a]">
                        <h3 className="font-semibold text-white">Notifications</h3>
                        {unreadCount > 0 && (
                            <button
                                onClick={() => readAllMutation.mutate()}
                                className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1"
                            >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Mark all read
                            </button>
                        )}
                    </div>

                    {/* Body */}
                    <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                        {isLoading ? (
                            <div className="p-6 flex justify-center"><LoadingSpinner size="sm" /></div>
                        ) : notifs.length === 0 ? (
                            <div className="p-8 text-center text-gray-400">
                                <Bell className="h-8 w-8 mx-auto mb-3 opacity-20" />
                                <p className="text-sm">You have no matching notifications.</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-white/5">
                                {notifs.map(n => (
                                    <div
                                        key={n.notification_id}
                                        className={`p-4 transition-colors ${!n.is_read ? 'bg-indigo-500/5' : 'hover:bg-white/5'}`}
                                    >
                                        <div className="flex gap-3">
                                            <div className="pt-0.5">
                                                {!n.is_read ? (
                                                    <Circle className="h-2.5 w-2.5 text-indigo-500 fill-indigo-500" />
                                                ) : (
                                                    <Check className="h-3 w-3 text-gray-600" />
                                                )}
                                            </div>
                                            <div className="flex-1 space-y-1">
                                                <p className={`text-sm ${!n.is_read ? 'text-white font-medium' : 'text-gray-300'}`}>
                                                    {n.title}
                                                </p>
                                                <p className="text-xs text-gray-400 line-clamp-2">
                                                    {n.message}
                                                </p>
                                                <p className="text-[10px] text-gray-500 mt-2">
                                                    {new Date(n.created_at).toLocaleString()}
                                                </p>
                                            </div>
                                            {!n.is_read && (
                                                <button
                                                    onClick={() => readMutation.mutate(n.notification_id)}
                                                    className="h-fit p-1 rounded hover:bg-white/10 text-gray-500 hover:text-white transition-colors"
                                                    title="Mark as read"
                                                >
                                                    <X className="h-4 w-4" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    {/* Footer */}
                    <div className="p-3 border-t border-white/10 text-center bg-[#1a233a]/50">
                        <button 
                            className="text-xs text-gray-400 hover:text-white"
                            onClick={() => setIsOpen(false)}
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
