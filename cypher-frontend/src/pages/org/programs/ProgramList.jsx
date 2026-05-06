import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi, orgsApi } from '../../../api';
import { PageHeader, StatusBadge, EmptyState, EncryptButton } from '../../../components/common';
import { Plus, Shield, Users, Trash2, Pencil, Activity, Globe, Lock, ShieldCheck, Zap, ArrowRight, Loader2, Search, X, Clock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import { ScrollReveal } from '../../../components/animation';

function DeleteConfirmModal({ program, onConfirm, onCancel, loading }) {
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
            <div 
                className="bg-[#111214] border border-white/10 rounded-[40px] p-10 max-w-sm w-full shadow-2xl relative overflow-hidden text-center"
            >
                <div className="absolute top-0 right-0 w-64 h-64 bg-red-500/5 blur-[80px] pointer-events-none" />
                
                <div className="relative z-10">
                    <div className="w-20 h-20 bg-red-500/10 rounded-[24px] flex items-center justify-center mx-auto mb-8 border border-red-500/20 shadow-2xl shadow-red-500/5">
                        <Shield className="text-red-500 w-10 h-10" />
                    </div>
                    
                    <h3 className="text-2xl font-semibold text-white tracking-tighter uppercase mb-3 text-center">Delete Program?</h3>
                    <p className="text-xs text-gray-400 font-medium leading-relaxed mb-10 max-w-xs mx-auto uppercase">
                        Permanent removal of <span className="text-white font-semibold">"{program.title}"</span> program.
                    </p>
                    
                    <div className="flex flex-col gap-3 pt-8 border-t border-white/5">
                        <button
                            onClick={onConfirm}
                            disabled={loading}
                            className="w-full py-5 bg-red-600 hover:bg-red-500 text-white rounded-[24px] text-xs font-semibold uppercase tracking-widest shadow-2xl shadow-red-600/40 transition-all flex items-center justify-center gap-4"
                        >
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <><Trash2 size={18} /> CONFIRM DELETE</>}
                        </button>
                        <button onClick={onCancel} className="w-full py-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-[20px] text-xs font-semibold uppercase tracking-widest border border-white/5 transition-all">CANCEL</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function PremiumProgramCard({ prog, onDelete }) {
    const navigate = useNavigate();
    
    return (
        <div
            onClick={() => navigate(`/org/programs/${prog.program_id}/activity`)}
            className="reveal-up group relative bg-[#111214] border border-white/5 p-6 rounded-[32px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] flex flex-col h-[400px] cursor-pointer hover:y-[-3px] hover:scale-[1.01]"
        >
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 blur-[40px] group-hover:bg-indigo-500/10 transition-all pointer-events-none" />
            
            <div className="flex justify-between items-start mb-6 relative z-10">
                <div className={`w-12 h-12 rounded-[20px] flex items-center justify-center border transition-all shadow-lg ${prog.status === 'PUBLISHED' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 shadow-indigo-500/5' : 'bg-zinc-500/10 text-zinc-500 border-white/10'}`}>
                    <Shield size={20} />
                </div>
                <div className="flex flex-col gap-2 items-end">
                    <StatusBadge status={prog.status} />
                    <div className={`flex items-center gap-2 px-3 py-1 rounded-full border border-white/5 text-xs font-semibold uppercase tracking-widest ${prog.visibility === 'PUBLIC' ? 'text-indigo-400 bg-indigo-500/5' : 'text-amber-500 bg-amber-500/5'}`}>
                        {prog.visibility === 'PUBLIC' ? <Globe size={10} /> : <Lock size={10} />}
                        {prog.visibility}
                    </div>
                    {prog.vpn_mode && prog.vpn_mode !== 'NONE' && (
                        <div className={`flex items-center gap-2 px-3 py-1 rounded-full border border-white/5 text-xs font-semibold uppercase tracking-widest ${prog.vpn_mode === 'CYPHER_MANAGED' ? 'text-indigo-300 bg-indigo-500/10' : 'text-slate-300 bg-slate-500/10'}`}>
                            <ShieldCheck size={10} />
                            {prog.vpn_mode === 'CYPHER_MANAGED' ? 'Cypher VPN' : 'Org VPN'}
                        </div>
                    )}
                </div>
            </div>

            <div className="relative z-10 mb-4 min-h-[3.5rem]">
                <h3 className="text-lg font-semibold text-white tracking-tighter uppercase group-hover:text-indigo-400 transition-colors leading-tight mb-1 line-clamp-2">{prog.title}</h3>
                <div className="text-xs text-indigo-400/60 font-semibold uppercase tracking-widest truncate">ID: {prog.program_id.substring(0, 8)}</div>
            </div>

            {/* Tags Display */}
            <div className="relative z-10 mb-6 flex flex-wrap gap-1.5 h-[50px] overflow-hidden content-start">
                {(prog.prog_tags || prog.tags || []).slice(0, 3).map((tag, idx) => (
                    <span key={idx} className="px-2 py-0.5 bg-white/5 border border-white/10 rounded-md text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                        {tag}
                    </span>
                ))}
                {(prog.prog_tags || prog.tags || []).length > 3 && (
                    <span className="px-2 py-0.5 bg-white/5 border border-white/10 rounded-md text-[9px] font-bold text-indigo-400 uppercase tracking-widest">
                        +{(prog.prog_tags || prog.tags || []).length - 3}
                    </span>
                )}
            </div>

            <div className="space-y-3 relative z-10 mb-6">
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-xs font-semibold text-indigo-400/80 uppercase tracking-widest flex items-center gap-2"><Users size={12} /> Researchers</span>
                    <span className="text-xs font-semibold text-zinc-300 uppercase tracking-tight font-mono">
                        {prog.researcher_count != null ? prog.researcher_count : '—'}
                    </span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-xs font-semibold text-indigo-400/80 uppercase tracking-widest flex items-center gap-2"><Clock size={12} /> Cycle Start</span>
                    <span className="text-xs font-semibold text-zinc-300 uppercase font-mono">{new Date(prog.created_at).toLocaleDateString()}</span>
                </div>
            </div>

            <div className="mt-auto flex gap-1.5 relative z-10">
                <Link onClick={(e) => e.stopPropagation()} to={`/org/applications?program=${prog.program_id}`} className="flex-1 py-3 bg-white/5 hover:bg-indigo-500/10 text-indigo-400/60 hover:text-indigo-400 rounded-xl transition-all border border-white/5 flex items-center justify-center" title="Applications"><Users size={14} /></Link>
                {prog.vpn_mode && prog.vpn_mode !== 'NONE' && <Link onClick={(e) => e.stopPropagation()} to={`/org/programs/${prog.program_id}/vpn`} className="flex-1 py-3 bg-white/5 hover:bg-indigo-500/10 text-indigo-400/60 hover:text-indigo-400 rounded-xl transition-all border border-white/5 flex items-center justify-center" title="VPN Access"><ShieldCheck size={14} /></Link>}
                <Link onClick={(e) => e.stopPropagation()} to={`/org/programs/${prog.program_id}/edit`} className="flex-1 py-3 bg-white/5 hover:bg-indigo-500/10 text-indigo-400/60 hover:text-indigo-400 rounded-xl transition-all border border-white/5 flex items-center justify-center" title="Edit"><Pencil size={14} /></Link>
                <button onClick={(e) => { e.stopPropagation(); onDelete(prog); }} className="flex-1 py-3 bg-white/5 hover:bg-red-500/10 text-red-500/40 hover:text-red-500 rounded-xl transition-all border border-white/5 flex items-center justify-center" title="Delete"><Trash2 size={14} /></button>
            </div>
        </div>
    );
}

export default function OrgProgramList() {
    const [page, setPage] = useState(1);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all'); // all, active, private
    const queryClient = useQueryClient();

    const { data: orgData } = useQuery({
        queryKey: ['myOrg'],
        queryFn: async () => (await orgsApi.getMy()).data,
    });

    const orgId = orgData?.organization_id;

    const { data: statsData, isFetching: isFetchingStats } = useQuery({
        queryKey: ['orgDashboardStats', orgId],
        queryFn: async () => (await orgsApi.getDashboardStats(orgId)).data,
        enabled: !!orgId,
        refetchInterval: 60000, // Refresh every minute automatically
    });

    const { data, isLoading } = useQuery({
        queryKey: ['orgPrograms', page],
        queryFn: async () => {
            const res = await programsApi.list({ page, page_size: 20 });
            return res.data;
        }
    });

    const handleDelete = async () => {
        setDeleting(true);
        try {
            await programsApi.close(deleteTarget.program_id);
            toast.success('Program deleted');
            setDeleteTarget(null);
            queryClient.invalidateQueries({ queryKey: ['orgPrograms'] });
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Deletion failed');
        } finally {
            setDeleting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="space-y-6 sm:space-y-10">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-40 sm:h-48 rounded-[24px] sm:rounded-3xl" />)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                    {Array(8).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-80 rounded-[32px]" />)}
                </div>
            </div>
        );
    }

    const programs = data?.items || [];
    const activeCount = programs.filter(p => p.status === 'PUBLISHED').length;
    const privateCount = programs.filter(p => p.visibility === 'PRIVATE').length;

    const filteredPrograms = programs.filter(p => {
        // Search filter
        const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                             p.program_id.toLowerCase().includes(searchQuery.toLowerCase());
        if (!matchesSearch) return false;

        // Category filter
        if (categoryFilter === 'active') return p.status === 'PUBLISHED';
        if (categoryFilter === 'private') return p.visibility === 'PRIVATE';
        
        return true;
    });

    return (
        <div className="pb-20 space-y-10 leading-none">
            {deleteTarget && (
                    <DeleteConfirmModal
                        program={deleteTarget}
                        onConfirm={handleDelete}
                        onCancel={() => setDeleteTarget(null)}
                        loading={deleting}
                    />
                )}

            <div className="reveal-up">
                <PageHeader
                    title="Program Management"
                    subtitle="Oversee your bug bounty programs and track their performance."
                    variant="premium"
                    actions={
                        <Link to="/org/programs/create">
                            <EncryptButton 
                                targetText="CREATE PROGRAM"
                                icon={Plus}
                                className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 group"
                            />
                        </Link>
                    }
                />
            </div>

            <div className="reveal-up">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6">
                    <PremiumStatBox
                        title="Total Programs"
                        value={programs.length}
                        icon={Shield}
                        color="indigo"
                        trend="SYNCED"
                        onClick={() => setCategoryFilter('all')}
                    />
                    <PremiumStatBox
                        title="Active Programs"
                        value={activeCount}
                        icon={Zap}
                        color="emerald"
                        trend="OPTIMIZED"
                        onClick={() => setCategoryFilter('active')}
                    />
                    <PremiumStatBox
                        title="Private Programs"
                        value={privateCount}
                        icon={Lock}
                        color="amber"
                        trend="Private"
                        onClick={() => setCategoryFilter('private')}
                    />
                    <PremiumStatBox
                        title="Total Reports"
                        value={isFetchingStats ? "..." : ((statsData?.open_reports ?? 0) + (statsData?.resolved_reports ?? 0))}
                        icon={Activity}
                        color="blue"
                        trend="REPORTS"
                    />
                </div>
            </div>

            <div className="reveal-up flex flex-col lg:flex-row justify-between items-center gap-6">
                <div className="flex items-center gap-4">
                    <div className="text-[12px] font-semibold text-indigo-400/60 uppercase tracking-[0.3em]">
                        {categoryFilter === 'all' ? 'All Programs' : `${categoryFilter} Programs`}
                    </div>
                    {categoryFilter !== 'all' && (
                        <button 
                            onClick={() => setCategoryFilter('all')}
                            className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-xs font-semibold text-gray-400 hover:text-white transition-all uppercase tracking-widest flex items-center gap-2"
                        >
                            <X size={10} /> Clear Filter
                        </button>
                    )}
                </div>
                <div className="relative group w-full lg:w-96">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-indigo-400 transition-colors" size={18} />
                    <input 
                        type="text" 
                        placeholder="SEARCH PROGRAMS..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-black/60 border border-white/5 rounded-2xl pl-14 pr-8 py-4 text-xs font-semibold uppercase tracking-widest outline-none focus:border-indigo-500/50 transition-all w-full placeholder-zinc-500 text-white shadow-2xl"
                    />
                </div>
            </div>

            {filteredPrograms.length === 0 ? (
                <EmptyState
                    icon={Shield}
                    title={categoryFilter === 'all' ? "No programs found" : `No ${categoryFilter} programs found`}
                    description={categoryFilter === 'all' ? "Create a new program to start receiving reports." : "Try clearing your filters to see all programs."}
                    action={
                        categoryFilter === 'all' ? (
                            <Link to="/org/programs/create" className="px-10 py-4 bg-indigo-600 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest mt-6 shadow-xl shadow-indigo-600/30 transition-all inline-block">CREATE</Link>
                        ) : (
                            <button onClick={() => setCategoryFilter('all')} className="px-10 py-4 bg-white/5 text-white border border-white/10 rounded-2xl text-xs font-semibold uppercase tracking-widest mt-6 transition-all">CLEAR FILTERS</button>
                        )
                    }
                />
            ) : (
                <div className="reveal-up grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6">
                    {filteredPrograms.map((prog) => (
                        <PremiumProgramCard key={prog.program_id} prog={prog} onDelete={(p) => setDeleteTarget(p)} />
                    ))}
                </div>
            )}
        </div>
    );
}
