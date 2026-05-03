import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reportsApi, usersApi } from '../../api';
import { PremiumCard } from '../PremiumUI';
import { Users, UserPlus, Search, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

const CollaboratorPanel = ({ reportId, isOwner }) => {
    const queryClient = useQueryClient();
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);

    const { data: collaborators, isLoading } = useQuery({
        queryKey: ['reportCollaborators', reportId],
        queryFn: () => reportsApi.getCollaborators(reportId).then((r) => r.data?.collaborators || []),
    });

    const searchMutation = useMutation({
        mutationFn: (q) => usersApi.searchResearchers(q),
        onSuccess: (response) => setSearchResults(response.data || []),
    });

    const inviteMutation = useMutation({
        mutationFn: ({ researcherId, bountySplitPercent }) =>
            reportsApi.inviteCollaborator(reportId, {
                researcher_id: researcherId,
                bounty_split_percent: bountySplitPercent,
            }),
        onSuccess: () => {
            toast.success('Invitation sent');
            queryClient.invalidateQueries({ queryKey: ['reportCollaborators', reportId] });
            setSearchQuery('');
            setSearchResults([]);
        },
        onError: (err) => toast.error(err?.response?.data?.detail || 'Failed to invite'),
    });

    const splitMutation = useMutation({
        mutationFn: ({ collaboratorId, bountySplitPercent }) =>
            reportsApi.updateBountySplit(reportId, {
                collaborator_id: collaboratorId,
                bounty_split_percent: bountySplitPercent,
            }),
        onSuccess: () => {
            toast.success('Bounty split updated');
            queryClient.invalidateQueries({ queryKey: ['reportCollaborators', reportId] });
        },
        onError: (err) => toast.error(err?.response?.data?.detail || 'Failed to update split'),
    });

    const handleSearch = (e) => {
        const val = e.target.value;
        setSearchQuery(val);
        if (val.length > 2) {
            searchMutation.mutate(val);
        } else {
            setSearchResults([]);
        }
    };

    if (isLoading) {
        return (
            <div className="flex justify-center p-8">
                <Loader2 className="animate-spin h-6 w-6 text-indigo-400" />
            </div>
        );
    }

    return (
        <PremiumCard className="p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] border border-white/5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/[0.03] blur-[100px] pointer-events-none" />
            
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-400">
                        <Users className="h-5 w-5" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-white uppercase tracking-tighter text-lg">Collaborators</h3>
                        <p className="text-xs text-indigo-400/60 uppercase tracking-widest font-bold">Split & Team Management</p>
                    </div>
                </div>
            </div>

            {/* List */}
            <div className="space-y-4 mb-10">
                {collaborators && collaborators.length > 0 ? (
                    collaborators.map((collab) => (
                        <div key={collab.researcher_id} className="flex items-center justify-between p-5 bg-white/[0.02] border border-white/5 rounded-3xl group/item hover:bg-white/[0.04] transition-all">
                            <div className="flex items-center gap-4">
                                <div className="h-12 w-12 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center text-indigo-400 font-semibold text-lg">
                                    {collab.username?.[0]?.toUpperCase()}
                                </div>
                                <div>
                                    <div className="text-sm font-semibold text-white uppercase tracking-tight">{collab.username}</div>
                                    <div className={`text-xs font-semibold uppercase tracking-widest mt-1 ${collab.status === 'ACCEPTED' ? 'text-emerald-400' : 'text-amber-400'}`}>
                                        {collab.status}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                {isOwner && collab.status === 'ACCEPTED' ? (
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="number"
                                            min="0"
                                            max="100"
                                            value={collab.bounty_split_percent}
                                            onChange={(e) => {
                                                const val = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
                                                splitMutation.mutate({
                                                    collaboratorId: collab.collaborator_id,
                                                    bountySplitPercent: val,
                                                });
                                            }}
                                            className="w-16 bg-black/40 border border-white/5 rounded-xl px-2 py-1 text-xs font-semibold text-indigo-300 font-mono text-center outline-none focus:border-indigo-500/50"
                                        />
                                        <span className="text-xs text-gray-600 font-semibold">%</span>
                                    </div>
                                ) : (
                                    <div className="px-4 py-2 bg-black/40 border border-white/5 rounded-xl text-xs font-semibold text-indigo-300 font-mono">
                                        {collab.bounty_split_percent}%
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-10 bg-white/[0.01] border border-dashed border-white/5 rounded-3xl">
                        <p className="text-zinc-600 text-xs font-semibold uppercase tracking-widest">No collaborators yet</p>
                    </div>
                )}
            </div>

            {/* Search & Invite */}
            {isOwner && (
                <div className="relative z-20">
                    <div className="relative">
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-600" size={18} />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={handleSearch}
                            placeholder="Search researchers to invite..."
                            className="w-full bg-black/60 border border-white/5 rounded-[24px] pl-14 pr-6 py-4 text-sm text-white placeholder:text-zinc-700 outline-none focus:border-indigo-500/50 transition-all shadow-inner"
                        />
                        {searchMutation.isPending && (
                            <Loader2 className="absolute right-5 top-1/2 -translate-y-1/2 animate-spin h-4 w-4 text-indigo-400" />
                        )}
                    </div>

                    <AnimatePresence>
                        {searchResults.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className="absolute top-full left-0 right-0 mt-3 bg-[#16171a] border border-white/10 rounded-[28px] shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-50 overflow-hidden"
                            >
                                <div className="p-2">
                                    {searchResults.map((r) => (
                                        <button
                                            key={r.researcher_id}
                                            onClick={() => inviteMutation.mutate({ researcherId: r.researcher_id, bountySplitPercent: 50 })}
                                            className="w-full flex items-center justify-between p-4 hover:bg-indigo-500/10 rounded-2xl transition-all text-left group/res"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="h-10 w-10 bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-400 text-sm font-semibold">
                                                    {r.username[0].toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="text-sm font-semibold text-white group-hover/res:text-indigo-300 transition-colors">{r.username}</div>
                                                    <div className="text-xs font-bold text-zinc-600 uppercase tracking-widest">{r.full_name}</div>
                                                </div>
                                            </div>
                                            <div className="h-8 w-8 rounded-lg bg-white/5 flex items-center justify-center text-zinc-500 group-hover/res:bg-indigo-500 group-hover/res:text-white transition-all">
                                                <UserPlus size={16} />
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}
        </PremiumCard>
    );
};

export default CollaboratorPanel;
