import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi } from '../../../api';
import { PageHeader, StatusBadge, EmptyState } from '../../../components/common';
import { Plus, Shield, Users, Trash2, Pencil, Activity, Globe, Lock, ShieldCheck, Zap, ArrowRight, Loader2, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';

function DeleteConfirmModal({ program, onConfirm, onCancel, loading }) {
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
            <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-[#111214] border border-white/10 rounded-[48px] p-12 max-w-lg w-full shadow-2xl relative overflow-hidden text-center"
            >
                <div className="absolute top-0 right-0 w-80 h-80 bg-red-500/5 blur-[100px] pointer-events-none" />
                
                <div className="relative z-10">
                    <div className="w-24 h-24 bg-red-500/10 rounded-[32px] flex items-center justify-center mx-auto mb-10 border border-red-500/20 shadow-2xl shadow-red-500/5">
                        <Shield className="text-red-500 w-12 h-12" />
                    </div>
                    
                    <h3 className="text-3xl font-black text-white tracking-tighter uppercase mb-4">Decommission Protocol?</h3>
                    <p className="text-sm text-gray-400 font-medium leading-relaxed mb-12 max-w-xs mx-auto">
                        Permanent decommissioning of <span className="text-white font-black">"{program.title}"</span> will revoke all active research nodes and archive telemetry.
                    </p>
                    
                    <div className="flex flex-col gap-4 pt-10 border-t border-white/5">
                        <button
                            onClick={onConfirm}
                            disabled={loading}
                            className="w-full py-6 bg-red-600 hover:bg-red-500 text-white rounded-[32px] text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl shadow-red-600/40 transition-all flex items-center justify-center gap-4"
                        >
                            {loading ? <Loader2 className="animate-spin" size={20} /> : <><Trash2 size={20} /> INITIALIZE_DESTRUCTION</>}
                        </button>
                        <button onClick={onCancel} className="w-full py-5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-[24px] text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all">ABORT_SESSION</button>
                    </div>
                </div>
            </motion.div>
        </div>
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
            const res = await programsApi.list({ page, page_size: 10 });
            return res.data;
        }
    });

    const handleDelete = async () => {
        setDeleting(true);
        try {
            const res = await programsApi.close(deleteTarget.program_id);
            const wasArchived = res.data?.archived;
            toast.success(wasArchived
                ? 'Program archived (records preserved)'
                : 'Program permanently deleted'
            );
            setDeleteTarget(null);
            queryClient.invalidateQueries({ queryKey: ['orgPrograms'] });
        } catch (err) {
            const detail = err.response?.data?.detail || '';
            if (err.response?.status === 409) {
                toast.error(detail || 'Cannot delete — researchers are active');
            } else {
                toast.error(detail || 'Deletion failed');
            }
        } finally {
            setDeleting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="space-y-10">
                <PremiumShimmer h="80px" className="rounded-2xl" />
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} h="160px" className="rounded-[32px]" />)}
                </div>
                <PremiumShimmer h="600px" className="rounded-[48px]" />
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
                subtitle="Oversee structural bug bounty protocols, managed research permissions, and strategic asset coverage."
                actions={
                    <Link to="/org/programs/create" className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 group">
                        <Plus size={20} className="group-hover:rotate-90 transition-transform" /> 
                        INITIALIZE_NEW_DEPLOYMENT
                    </Link>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatBox title="Total Protocols" value={programs.length} icon={Shield} color="indigo" trend="SYNCED" />
                <PremiumStatBox title="Active Deployments" value={activeCount} icon={Zap} color="emerald" trend="OPTIMIZED" />
                <PremiumStatBox title="Shadow Ops" value={privateCount} icon={Lock} color="amber" trend="RESTRICTED" />
                <PremiumStatBox title="Nodes Monitored" value="SYNC" icon={Users} color="blue" trend="LIVE" />
            </div>

            <PremiumCard 
                title="Structural Program Registry" 
                icon={Globe}
                actions={
                    <div className="flex items-center gap-6">
                        <div className="relative group">
                            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-700 group-focus-within:text-indigo-400 transition-colors" size={18} />
                            <input 
                                type="text" 
                                placeholder="FILTER_REGISTRY..." 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="bg-black/60 border border-white/5 rounded-2xl pl-14 pr-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] outline-none focus:border-indigo-500/50 transition-all w-80 placeholder-gray-800 text-white"
                            />
                        </div>
                    </div>
                }
            >
                {programs.length === 0 ? (
                    <EmptyState
                        icon={Shield}
                        title="No protocols detected"
                        description="Initialize your first bug bounty deployment to start receiving vulnerability telemetry."
                        action={<Link to="/org/programs/create" className="px-12 py-5 bg-indigo-600 text-white rounded-3xl text-[10px] font-black uppercase tracking-widest mt-8 shadow-xl shadow-indigo-600/30 transition-all inline-block">DEPLOY_INITIAL_PROTOCOL</Link>}
                    />
                ) : (
                    <div className="space-y-4">
                        <div className="grid grid-cols-12 px-10 py-5 text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] border-b border-white/5 mb-6">
                            <div className="col-span-4">Protocol Identity</div>
                            <div className="col-span-2 text-center">Operational Status</div>
                            <div className="col-span-2 text-center">Access Vector</div>
                            <div className="col-span-2 text-center">Deployment</div>
                            <div className="col-span-2 text-right">Strategic Matrix</div>
                        </div>
                        
                        <div className="space-y-3">
                            {filteredPrograms.map((prog) => (
                                <motion.div 
                                    key={prog.program_id}
                                    initial={{ opacity: 0, y: 10 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    className="grid grid-cols-12 items-center px-10 py-8 bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-[32px] transition-all group relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[40px] pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
                                    
                                    <div className="col-span-4 flex items-center gap-6 relative z-10">
                                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all border shadow-lg ${prog.status === 'PUBLISHED' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 shadow-indigo-500/5' : 'bg-gray-500/10 text-gray-600 border-white/10 opacity-40'}`}>
                                            <Shield size={24} />
                                        </div>
                                        <div>
                                            <div className="text-base font-black text-white tracking-tighter uppercase group-hover:text-indigo-400 transition-colors leading-none mb-2">{prog.title}</div>
                                            <div className="text-[9px] text-gray-600 font-black uppercase tracking-[0.3em]">PROT_ID_{prog.program_id.substring(0, 8)}</div>
                                        </div>
                                    </div>
                                    
                                    <div className="col-span-2 flex justify-center relative z-10">
                                        <StatusBadge status={prog.status} />
                                    </div>
                                    
                                    <div className="col-span-2 flex justify-center relative z-10">
                                        <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/5 text-[9px] font-black uppercase tracking-widest ${prog.visibility === 'PUBLIC' ? 'text-indigo-400 bg-indigo-500/5 border-indigo-500/10' : 'text-amber-500 bg-amber-500/5 border-amber-500/10'}`}>
                                            {prog.visibility === 'PUBLIC' ? <Globe size={12} /> : <Lock size={12} />}
                                            {prog.visibility}
                                        </div>
                                    </div>
                                    
                                    <div className="col-span-2 text-center text-[10px] font-black text-gray-500 uppercase tracking-widest relative z-10">
                                        {new Date(prog.created_at).toLocaleDateString()}
                                    </div>
                                    
                                    <div className="col-span-2 flex justify-end gap-3 relative z-10">
                                        <Link
                                            to={`/org/applications?program=${prog.program_id}`}
                                            className="p-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl transition-all border border-white/5"
                                            title="Manage Nodes"
                                        >
                                            <Users size={18} />
                                        </Link>
                                        <Link
                                            to={`/org/programs/${prog.program_id}/edit`}
                                            className="p-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl transition-all border border-white/5"
                                            title="Calibrate Protocol"
                                        >
                                            <Pencil size={18} />
                                        </Link>
                                        <Link
                                            to={`/org/programs/${prog.program_id}/activity`}
                                            className="p-4 bg-white/5 hover:bg-indigo-500/10 text-indigo-400/70 hover:text-indigo-400 rounded-2xl transition-all border border-white/5"
                                            title="Activity Heatmap"
                                        >
                                            <Activity size={18} />
                                        </Link>
                                        <button
                                            onClick={() => setDeleteTarget(prog)}
                                            className="p-4 bg-white/5 hover:bg-red-500/10 text-gray-700 hover:text-red-500 rounded-2xl transition-all border border-white/5"
                                            title="Decommission"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                )}
            </PremiumCard>
        </div>
    );
}
