import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi } from '../../../api';
import { PageHeader, StatusBadge, EmptyState } from '../../../components/common';
import { Plus, Shield, Users, Trash2, Pencil, Activity, Globe, Lock, ShieldCheck, Zap, ArrowRight, Loader2, Search, X, Clock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';

function DeleteConfirmModal({ program, onConfirm, onCancel, loading }) {
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
            <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-[#111214] border border-white/10 rounded-[40px] p-10 max-w-sm w-full shadow-2xl relative overflow-hidden text-center"
            >
                <div className="absolute top-0 right-0 w-64 h-64 bg-red-500/5 blur-[80px] pointer-events-none" />
                
                <div className="relative z-10">
                    <div className="w-20 h-20 bg-red-500/10 rounded-[24px] flex items-center justify-center mx-auto mb-8 border border-red-500/20 shadow-2xl shadow-red-500/5">
                        <Shield className="text-red-500 w-10 h-10" />
                    </div>
                    
                    <h3 className="text-2xl font-black text-white tracking-tighter uppercase mb-3">Decommission?</h3>
                    <p className="text-[11px] text-gray-400 font-medium leading-relaxed mb-10 max-w-xs mx-auto uppercase">
                        Permanent removal of <span className="text-white font-black">"{program.title}"</span> protocol.
                    </p>
                    
                    <div className="flex flex-col gap-3 pt-8 border-t border-white/5">
                        <button
                            onClick={onConfirm}
                            disabled={loading}
                            className="w-full py-5 bg-red-600 hover:bg-red-500 text-white rounded-[24px] text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl shadow-red-600/40 transition-all flex items-center justify-center gap-4"
                        >
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <><Trash2 size={18} /> CONFIRM_DESTRUCTION</>}
                        </button>
                        <button onClick={onCancel} className="w-full py-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-[20px] text-[9px] font-black uppercase tracking-widest border border-white/5 transition-all">ABORT</button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}

function PremiumProgramCard({ prog, onDelete }) {
    const navigate = useNavigate();
    
    return (
        <motion.div
            whileHover={{ y: -3, scale: 1.01 }}
            onClick={() => navigate(`/org/programs/${prog.program_id}/activity`)}
            className="group relative bg-[#111214] border border-white/5 p-6 rounded-[32px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] flex flex-col h-full cursor-pointer"
        >
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 blur-[40px] group-hover:bg-indigo-500/10 transition-all pointer-events-none" />
            
            <div className="flex justify-between items-start mb-6 relative z-10">
                <div className={`w-12 h-12 rounded-[20px] flex items-center justify-center border transition-all shadow-lg ${prog.status === 'PUBLISHED' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 shadow-indigo-500/5' : 'bg-gray-500/10 text-gray-600 border-white/10'}`}>
                    <Shield size={20} />
                </div>
                <div className="flex flex-col gap-2 items-end">
                    <StatusBadge status={prog.status} />
                    <div className={`flex items-center gap-2 px-3 py-1 rounded-full border border-white/5 text-[8px] font-black uppercase tracking-widest ${prog.visibility === 'PUBLIC' ? 'text-indigo-400 bg-indigo-500/5' : 'text-amber-500 bg-amber-500/5'}`}>
                        {prog.visibility === 'PUBLIC' ? <Globe size={10} /> : <Lock size={10} />}
                        {prog.visibility}
                    </div>
                </div>
            </div>

            <div className="relative z-10 mb-6">
                <h3 className="text-lg font-black text-white tracking-tighter uppercase group-hover:text-indigo-400 transition-colors leading-none mb-1 truncate">{prog.title}</h3>
                <div className="text-[9px] text-indigo-400/40 font-black uppercase tracking-widest truncate">PROT_ID_{prog.program_id.substring(0, 8)}</div>
            </div>

            <div className="space-y-3 relative z-10 mb-6">
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-[9px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2"><Users size={12} /> Researchers</span>
                    <span className="text-[9px] font-black text-white uppercase tracking-tight">SYNCED</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-[9px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2"><Clock size={12} /> Cycle Start</span>
                    <span className="text-[9px] font-black text-zinc-300 uppercase">{new Date(prog.created_at).toLocaleDateString()}</span>
                </div>
            </div>

            <div className="mt-auto flex gap-1.5 relative z-10">
                <Link onClick={(e) => e.stopPropagation()} to={`/org/applications?program=${prog.program_id}`} className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-zinc-500 hover:text-white rounded-xl transition-all border border-white/5 flex items-center justify-center" title="Manage Nodes"><Users size={14} /></Link>
                <Link onClick={(e) => e.stopPropagation()} to={`/org/programs/${prog.program_id}/edit`} className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-gray-600 hover:text-white rounded-xl transition-all border border-white/5 flex items-center justify-center" title="Calibrate"><Pencil size={14} /></Link>
                <button onClick={(e) => { e.stopPropagation(); onDelete(prog); }} className="flex-1 py-3 bg-white/5 hover:bg-red-500/10 text-gray-800 hover:text-red-500 rounded-xl transition-all border border-white/5 flex items-center justify-center" title="Decommission"><Trash2 size={14} /></button>
            </div>
        </motion.div>
    );
}

export default function OrgProgramList() {
    const [page, setPage] = useState(1);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const queryClient = useQueryClient();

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
            toast.success('Program protocol updated');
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

    const filteredPrograms = programs.filter(p => 
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.program_id.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="pb-20 space-y-10 leading-none">
            <AnimatePresence>
                {deleteTarget && (
                    <DeleteConfirmModal
                        program={deleteTarget}
                        onConfirm={handleDelete}
                        onCancel={() => setDeleteTarget(null)}
                        loading={deleting}
                    />
                )}
            </AnimatePresence>

            <PageHeader
                title="Sovereign Program Registry"
                subtitle="Oversee structural bug bounty protocols and strategic asset coverage."
                actions={
                    <Link to="/org/programs/create" className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 group">
                        <Plus size={20} className="group-hover:rotate-90 transition-transform" /> 
                        NEW_DEPLOYMENT
                    </Link>
                }
            />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                <PremiumStatBox title="Total Protocols" value={programs.length} icon={Shield} color="indigo" trend="SYNCED" />
                <PremiumStatBox title="Active Deployments" value={activeCount} icon={Zap} color="emerald" trend="OPTIMIZED" />
                <PremiumStatBox title="Shadow Ops" value={privateCount} icon={Lock} color="amber" trend="RESTRICTED" />
                <PremiumStatBox title="Nodes Monitored" value="SYNC" icon={Users} color="blue" trend="LIVE" />
            </div>

            <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
                <div className="text-[12px] font-black text-gray-500 uppercase tracking-[0.3em]">Protocol Matrix</div>
                <div className="relative group w-full lg:w-96">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-700 group-focus-within:text-indigo-400 transition-colors" size={18} />
                    <input 
                        type="text" 
                        placeholder="FILTER_REGISTRY..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-black/60 border border-white/5 rounded-2xl pl-14 pr-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] outline-none focus:border-indigo-500/50 transition-all w-full placeholder-gray-800 text-white shadow-2xl"
                    />
                </div>
            </div>

            {programs.length === 0 ? (
                <EmptyState
                    icon={Shield}
                    title="No protocols detected"
                    description="Initialize a new protocol to start receiving telemetry."
                    action={<Link to="/org/programs/create" className="px-10 py-4 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest mt-6 shadow-xl shadow-indigo-600/30 transition-all inline-block">INITIALIZE</Link>}
                />
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6">
                    {filteredPrograms.map((prog) => (
                        <PremiumProgramCard key={prog.program_id} prog={prog} onDelete={(p) => setDeleteTarget(p)} />
                    ))}
                </div>
            )}
        </div>
    );
}
