import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Shield, UserPlus, ArrowRightLeft, ShieldCheck, ShieldAlert, MoreHorizontal, User, LayoutGrid, List } from 'lucide-react';
import { managementApi } from '../../api';
import { PageHeader, EmptyState, LoadingSpinner } from '../../components/common';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollReveal } from '../../components/animation';

export default function TriggerTeamManagement() {
    const qc = useQueryClient();
    const [selectedMember, setSelectedMember] = useState(null);
    const [viewMode, setViewMode] = useState('grid'); // grid or list

    const { data: teams, isLoading: teamsLoading } = useQuery({
        queryKey: ['management-teams'],
        queryFn: async () => {
            const res = await managementApi.getTeams();
            return res.data;
        }
    });

    const { data: staff, isLoading: staffLoading } = useQuery({
        queryKey: ['management-staff'],
        queryFn: async () => {
            const res = await managementApi.getStaff();
            return res.data;
        }
    });

    const transferMutation = useMutation({
        mutationFn: ({ staffId, teamId }) => managementApi.updateStaffHierarchy(staffId, { team_id: teamId }),
        onSuccess: () => {
            toast.success('Member deployment updated');
            setSelectedMember(null);
            qc.invalidateQueries(['management-teams']);
            qc.invalidateQueries(['management-staff']);
        },
        onError: (err) => toast.error(err.response?.data?.detail || 'Handshake failed')
    });

    const permissionMutation = useMutation({
        mutationFn: ({ staffId, permission }) => managementApi.updateStaffHierarchy(staffId, { permission_level: permission }),
        onSuccess: () => {
            toast.success('Clearance level updated');
            qc.invalidateQueries(['management-staff']);
        }
    });

    const roleMutation = useMutation({
        mutationFn: ({ staffId, role }) => managementApi.updateStaffHierarchy(staffId, { role }),
        onSuccess: () => {
            toast.success('Operator role promoted');
            qc.invalidateQueries(['management-staff']);
        }
    });

    if (teamsLoading || staffLoading) {
        return (
            <div className="space-y-10">
                <div className="grid grid-cols-4 gap-6 h-48">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-3xl" />)}
                </div>
                <div className="h-96 rounded-[40px] overflow-hidden">
                    <PremiumShimmer />
                </div>
            </div>
        );
    }

    const teamMembers = (teamId) => staff?.filter(s => s.team_id === teamId) || [];
    const unassignedStaff = staff?.filter(s => !s.team_id) || [];

    return (
        <div className="pb-20 space-y-10">
            <ScrollReveal once={false} delay={0.05} distance={20}>
            <PageHeader 
                title="Trigger Team Orchestration" 
                subtitle="Manage tactical hierarchy, member deployment, and operational clearance levels across sector teams." 
            />
            </ScrollReveal>

            <ScrollReveal once={false} delay={0.1} distance={20}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatBox title="Active Teams" value={teams?.length || 0} icon={LayoutGrid} color="indigo" trend="ONLINE" />
                <PremiumStatBox title="Operatives" value={staff?.length || 0} icon={Users} color="emerald" trend="ACTIVE" />
                <PremiumStatBox title="Team Leaders" value={staff?.filter(s => s.role === 'LEADER').length || 0} icon={ShieldCheck} color="amber" trend="STABLE" />
                <PremiumStatBox title="Unassigned" value={unassignedStaff.length} icon={ShieldAlert} color="red" trend={unassignedStaff.length > 0 ? 'WARNING' : 'SECURE'} />
            </div>
            </ScrollReveal>

            <ScrollReveal once={false} delay={0.2} distance={20}>
            {/* Main Sector Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
                {teams?.map((team, idx) => (
                    <PremiumCard 
                        key={team.team_id}
                        title={team.team_name}
                        icon={Shield}
                        actions={
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">
                                    SECTOR_{idx + 1}
                                </span>
                            </div>
                        }
                    >
                        <div className="space-y-4">
                            {teamMembers(team.team_id).length === 0 ? (
                                <div className="py-10 text-center border-2 border-dashed border-white/5 rounded-3xl">
                                    <p className="text-xs text-gray-500 font-extrabold uppercase tracking-widest">No operatives deployed to this sector</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {teamMembers(team.team_id).map(member => (
                                        <div 
                                            key={member.staff_id}
                                            className="p-4 rounded-2xl bg-black/40 border border-white/5 hover:border-indigo-500/30 transition-all group relative overflow-hidden"
                                        >
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-semibold ${member.role === 'LEADER' ? 'bg-amber-500/10 text-amber-500' : 'bg-indigo-500/10 text-indigo-400'}`}>
                                                        {member.full_name[0]}
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-semibold text-white uppercase tracking-tight">{member.full_name}</div>
                                                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-widest leading-none mt-1">{member.role}</div>
                                                    </div>
                                                </div>
                                                <div className="flex flex-col gap-1 items-end">
                                                    <span className={`text-xs font-semibold px-2 py-1 rounded-md border ${
                                                        member.permission_level === 'FULL_CONTROL' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' :
                                                        member.permission_level === 'READ_EDIT' ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' :
                                                        'bg-gray-500/10 border-white/10 text-gray-500'
                                                    }`}>
                                                        {member.permission_level}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex gap-2">
                                                <select 
                                                    className="flex-1 bg-white/5 border border-white/5 rounded-lg px-2 py-2 text-xs font-semibold text-gray-400 uppercase outline-none focus:border-indigo-500/30"
                                                    value={member.permission_level}
                                                    onChange={(e) => permissionMutation.mutate({ staffId: member.staff_id, permission: e.target.value })}
                                                >
                                                    <option value="READ_ONLY">SEE_ONLY</option>
                                                    <option value="READ_EDIT">SEE_AND_EDIT</option>
                                                    <option value="FULL_CONTROL">FULL_EDIT</option>
                                                </select>
                                                <button 
                                                    onClick={() => setSelectedMember(member)}
                                                    className="p-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-lg hover:bg-indigo-600 hover:text-white transition-all"
                                                    title="TRANSFER_OPERATIVE"
                                                >
                                                    <ArrowRightLeft size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </PremiumCard>
                ))}
            </div>
            </ScrollReveal>

            {/* Unassigned Personnel */}
            {unassignedStaff.length > 0 && (
                <PremiumCard title="UNASSIGNED_RESERVE" icon={ShieldAlert}>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {unassignedStaff.map(member => (
                            <div key={member.staff_id} className="p-6 rounded-[32px] bg-red-500/5 border border-red-500/10 flex flex-col items-center text-center gap-4">
                                <div className="w-16 h-16 rounded-[24px] bg-red-500/10 flex items-center justify-center text-red-500 text-2xl font-semibold">
                                    {member.full_name[0]}
                                </div>
                                <div>
                                    <div className="text-white font-semibold text-sm uppercase tracking-tight">{member.full_name}</div>
                                    <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">{member.email}</div>
                                </div>
                                <button 
                                    onClick={() => setSelectedMember(member)}
                                    className="w-full py-3 bg-red-600/10 hover:bg-red-600 border border-red-600/30 text-red-500 hover:text-white rounded-2xl text-xs font-semibold uppercase tracking-widest transition-all"
                                >
                                    DEPLOY_TO_SECTOR
                                </button>
                            </div>
                        ))}
                    </div>
                </PremiumCard>
            )}

            {/* Transfer Modal */}
            <AnimatePresence>
                {selectedMember && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-2xl p-4">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-[#0f1113] border border-white/10 rounded-[40px] p-10 max-w-md w-full shadow-2xl relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[80px] pointer-events-none" />
                            
                            <h3 className="text-2xl font-semibold text-white tracking-tighter uppercase mb-6 text-center">Transfer Operative</h3>
                            
                            <div className="flex items-center gap-4 p-5 bg-white/5 rounded-3xl mb-8 border border-white/5">
                                <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white text-xl font-semibold">
                                    {selectedMember.full_name[0]}
                                </div>
                                <div>
                                    <div className="text-sm font-semibold text-white uppercase">{selectedMember.full_name}</div>
                                    <div className="text-xs font-bold text-gray-500 uppercase tracking-widest">Current: {teams?.find(t => bin_to_uuid(t.triage_team_id) === selectedMember.team_id)?.team_name || 'UNASSIGNED'}</div>
                                </div>
                            </div>

                            <p className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-4 px-2">Select Target Sector</p>
                            <div className="space-y-3 mb-10">
                                {teams?.map(team => (
                                    <button
                                        key={team.team_id}
                                        onClick={() => transferMutation.mutate({ staffId: selectedMember.staff_id, teamId: team.team_id })}
                                        disabled={transferMutation.isPending || selectedMember.team_id === team.team_id}
                                        className={`w-full p-5 rounded-2xl border text-left flex justify-between items-center transition-all ${
                                            selectedMember.team_id === team.team_id 
                                            ? 'bg-indigo-600/20 border-indigo-600/40 opacity-50 cursor-not-allowed'
                                            : 'bg-black/40 border-white/5 hover:border-indigo-500/50 hover:bg-white/5'
                                        }`}
                                    >
                                        <div className="flex flex-col">
                                            <span className="text-xs font-semibold text-white uppercase">{team.team_name}</span>
                                            <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">{team.member_count} Operatives Active</span>
                                        </div>
                                        {transferMutation.isPending && selectedMember.team_id !== team.team_id ? <LoadingSpinner size="sm" /> : <ArrowRightLeft size={16} className="text-zinc-700" />}
                                    </button>
                                ))}
                            </div>

                            <button 
                                onClick={() => setSelectedMember(null)}
                                className="w-full py-4 text-xs font-semibold text-gray-500 hover:text-white uppercase tracking-widest transition-all"
                            >
                                ABORT_TRANSFER
                            </button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
