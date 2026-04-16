import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import {
    Users, Search, ChevronLeft, ChevronRight,
    ShieldOff, ShieldCheck, Mail, Phone, Lock, AlertTriangle, Clock, ExternalLink, Zap, Globe, ShieldAlert, Loader2
} from 'lucide-react';
import { adminApi } from '../../api';
import { PageHeader, EmptyState, StatusBadge } from '../../components/common.jsx';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';

const ROLE_TABS = [
    { label: 'Total Base',    value: undefined       },
    { label: 'Researchers',   value: 'RESEARCHER'    },
    { label: 'Organizations', value: 'ORG_MEMBER'    },
    { label: 'Triage Node',   value: 'STAFF'         },
    { label: 'Command Hub',   value: 'ADMIN'         },
    { label: 'Anomalies',     value: '__HIGH_RISK__'  },
];

function abuseColor(score) {
    if (score > 70) return 'text-red-500';
    if (score > 40) return 'text-amber-500';
    return 'text-gray-600';
}

function PremiumUserCard({ u, onBan, isPending, onViewSupport }) {
    const isResearcher = u.user_type === 'RESEARCHER';
    
    return (
        <motion.div
            whileHover={{ y: -5, scale: 1.02 }}
            className={`group relative bg-[#111214] border border-white/5 p-8 rounded-[40px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col h-full cursor-pointer ${!u.is_active ? 'opacity-60 grayscale-[0.5]' : ''}`}
            onClick={() => onViewSupport(u.email)}
        >
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[50px] group-hover:bg-indigo-500/10 transition-all pointer-events-none" />
            
            <div className="flex justify-between items-start mb-8 relative z-10">
                <div className="w-16 h-16 rounded-[24px] bg-black/40 border border-white/5 flex items-center justify-center text-3xl font-black text-white shadow-inner shadow-indigo-500/10 group-hover:rotate-6 transition-transform">
                    {(u.full_name || u.username)[0].toUpperCase()}
                </div>
                <div className="flex flex-col gap-2 items-end">
                    <div className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border border-white/5 ${u.user_type === 'ADMIN' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : u.user_type === 'STAFF' ? 'bg-violet-500/10 text-violet-400 border-violet-500/20' : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'}`}>
                        {u.user_type}
                    </div>
                    <div className={`flex items-center gap-2 text-[9px] font-black uppercase tracking-widest ${u.is_active ? 'text-emerald-500' : 'text-red-500'}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-red-500 shadow-[0_0_8px_#ef4444]'} animate-pulse`} />
                        {u.is_active ? 'Active' : 'Banned'}
                    </div>
                </div>
            </div>

            <div className="relative z-10 mb-8">
                <h3 className="text-xl font-black text-white tracking-tighter uppercase group-hover:text-indigo-400 transition-colors leading-none mb-2">{u.full_name || u.username}</h3>
                <div className="flex items-center gap-2 text-[10px] text-gray-600 font-black uppercase tracking-widest">
                    <Mail size={12} className="text-gray-800" /> {u.email}
                </div>
            </div>

            <div className="space-y-4 relative z-10 mb-10">
                <div className="flex justify-between items-center py-4 border-b border-white/5">
                    <span className="text-[10px] font-black text-gray-700 uppercase tracking-widest flex items-center gap-2">
                        <AlertTriangle size={14} className={abuseColor(u.abuse_score)} /> ABUSE_SCORE
                    </span>
                    <span className={`text-base font-black ${abuseColor(u.abuse_score)}`}>{u.abuse_score || 0}</span>
                </div>
                <div className="flex justify-between items-center py-4 border-b border-white/5">
                    <span className="text-[10px] font-black text-gray-700 uppercase tracking-widest flex items-center gap-2">
                        <Clock size={14} /> LAST_SIGNAL
                    </span>
                    <span className="text-[11px] font-black text-white uppercase">{u.last_login ? new Date(u.last_login).toLocaleDateString() : 'NEVER'}</span>
                </div>
            </div>

            <div className="mt-auto grid grid-cols-2 gap-3 relative z-10">
                <button
                    onClick={(e) => { e.stopPropagation(); onBan(u, !u.is_active); }}
                    disabled={isPending}
                    className={`py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest border transition-all ${u.is_active ? 'bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white border-red-500/20' : 'bg-emerald-500/10 hover:bg-emerald-600 text-emerald-500 hover:text-white border-emerald-500/20'}`}
                >
                    {u.is_active ? 'TERMINATE' : 'RESTORE'}
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); onViewSupport(u.email); }}
                    className="py-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl transition-all border border-white/5 text-[10px] font-black uppercase tracking-widest"
                >
                    SUPPORT_NEXUS
                </button>
            </div>
        </motion.div>
    );
}

export default function AdminUsers() {
    const qc          = useQueryClient();
    const navigate     = useNavigate();

    const [page, setPage]         = useState(1);
    const [search, setSearch]     = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [roleFilter, setRoleFilter]   = useState(undefined);
    const [statusFilter, setStatusFilter] = useState(undefined);
    const [confirmBan, setConfirmBan]   = useState(null);

    const handleSearch = useCallback((val) => {
        setSearch(val);
        clearTimeout(window._searchTimer);
        window._searchTimer = setTimeout(() => {
            setDebouncedSearch(val);
            setPage(1);
        }, 350);
    }, []);

    const isHighRiskTab = roleFilter === '__HIGH_RISK__';

    const { data, isLoading } = useQuery({
        queryKey: ['adminUsers', page, debouncedSearch, roleFilter, statusFilter],
        queryFn: () => {
            if (isHighRiskTab) {
                return adminApi.getHighRiskUsers({ page, page_size: 15 }).then(r => r.data);
            }
            return adminApi.getUsers({
                page,
                page_size: 15,
                ...(debouncedSearch && { search: debouncedSearch }),
                ...(roleFilter      && { user_type: roleFilter }),
                ...(statusFilter    && { status: statusFilter }),
            }).then(r => r.data);
        },
        keepPreviousData: true,
        staleTime: 30_000,
    });

    const banMutation = useMutation({
        mutationFn: ({ userId, isActive, reason }) =>
            adminApi.setUserStatus(userId, { is_active: isActive, reason }),
        onSuccess: (_, vars) => {
            toast.success(vars.isActive ? 'Node activated.' : 'Node decommissioned.');
            qc.invalidateQueries({ queryKey: ['adminUsers'] });
            qc.invalidateQueries({ queryKey: ['adminStats'] });
            setConfirmBan(null);
        },
        onError: (err) => {
            toast.error(err.userMessage ?? 'Failed to update structural status.');
            setConfirmBan(null);
        },
    });

    const users = data?.items ?? [];
    const total = data?.total ?? 0;
    const pages = data?.pages ?? 1;

    if (isLoading) {
        return (
            <div className="space-y-10">
                <div className="grid grid-cols-4 gap-6 h-48">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-3xl" />)}
                </div>
                <div className="grid grid-cols-3 gap-10">
                    {Array(6).fill(0).map((_, i) => <PremiumShimmer key={i} h="400px" className="rounded-[48px]" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader title="Identity Orchestration Hub" subtitle="Structural oversight of autonomous agents and high-clearance administrative nodes." />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatBox title="Active Identities" value={total} icon={Users} color="indigo" trend="SYNCED" />
                <PremiumStatBox title="Risk Anomalies" value={users.filter(u => (u.abuse_score || 0) > 40).length} icon={ShieldAlert} color="red" trend="SURVEIL" />
                <PremiumStatBox title="Verified Handshakes" value={users.filter(u => u.is_verified).length} icon={ShieldCheck} color="emerald" trend="SECURE" />
                <PremiumStatBox title="Global Signals" value="SYNC" icon={Globe} color="blue" trend="LIVE" />
            </div>

            <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
                <div className="flex gap-2 p-2 bg-black/40 border border-white/5 rounded-[32px] w-fit overflow-x-auto no-scrollbar">
                    {ROLE_TABS.map(tab => (
                        <button
                            key={tab.label}
                            onClick={() => { setRoleFilter(tab.value); setPage(1); }}
                            className={`flex items-center gap-3 px-8 py-4 rounded-full text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                                roleFilter === tab.value
                                    ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20'
                                    : 'text-gray-500 hover:text-white'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                
                <div className="relative group w-full lg:w-96">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-700 group-focus-within:text-indigo-400 transition-colors" size={18} />
                    <input 
                        type="text" 
                        placeholder="TRACE_IDENTITY..." 
                        value={search}
                        onChange={(e) => handleSearch(e.target.value)}
                        className="bg-black/60 border border-white/5 rounded-2xl pl-14 pr-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] outline-none focus:border-indigo-500/50 transition-all w-full placeholder-gray-800 text-white shadow-2xl"
                    />
                </div>
            </div>

            {users.length === 0 ? (
                <EmptyState icon={Users} title="Zero identities found" description="No structural entities detected matching current trace parameters." />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                    {users.map((u, idx) => (
                        <PremiumUserCard
                            key={u.user_id}
                            u={u}
                            isPending={banMutation.isPending}
                            onBan={(user, newStatus) => setConfirmBan({ user, newStatus })}
                            onViewSupport={(email) => navigate(`/admin/support?search=${encodeURIComponent(email)}`)}
                        />
                    ))}
                </div>
            )}

            {pages > 1 && (
                <div className="flex items-center justify-center gap-8 pt-10 border-t border-white/5">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-5 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-2xl border border-white/10 transition-all"><ChevronLeft size={24} className="text-white" /></button>
                    <div className="text-[12px] font-black text-gray-500 uppercase tracking-[0.3em]">Identity Segment {page} of {pages}</div>
                    <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages} className="p-5 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-2xl border border-white/10 transition-all"><ChevronRight size={24} className="text-white" /></button>
                </div>
            )}

            <AnimatePresence>
                {confirmBan && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
                        <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="bg-[#111214] border border-white/10 rounded-[48px] p-12 max-w-lg w-full shadow-2xl relative overflow-hidden">
                            <div className={`absolute top-0 right-0 w-80 h-80 ${confirmBan.newStatus ? 'bg-emerald-500/5' : 'bg-red-500/5'} blur-[100px] pointer-events-none`} />
                            
                            <h3 className="text-3xl font-black text-white tracking-tighter uppercase mb-2 text-center">Identity Update</h3>
                            <p className="text-sm text-gray-400 font-medium leading-relaxed mb-10 text-center">
                                {confirmBan.newStatus ? `Restore structural access for agent "${confirmBan.user.full_name || confirmBan.user.username}"?` : `Permanent decommissioning of identity "${confirmBan.user.full_name || confirmBan.user.username}"?`}
                            </p>

                            <div className="flex flex-col gap-4">
                                <button
                                    onClick={() => banMutation.mutate({ userId: confirmBan.user.user_id, isActive: confirmBan.newStatus })}
                                    disabled={banMutation.isPending}
                                    className={`w-full py-6 rounded-[32px] text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl transition-all flex items-center justify-center gap-4 ${confirmBan.newStatus ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30' : 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/30'}`}
                                >
                                    {banMutation.isPending ? <Loader2 className="animate-spin" size={20} /> : (confirmBan.newStatus ? 'RESTORE_SIGNAL' : 'TERMINATE_IDENTITY')}
                                </button>
                                <button onClick={() => setConfirmBan(null)} className="w-full py-5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-[24px] text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all text-center">ABORT_COMMAND</button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
