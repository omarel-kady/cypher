import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Users, ShieldAlert, CheckCircle, XCircle, Search, Mail, UserCheck, ShieldOff, Zap, ArrowRight, Loader2, Clock, Activity, Ban, Send } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, EmptyState, StatusBadge } from '../../components/common'
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI'
import { toast } from 'react-toastify'
import { motion, AnimatePresence } from 'framer-motion'
import { ScrollReveal, StaggerChildren } from '../../components/animation'

const STATUS_TABS = [
    { label: 'All Users', value: 'All' },
    { label: 'Active Users', value: 'ACTIVE' },
    { label: 'Banned Users', value: 'BANNED' },
]

function PremiumUserCard({ user, onToggleStatus, isPending }) {
    const navigate = useNavigate();

    return (
        <motion.div
            whileHover={{ y: -3, scale: 1.01 }}
            onClick={() => navigate(`/admin/support?search=${user.email}`)}
            className="group relative bg-[#111214] border border-white/5 p-6 rounded-[32px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] flex flex-col h-full cursor-pointer"
        >
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 blur-[40px] group-hover:bg-indigo-500/10 transition-all pointer-events-none" />

            <div className="flex justify-between items-start mb-6 relative z-10">
                <div className="w-12 h-12 rounded-[20px] bg-indigo-600 flex items-center justify-center text-white font-semibold text-xl shadow-lg group-hover:scale-110 transition-transform overflow-hidden">
                    {user.logo_url ? <img src={user.logo_url} alt="" className="w-full h-full object-cover" /> : <div className="text-xl font-semibold text-white">{(user.username || user.full_name || '?')[0].toUpperCase()}</div>}
                </div>
                <div className="flex flex-col gap-1.5 items-end">
                    <div className="flex gap-2">
                        <button
                            onClick={(e) => { e.stopPropagation(); navigate(`/admin/notifications?email=${user.email}&name=${user.full_name || user.username}`); }}
                            className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all shadow-lg shadow-indigo-500/5 group/btn"
                            title="Send Message"
                        >
                            <Send size={14} className="group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
                        </button>
                        <StatusBadge status={user.is_active ? 'ACTIVE' : 'SUSPENDED'} />
                    </div>
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-widest leading-none">{user.user_type}</div>
                </div>
            </div>

            <div className="relative z-10 mb-6">
                <h3 className="text-lg font-semibold text-white tracking-tighter uppercase group-hover:text-indigo-400 transition-colors leading-none mb-1 truncate">{user.full_name || user.username}</h3>
                <div className="flex items-center gap-2 text-xs text-zinc-400 font-bold uppercase tracking-widest truncate min-w-0">
                    <Mail size={10} className="text-zinc-600 flex-shrink-0" /> <span className="truncate">{user.email}</span>
                </div>
            </div>

            <div className="space-y-3 relative z-10 mb-6">
                <div className="flex justify-between items-center py-3 border-b border-white/5 gap-2">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest flex items-center gap-2 flex-shrink-0 min-w-0 truncate"><Clock size={12} className="flex-shrink-0" /> <span className="truncate">Registered</span></span>
                    <span className="text-xs font-semibold text-zinc-300 uppercase flex-shrink-0">{new Date(user.created_at).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/5 gap-2">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest flex items-center gap-2 flex-shrink-0"><Zap size={12} /> Risk Score</span>
                    <div className="flex items-center gap-2">
                        <div className="h-1 w-12 bg-gray-900 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500" style={{ width: `${Math.min(user.abuse_score || 0, 100)}%` }} />
                        </div>
                        <span className="text-xs font-semibold text-indigo-400">{user.abuse_score || 0}</span>
                    </div>
                </div>
            </div>

            <div className="mt-auto relative z-10">
                <button
                    onClick={(e) => { e.stopPropagation(); onToggleStatus(user); }}
                    disabled={isPending}
                    className={`w-full py-3.5 rounded-2xl transition-all border text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-3 ${user.is_active
                            ? 'bg-red-500/5 hover:bg-red-600 border-red-500/20 text-red-500 hover:text-white shadow-lg shadow-red-500/5'
                            : 'bg-emerald-500/5 hover:bg-emerald-600 border-emerald-500/20 text-emerald-500 hover:text-white shadow-lg shadow-emerald-500/5'
                        }`}
                >
                    {isPending ? <Loader2 className="animate-spin" size={14} /> : (user.is_active ? <Ban size={14} /> : <UserCheck size={14} />)}
                    {user.is_active ? 'BAN USER' : 'RESTORE USER'}
                </button>
            </div>
        </motion.div>
    );
}

export default function AdminUsers() {
    const [activeTab, setActiveTab] = useState('All')
    const [search, setSearch] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const [page, setPage] = useState(1)
    const [modal, setModal] = useState(null)
    const [showOnlineOnly, setShowOnlineOnly] = useState(false)
    const qc = useQueryClient()

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search)
            setPage(1)
        }, 200)
        return () => clearTimeout(timer)
    }, [search])

    const { data, isLoading, isFetching } = useQuery({
        queryKey: ['admin-users', activeTab, debouncedSearch, page],
        queryFn: () => adminApi.getUsers({
            page,
            page_size: 20,
            search: debouncedSearch || undefined,
            is_active: activeTab === 'All' ? undefined : (activeTab === 'ACTIVE'),
        }),
        placeholderData: (prev) => prev,
    })

    // True while debounce is pending OR while the API call is in flight
    const isSearching = (search !== debouncedSearch) || (isFetching && !isLoading)

    const { data: statsData } = useQuery({
        queryKey: ['adminStats'],
        queryFn: () => adminApi.getStats().then(r => r.data),
        staleTime: 60_000,
    })

    const { data: onlineData } = useQuery({
        queryKey: ['adminOnlineUsers'],
        queryFn: () => adminApi.getOnlineUsers().then(r => r.data),
        refetchInterval: 30000,
    })
    const onlineUsers = onlineData?.online_users || [];

    const users = data?.data?.items ?? []
    const total = data?.data?.total ?? 0
    const pages = data?.data?.pages ?? 1

    const displayUsers = showOnlineOnly
        ? onlineUsers.map(u => ({ is_active: true, created_at: new Date().toISOString(), abuse_score: 0, logo_url: null, ...u }))
        : users

    const bannedCount = statsData?.banned_users_count ?? 0
    const newLast7 = statsData?.new_users_last_7_days ?? 0
    const newPrev7 = statsData?.new_users_prev_7_days ?? 0
    const newUsersTrend = newPrev7 === 0
        ? (newLast7 > 0 ? '+100%' : '0%')
        : `${newLast7 >= newPrev7 ? '+' : ''}${Math.round(((newLast7 - newPrev7) / newPrev7) * 100)}%`
    const atRisk = statsData?.high_abuse_users ?? 0

    const statusMutation = useMutation({
        mutationFn: ({ userId, isActive }) =>
            adminApi.setUserStatus(userId, { is_active: isActive }),
        onSuccess: () => {
            toast.success('User status updated')
            setModal(null)
            qc.invalidateQueries(['admin-users'])
        },
        onError: err => toast.error(err.response?.data?.detail || 'Verification failed'),
    })

    if (isLoading) {
        return (
            <div className="space-y-10">
                <div className="grid grid-cols-4 gap-6 h-48">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-3xl" />)}
                </div>
                <div className="grid grid-cols-4 gap-6">
                    {Array(8).fill(0).map((_, i) => <PremiumShimmer key={i} h="320px" className="rounded-[32px]" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10 leading-none">
            <ScrollReveal once={false} delay={0.05} distance={20}>
            <PageHeader title="User Management" subtitle="Manage all platform users, their security scores, and account status." />
            </ScrollReveal>

            <ScrollReveal once={false} delay={0.1} distance={20}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatBox title="Active Users" value={total} icon={Users} color="indigo" trend="SYNCED" />
                <PremiumStatBox title="New Users (7d)" value={`+${newLast7}`} icon={Zap} color="emerald" trend={newUsersTrend} />
                <PremiumStatBox title="At Risk" value={atRisk} icon={ShieldAlert} color="amber" trend={atRisk > 0 ? 'WARNING' : 'OK'} />
                <PremiumStatBox title="Banned" value={bannedCount > 999 ? `${(bannedCount / 1000).toFixed(1)}k` : bannedCount} icon={XCircle} color="red" trend={bannedCount > 0 ? `-${bannedCount}` : '0'} />
            </div>
            </ScrollReveal>

            <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
                <div className="flex flex-wrap gap-2 p-2 bg-black/40 border border-white/5 rounded-[24px] w-fit overflow-x-auto no-scrollbar">
                    {STATUS_TABS.map(tab => (
                        <button
                            key={tab.value}
                            onClick={() => { setActiveTab(tab.value); setPage(1); setShowOnlineOnly(false) }}
                            className={`flex items-center gap-3 px-6 py-3.5 rounded-full text-xs font-semibold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === tab.value && !showOnlineOnly
                                    ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20'
                                    : 'text-zinc-400 hover:text-white'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                    <button
                        onClick={() => { setShowOnlineOnly(v => !v); setPage(1) }}
                        className={`flex items-center gap-2 px-6 py-3.5 rounded-full text-xs font-semibold uppercase tracking-widest transition-all whitespace-nowrap ${showOnlineOnly
                            ? 'bg-emerald-600 text-white shadow-xl shadow-emerald-600/20'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                    >
                        <span className="relative flex h-2 w-2 flex-shrink-0">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                        </span>
                        {onlineUsers.length} Online
                    </button>
                </div>

                <div className="relative group w-full lg:w-96">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-indigo-400 transition-colors" size={18} />
                    <input
                        type="text"
                        placeholder="Search users..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="bg-black/60 border border-white/5 rounded-2xl pl-14 pr-10 py-4 text-xs font-semibold outline-none focus:border-indigo-500/50 transition-all w-full placeholder-zinc-500 text-white shadow-2xl"
                    />
                    {isSearching && (
                        <Loader2 size={15} className="absolute right-4 top-1/2 -translate-y-1/2 text-indigo-400 animate-spin" />
                    )}
                </div>
            </div>

            {displayUsers.length === 0 && !isSearching ? (
                <EmptyState icon={Users} title={showOnlineOnly ? 'No users online' : 'No users found'} description={showOnlineOnly ? 'There are no members currently online.' : 'Adjust your filters to find specific users.'} />
            ) : (
                <StaggerChildren className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 transition-opacity duration-150 ${isSearching ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                    {displayUsers.map((u) => (
                        <StaggerChildren.Item key={u.user_id} className="h-full">
                            <PremiumUserCard
                                user={u}
                                onToggleStatus={(user) => setModal({ user, action: user.is_active ? 'ban' : 'restore' })}
                                isPending={statusMutation.isPending}
                            />
                        </StaggerChildren.Item>
                    ))}
                </StaggerChildren>
            )}

            {!showOnlineOnly && pages > 1 && (
                <div className="flex items-center justify-center gap-8 pt-10 border-t border-white/5">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-4 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-xl border border-white/10 transition-all"><ArrowRight size={20} className="text-white rotate-180" /></button>
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-[0.3em]">Page {page} of {pages}</div>
                    <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages} className="p-4 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-xl border border-white/10 transition-all"><ArrowRight size={20} className="text-white" /></button>
                </div>
            )}

            <AnimatePresence>
                {modal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
                        <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="bg-[#111214] border border-white/10 rounded-[40px] p-10 max-w-sm w-full shadow-2xl relative overflow-hidden">
                            <div className={`absolute top-0 right-0 w-64 h-64 ${modal.action === 'ban' ? 'bg-red-500/5' : 'bg-emerald-500/5'} blur-[80px] pointer-events-none`} />

                            <h3 className="text-2xl font-semibold text-white tracking-tighter uppercase mb-3 text-center">Update User Status</h3>
                            <p className="text-sm text-gray-400 font-medium leading-relaxed mb-10 text-center">
                                {modal.action === 'ban' ? `Ban the user "${modal.user.full_name || modal.user.username}"?` : `Restore account access for "${modal.user.full_name || modal.user.username}"?`}
                            </p>

                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={() => statusMutation.mutate({ userId: modal.user.user_id, isActive: modal.action === 'restore' })}
                                    disabled={statusMutation.isPending}
                                    className={`w-full py-5 rounded-[24px] text-xs font-semibold uppercase tracking-widest shadow-2xl transition-all flex items-center justify-center gap-4 ${modal.action === 'ban' ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/30' : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'}`}
                                >
                                    {statusMutation.isPending ? <Loader2 className="animate-spin" size={18} /> : (modal.action === 'ban' ? 'BAN USER' : 'RESTORE USER')}
                                </button>
                                <button onClick={() => setModal(null)} className="w-full py-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-[20px] text-xs font-semibold uppercase tracking-widest border border-white/5 transition-all text-center">CANCEL</button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    )
}
