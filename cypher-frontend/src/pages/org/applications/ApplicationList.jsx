import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { programsApi, applicationsApi, usersApi } from '../../../api';
import { PageHeader, StatusBadge, EmptyState } from '../../../components/common';
import { Users, CheckCircle, XCircle, Star, Bug, Target, Mail, UserPlus, ChevronLeft, ChevronRight, Lock, Shield, Zap, Search, Globe, Fingerprint, ArrowRight, Loader2, ChevronDown, Plus, X, ShieldCheck, Clock } from 'lucide-react';
import { toast } from 'react-toastify';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';

function StatPill({ icon: Icon, label, value, color = 'text-indigo-400' }) {
    return (
        <div className="flex items-center gap-1.5 px-3 py-1 bg-white/[0.03] border border-white/5 rounded-full">
            <Icon size={12} className={color} />
            <span className="text-[9px] font-black text-indigo-400/60 uppercase tracking-widest">{label}:</span>
            <span className={`text-[9px] font-black uppercase tracking-widest ${color}`}>{value ?? '—'}</span>
        </div>
    );
}

function ResearcherCard({ app, onSelect, onReject, onCancelSelection }) {
    const r = app.researcher || {};
    const revealed = app.identity_revealed;

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="group px-4 sm:px-8 py-5 sm:py-6 bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-[24px] sm:rounded-[32px] transition-all flex flex-col xl:flex-row xl:items-center justify-between gap-6 sm:gap-8"
        >
            <div className="flex items-center gap-4 sm:gap-6">
                <div className="relative shrink-0">
                    {revealed && r.profile_pic_url ? (
                        <img
                            src={r.profile_pic_url}
                            alt={r.real_name}
                            className="h-12 w-12 sm:h-16 sm:w-16 rounded-[16px] sm:rounded-[20px] object-cover border-2 border-indigo-500/20 shadow-xl shadow-indigo-500/10"
                        />
                    ) : (
                        <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-[16px] sm:rounded-[20px] bg-gradient-to-br from-[#1a1c1e] to-[#0a0b0c] border border-white/10 flex items-center justify-center shadow-inner relative overflow-hidden">
                            <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                            {revealed ? (
                                <span className="text-lg sm:text-xl font-black text-white">{r.real_name?.[0] ?? '?'}</span>
                            ) : (
                                <Fingerprint className="text-gray-700 group-hover:text-indigo-400/40 transition-colors" size={24} />
                            )}
                        </div>
                    )}
                    {revealed && (
                        <div className="absolute -bottom-1 -right-1 p-0.5 sm:p-1 bg-[#0a0a0b] rounded-full border border-white/5 shadow-lg">
                            <ShieldCheck className="text-emerald-500" size={10} />
                        </div>
                    )}
                </div>

                <div className="space-y-3 min-w-0">
                    <div className="truncate">
                        {revealed ? (
                            <div className="flex flex-col">
                                <span className="text-xs sm:text-sm font-black text-white uppercase tracking-tight group-hover:text-indigo-400 transition-colors leading-none mb-1 truncate">{r.real_name}</span>
                                <span className="text-[8px] sm:text-[9px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-1 truncate">
                                    <Mail size={10} className="shrink-0" /> {r.real_email}
                                </span>
                            </div>
                        ) : (
                            <div className="flex flex-col">
                                <span className="text-xs sm:text-sm font-black text-white font-mono uppercase tracking-tight group-hover:text-indigo-400 transition-colors leading-none mb-1 truncate">{r.hacker_alias}</span>
                                <span className="text-[8px] sm:text-[9px] font-black text-gray-600 uppercase tracking-widest truncate">Structural Identity Obfuscated</span>
                            </div>
                        )}
                    </div>
                    
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        <StatPill icon={Star} label="REP" value={r.reputation_score ? `${r.reputation_score}` : '0'} color="text-amber-400" />
                        <StatPill icon={Bug} label="BUGS" value={r.bugs_found ?? 0} color="text-emerald-400" />
                        <StatPill icon={Target} label="ACC" value={r.cvss_accuracy_pct != null ? `${r.cvss_accuracy_pct}%` : '---'} color="text-blue-400" />
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-10 xl:gap-12 pt-4 sm:pt-0 border-t border-white/5 xl:border-none">
                <div className="text-left sm:text-center">
                    <div className="text-[8px] sm:text-[9px] font-black text-indigo-400/40 uppercase tracking-widest mb-1 sm:mb-1.5">Submitted</div>
                    <div className="text-[9px] sm:text-[10px] font-black text-white uppercase tracking-widest">{new Date(app.created_at).toLocaleDateString()}</div>
                </div>
                
                <div className="text-left sm:text-center">
                    <div className="text-[8px] sm:text-[9px] font-black text-indigo-400/40 uppercase tracking-widest mb-1 sm:mb-1.5">Lifecycle</div>
                    <StatusBadge status={app.status} />
                </div>

                <div className="flex items-center gap-3 ml-auto xl:ml-6 min-w-[140px] sm:min-w-[200px] justify-end">
                    {app.status === 'PENDING' && (
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => onSelect(app.application_id)}
                                className="px-4 sm:px-6 py-2.5 sm:py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg sm:rounded-xl text-[8px] sm:text-[9px] font-black uppercase tracking-widest transition-all shadow-lg shadow-indigo-600/20"
                            >
                                GRANT
                            </button>
                            <button
                                onClick={() => onReject(app.application_id)}
                                className="px-4 sm:px-6 py-2.5 sm:py-3 bg-white/5 hover:bg-red-500/10 text-gray-500 hover:text-red-400 rounded-lg sm:rounded-xl text-[8px] sm:text-[9px] font-black uppercase tracking-widest transition-all border border-white/5"
                            >
                                REJECT
                            </button>
                        </div>
                    )}
                    {app.status === 'SELECTED' && (
                        <div className="flex flex-col items-end gap-1.5">
                            <span className="text-amber-400 text-[8px] sm:text-[9px] font-black uppercase tracking-widest flex items-center gap-2">
                                <span className="h-1 w-1 sm:h-1.5 sm:w-1.5 rounded-full bg-amber-400 animate-pulse" />
                                Handshake
                            </span>
                            <button
                                onClick={() => onCancelSelection(app.application_id)}
                                className="text-[8px] text-gray-600 hover:text-red-400 font-black uppercase tracking-widest transition-colors border-b border-white/5"
                            >
                                TERMINATE
                            </button>
                        </div>
                    )}
                    {(app.status === 'ACTIVE' || revealed) && (
                        <div className="flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg sm:rounded-xl text-emerald-400 text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
                            <CheckCircle size={12} className="shrink-0" /> <span className="truncate">ACTIVE NODE</span>
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}

function ResearcherBrowserModal({ programId, existingApplications, onClose, onInvited }) {
    const [page, setPage] = useState(1);
    const [invitedIds, setInvitedIds] = useState(() => {
        const active = (existingApplications || [])
            .filter(a => !['REJECTED', 'WITHDRAWN'].includes(a.status))
            .map(a => a.researcher?.researcher_id)
            .filter(Boolean);
        return new Set(active);
    });
    const [inviting, setInviting] = useState(null);

    const PAGE_SIZE = 10;
    const { data, isLoading } = useQuery({
        queryKey: ['topResearchers', page],
        queryFn: async () => {
            const res = await usersApi.getTopResearchers({ page, page_size: PAGE_SIZE });
            return res.data;
        },
    });

    const researchers = data?.items || [];
    const totalPages = data?.pages || 1;

    const handleInvite = async (researcherId) => {
        setInviting(researcherId);
        try {
            await applicationsApi.directInvite(programId, researcherId);
            toast.success('Invitation sent — awaiting researcher\'s decision.');
            setInvitedIds(prev => new Set([...prev, researcherId]));
            onInvited();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to send invitation');
        } finally {
            setInviting(null);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xl leading-none">
            <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-[#0f1113] border border-white/5 rounded-[48px] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden leading-none"
            >
                <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 blur-[120px] pointer-events-none" />
                
                <div className="p-6 sm:p-10 border-b border-white/5 flex items-center justify-between relative z-10 shrink-0">
                    <div className="flex items-center gap-4 sm:gap-6 leading-none">
                        <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-2xl sm:rounded-3xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                            <UserPlus size={24} className="sm:size-28" />
                        </div>
                        <div className="leading-none">
                            <h2 className="text-lg sm:text-2xl font-black text-white uppercase tracking-tighter mb-1.5 sm:mb-2 italic">Elite Procurement</h2>
                            <p className="text-[8px] sm:text-[10px] font-black text-gray-500 uppercase tracking-widest">GLOBAL OVERWATCH REGISTRY</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 sm:p-4 hover:bg-white/5 rounded-xl sm:rounded-2xl text-gray-700 hover:text-white transition-all leading-none">
                        <X size={20} className="sm:size-24" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 sm:p-10 relative z-10">
                    {isLoading ? (
                        <div className="space-y-4">
                            {Array(5).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-20 sm:h-24 rounded-2xl sm:rounded-3xl" />)}
                        </div>
                    ) : researchers.length === 0 ? (
                        <EmptyState icon={Users} title="NO REGISTERED NODES DETECTED" description="Registry synchronization failed to locate active researcher signatures." />
                    ) : (
                        <div className="space-y-3">
                            {researchers.map((r) => {
                                const alreadyInvited = invitedIds.has(r.researcher_id);
                                const isThisInviting = inviting === r.researcher_id;
                                return (
                                    <div
                                        key={r.researcher_id}
                                        className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 p-5 sm:p-6 rounded-[24px] sm:rounded-[32px] border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition-all group"
                                    >
                                        <div className="flex items-center gap-4 flex-1">
                                            <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl bg-[#0a0b0d] border border-white/10 flex items-center justify-center relative overflow-hidden shrink-0">
                                                <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                <Fingerprint size={24} className="text-gray-700 group-hover:text-indigo-400/40 transition-colors" />
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <div className="text-xs sm:text-sm font-black text-white font-mono uppercase tracking-tight group-hover:text-indigo-400 transition-colors mb-2 truncate">{r.hacker_alias}</div>
                                                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                                                    <StatPill icon={Star} label="REP" value={r.reputation_score} color="text-amber-400" />
                                                    <StatPill icon={Bug} label="BUGS" value={r.bugs_found ?? 0} color="text-emerald-400" />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 pt-3 sm:pt-0 border-t sm:border-none border-white/5">
                                            <div className="text-left sm:text-right shrink-0">
                                                <div className="text-[8px] sm:text-[9px] font-black text-indigo-400/40 uppercase tracking-widest mb-0.5">Area</div>
                                                <div className="text-[9px] sm:text-[10px] font-black text-gray-500 uppercase tracking-widest">{r.expertise_area || 'CLASSIFIED'}</div>
                                            </div>

                                            {alreadyInvited ? (
                                                <div className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400 text-[8px] sm:text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 shrink-0">
                                                    <CheckCircle size={12} /> SYNCED
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => handleInvite(r.researcher_id)}
                                                    disabled={isThisInviting}
                                                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[8px] sm:text-[9px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/20 transition-all flex items-center gap-2 disabled:opacity-50 shrink-0"
                                                >
                                                    {isThisInviting ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
                                                    RECRUIT
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {totalPages > 1 && (
                    <div className="p-10 border-t border-white/5 flex items-center justify-between bg-[#0a0c0e] shrink-0">
                        <button
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page === 1}
                            className="flex items-center gap-3 text-[10px] font-black text-gray-500 hover:text-white uppercase tracking-widest disabled:opacity-20 transition-all"
                        >
                            <ChevronLeft size={16} /> Previous Page
                        </button>
                        <div className="text-[10px] font-black text-gray-700 uppercase tracking-widest">Sector {page} of {totalPages}</div>
                        <button
                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                            disabled={page === totalPages}
                            className="flex items-center gap-3 text-[10px] font-black text-gray-500 hover:text-white uppercase tracking-widest disabled:opacity-20 transition-all"
                        >
                            Next Sector <ChevronRight size={16} />
                        </button>
                    </div>
                )}
            </motion.div>
        </div>
    );
}

export default function OrgApplicationList() {
    const [searchParams] = useSearchParams();
    const programParam = searchParams.get('program');
    const [selectedProgram, setSelectedProgram] = useState(programParam || '');
    const [showBrowser, setShowBrowser] = useState(false);
    const queryClient = useQueryClient();

    const { data: programsData, isLoading: isProgramsLoading } = useQuery({
        queryKey: ['orgPrograms', 1],
        queryFn: async () => {
            const res = await programsApi.list({ page: 1, page_size: 100 });
            return res.data;
        }
    });

    const programs = programsData?.items || [];

    useEffect(() => {
        if (programs.length > 0 && !selectedProgram) {
            const match = programParam && programs.find(p => p.program_id === programParam);
            setSelectedProgram(match ? programParam : programs[0].program_id);
        }
    }, [programs, selectedProgram, programParam]);

    const { data: applications, isLoading: isAppsLoading } = useQuery({
        queryKey: ['orgApplications', selectedProgram],
        queryFn: async () => {
            if (!selectedProgram) return [];
            const res = await applicationsApi.listForProgram(selectedProgram);
            return res.data;
        },
        enabled: !!selectedProgram
    });

    const STATUS_MAP = { select: 'SELECTED', reject: 'REJECTED', cancelSelection: 'PENDING' };

    const applyOptimisticUpdate = (appId, action) => {
        const newStatus = STATUS_MAP[action];
        if (!newStatus) return;
        queryClient.setQueryData(['orgApplications', selectedProgram], (old) => {
            if (!Array.isArray(old)) return old;
            return old.map(app =>
                app.application_id === appId ? { ...app, status: newStatus } : app
            );
        });
    };

    const handleAction = async (appId, action) => {
        try {
            if (action === 'select') {
                await applicationsApi.select(appId);
                toast.success('Researcher selected. Protocol initiated.');
            } else if (action === 'reject') {
                await applicationsApi.reject(appId);
                toast.success('Application rejected.');
            } else if (action === 'cancelSelection') {
                await applicationsApi.cancelSelection(appId);
                toast.success('Selection terminated.');
            }
            applyOptimisticUpdate(appId, action);
            queryClient.invalidateQueries({ queryKey: ['orgApplications', selectedProgram] });
        } catch (err) {
            toast.error(err.response?.data?.detail || err.userMessage || `Failed to execute ${action}`);
        }
    };

    if (isProgramsLoading) {
        return (
            <div className="space-y-10">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-32 rounded-3xl" />)}
                </div>
                <PremiumShimmer className="h-[600px] rounded-[48px]" />
            </div>
        );
    }

    const selectedProgramObj = programs.find(p => p.program_id === selectedProgram);
    const isPrivate = selectedProgramObj?.visibility === 'PRIVATE';

    const pending = applications?.filter(a => a.status === 'PENDING') ?? [];
    const others = applications?.filter(a => a.status !== 'PENDING') ?? [];
    const sorted = [...pending, ...others];

    return (
        <div className="pb-20 space-y-6 leading-none">
            <PageHeader
                title="Node Recruitment Registry"
                subtitle="Evaluate obfuscated researcher signatures and authorize access."
            />

            {programs.length === 0 ? (
                <PremiumCard>
                    <EmptyState
                        icon={Users}
                        title="NO PROTOCOLS DETECTED"
                        description="Registry requires an active program deployment."
                    />
                </PremiumCard>
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                        <div className="lg:col-span-8 bg-[#111214] border border-white/5 p-6 rounded-[32px] relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[80px] pointer-events-none" />
                            <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-8">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-4 ml-1">
                                        <Target className="text-indigo-400" size={16} />
                                        <h3 className="text-white font-black text-[10px] uppercase tracking-widest">Active Vector</h3>
                                    </div>
                                    <div className="relative group/select">
                                        <select
                                            value={selectedProgram}
                                            onChange={(e) => setSelectedProgram(e.target.value)}
                                            className="w-full bg-black/40 border border-white/5 rounded-2xl pl-6 pr-12 py-4 text-xs text-white font-black outline-none focus:border-indigo-500/50 transition-all appearance-none cursor-pointer shadow-2xl hover:bg-black/60"
                                        >
                                            {programs.map(p => (
                                                <option key={p.program_id} value={p.program_id} className="bg-[#111214] text-white py-4">{p.title}</option>
                                            ))}
                                        </select>
                                        <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-gray-600 group-hover/select:text-indigo-400 transition-colors">
                                            <ChevronDown size={14} />
                                        </div>
                                    </div>
                                </div>

                                {isPrivate && (
                                    <div className="flex flex-col gap-3 border-t md:border-t-0 md:border-l border-white/5 pt-6 md:pt-0 md:pl-8 min-w-[240px]">
                                        <button
                                            onClick={() => setShowBrowser(true)}
                                            className="w-full px-6 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[9px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-4 group"
                                        >
                                            <UserPlus size={16} className="group-hover:scale-110 transition-transform" />
                                            DIRECT_RECRUIT
                                        </button>
                                        <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/5 border border-amber-500/10 rounded-xl">
                                            <Lock className="text-amber-500" size={10} />
                                            <span className="text-[8px] font-black text-amber-500/80 uppercase tracking-widest">PRIVATE_ONLY</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="lg:col-span-4 bg-[#111214] border border-white/5 p-6 rounded-[32px] flex flex-col justify-center gap-4">
                            <div className="flex justify-between items-center px-2">
                                <span className="text-[9px] font-black text-gray-600 uppercase tracking-[0.2em]">Live Registry</span>
                                <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">{pending.length} New Requests</span>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4">
                                    <div className="text-[8px] font-black text-gray-600 uppercase tracking-widest mb-1 opacity-50">Total Nodes</div>
                                    <div className="text-xl font-black text-white">{applications?.length || 0}</div>
                                </div>
                                <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4">
                                    <div className="text-[8px] font-black text-gray-600 uppercase tracking-widest mb-1 opacity-50">Status</div>
                                    <div className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mt-2 flex items-center gap-2">
                                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                        SYNCED
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <PremiumCard title="Applicant Registry" icon={Users}>
                        {isAppsLoading ? (
                            <div className="space-y-4 px-8 pb-8">
                                {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-28 rounded-3xl" />)}
                            </div>
                        ) : (!sorted || sorted.length === 0) ? (
                            <EmptyState
                                icon={Fingerprint}
                                title="REGISTRY QUEUE EMPTY"
                                description={isPrivate
                                    ? "This private protocol requires manual recruitment from the Global Overwatch Registry."
                                    : "No researcher signatures detected for the selected deployment vector."}
                            />
                        ) : (
                            <div className="space-y-3">
                                {sorted.map((app) => (
                                    <ResearcherCard
                                        key={app.application_id}
                                        app={app}
                                        onSelect={(id) => handleAction(id, 'select')}
                                        onReject={(id) => handleAction(id, 'reject')}
                                        onCancelSelection={(id) => handleAction(id, 'cancelSelection')}
                                    />
                                ))}
                            </div>
                        )}
                    </PremiumCard>
                </div>
            )}

            <AnimatePresence>
                {showBrowser && (
                    <ResearcherBrowserModal
                        programId={selectedProgram}
                        existingApplications={applications || []}
                        onClose={() => setShowBrowser(false)}
                        onInvited={() => queryClient.invalidateQueries({ queryKey: ['orgApplications', selectedProgram] })}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
