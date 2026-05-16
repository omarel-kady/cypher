import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
    DndContext, 
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragOverlay,
    defaultDropAnimationSideEffects
} from '@dnd-kit/core';
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
    Users, Shield, UserPlus, ArrowRightLeft, ShieldCheck, 
    ShieldAlert, MoreHorizontal, User, LayoutGrid, List,
    Search, Filter, Settings, Info, ChevronRight, GripVertical,
    Trophy, Clock, Activity, Zap
} from 'lucide-react';
import { managementApi } from '../../api';
import { PageHeader, EmptyState, LoadingSpinner } from '../../components/common';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { toast } from 'react-toastify';
import { AnimatePresence } from 'framer-motion';
import { ScrollReveal } from '../../components/animation';


// --- Sub-components ---

function DraggableMember({ member, isOverlay = false }) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: member.staff_id });

    const style = {
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.3 : 1,
    };

    const isLeader = member.role === 'LEADER';

    return (
        <div 
            ref={setNodeRef}
            style={style}
            className={`group relative p-4 rounded-2xl border transition-all duration-300 ${
                isLeader 
                    ? 'bg-amber-500/10 border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.05)]' 
                    : 'bg-white/5 border-white/5 hover:border-indigo-500/30'
            } ${isOverlay ? 'shadow-2xl scale-105 z-[200] bg-zinc-900 border-indigo-500/50 cursor-grabbing' : 'cursor-grab'}`}
        >
            <div className="flex items-center gap-3">
                <div {...attributes} {...listeners} className="text-zinc-600 hover:text-zinc-400 p-1">
                    <GripVertical size={16} />
                </div>
                
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                    isLeader ? 'bg-amber-500 text-black' : 'bg-indigo-500/20 text-indigo-400'
                }`}>
                    {member.full_name ? member.full_name[0] : '?'}
                </div>
                
                <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-white uppercase truncate tracking-tight">
                        {member.full_name}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-sm ${
                            isLeader ? 'bg-amber-500/20 text-amber-500' : 'bg-white/5 text-zinc-500'
                        }`}>
                            {member.role}
                        </span>
                        <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-tighter">
                            LOAD: {member.current_load}
                        </span>
                    </div>
                </div>

                <button className="p-1.5 text-zinc-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity">
                    <Info size={14} />
                </button>
            </div>
            
            {isLeader && (
                <div className="absolute -top-px -left-px -right-px h-[2px] bg-gradient-to-r from-transparent via-amber-500/50 to-transparent rounded-full" />
            )}
        </div>
    );
}

function TeamSector({ team, members, idx }) {
    const { setNodeRef } = useSortable({
        id: team.team_id,
        data: { type: 'container', teamId: team.team_id }
    });

    const leader = members.find(m => m.role === 'LEADER');
    const regularMembers = members.filter(m => m.role !== 'LEADER');

    return (
        <PremiumCard 
            title={team.team_name}
            icon={Shield}
            className="h-full"
            actions={
                <span className="text-[10px] font-black text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20 uppercase tracking-widest">
                    SEC_{idx + 1}
                </span>
            }
        >
            <div ref={setNodeRef} className="space-y-4 min-h-[200px]">
                {/* Leader Slot */}
                <div className="relative">
                    <div className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em] mb-2 px-1">Command Unit</div>
                    {leader ? (
                        <DraggableMember key={leader.staff_id} member={leader} />
                    ) : (
                        <div className="p-4 rounded-2xl border-2 border-dashed border-amber-500/10 bg-amber-500/[0.02] flex items-center justify-center text-center">
                            <span className="text-[10px] font-bold text-amber-500/40 uppercase tracking-widest">Awaiting Leader Assignment</span>
                        </div>
                    )}
                </div>

                {/* Member Grid */}
                <div className="relative">
                    <div className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em] mb-2 px-1">Tactical Operatives ({regularMembers.length})</div>
                    <div className="grid grid-cols-1 gap-2">
                        <SortableContext 
                            id={team.team_id}
                            items={members.map(m => m.staff_id)}
                            strategy={verticalListSortingStrategy}
                        >
                            {regularMembers.map(member => (
                                <DraggableMember key={member.staff_id} member={member} />
                            ))}
                        </SortableContext>
                        
                        {regularMembers.length === 0 && (
                            <div className="py-8 rounded-2xl border-2 border-dashed border-white/5 flex items-center justify-center">
                                <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">No Operatives Deployed</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </PremiumCard>
    );
}

function UnassignedPool({ members, searchQuery, setSearchQuery }) {
    const { setNodeRef } = useSortable({
        id: 'unassigned',
        data: { type: 'container', teamId: null }
    });

    return (
        <div className="bg-[#0c0d0e] border border-white/5 rounded-[32px] p-6 flex flex-col h-[calc(100vh-280px)]">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center text-red-500">
                        <ShieldAlert size={18} />
                    </div>
                    <h3 className="text-xs font-black text-white uppercase tracking-widest">Unassigned Reserve</h3>
                </div>
                <span className="text-[10px] font-black bg-white/5 text-zinc-400 px-2 py-0.5 rounded-md border border-white/5">
                    {members.length}
                </span>
            </div>

            {/* Local Search */}
            <div className="relative mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" size={14} />
                <input 
                    type="text" 
                    placeholder="SEARCH_OPERATIVE..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-[10px] font-bold text-white uppercase tracking-widest outline-none focus:border-indigo-500/50 transition-all placeholder:text-zinc-700"
                />
            </div>

            <div 
                ref={setNodeRef}
                className="flex-1 overflow-y-auto space-y-2 pr-2 scrollbar-thin scrollbar-thumb-zinc-800"
            >
                <SortableContext 
                    id="unassigned"
                    items={members.map(m => m.staff_id)}
                    strategy={verticalListSortingStrategy}
                >
                    {members.map(member => (
                        <DraggableMember key={member.staff_id} member={member} />
                    ))}
                </SortableContext>
                
                {members.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-20 text-center opacity-20">
                        <Users size={40} className="mb-4" />
                        <p className="text-[10px] font-black uppercase tracking-widest leading-relaxed">Reserve Pool Empty</p>
                    </div>
                )}
            </div>
        </div>
    );
}

// --- Main Component ---

export default function TriggerTeamManagement() {
    const qc = useQueryClient();
    const [activeId, setActiveId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [globalSearch, setGlobalSearch] = useState('');

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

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

    const updateMutation = useMutation({
        mutationFn: ({ staffId, teamId, role }) => managementApi.updateHierarchy(staffId, { 
            team_id: teamId,
            role: role || 'MEMBER'
        }),
        onSuccess: () => {
            toast.success('Handshake Complete: Tactical Deployment Updated');
            qc.invalidateQueries(['management-teams']);
            qc.invalidateQueries(['management-staff']);
        },
        onError: (err) => toast.error(err.response?.data?.detail || 'Deployment Failed')
    });

    const createTeamMutation = useMutation({
        mutationFn: (name) => managementApi.createTeam({ team_name: name }),
        onSuccess: () => {
            toast.success('Sector Initialized: New Command Unit Established');
            qc.invalidateQueries(['management-teams']);
        }
    });

    const handleCreateSector = () => {
        const name = prompt('Enter Sector Name (e.g. GAMMA_STRIKE):');
        if (name) createTeamMutation.mutate(name.toUpperCase());
    };

    const handleToggleLeader = (member) => {
        const newRole = member.role === 'LEADER' ? 'MEMBER' : 'LEADER';
        updateMutation.mutate({ 
            staffId: member.staff_id, 
            team_id: member.team_id, 
            role: newRole 
        });
    };

    const handleDragStart = (event) => {
        setActiveId(event.active.id);
    };

    const handleDragEnd = (event) => {
        const { active, over } = event;
        setActiveId(null);

        if (!over) return;

        const staffId = active.id;
        const overId = over.id;

        // Find the target container (team or unassigned)
        let targetTeamId = null;
        
        // Check if dropped over a container or another item
        if (over.data.current?.type === 'container') {
            targetTeamId = over.data.current.teamId;
        } else {
            const overItem = staff?.find(s => s.staff_id === overId);
            if (overItem) {
                targetTeamId = overItem.team_id;
            } else if (overId === 'unassigned') {
                targetTeamId = null;
            }
        }

        const activeMember = staff?.find(s => s.staff_id === staffId);
        if (!activeMember) return;

        // If team changed, update hierarchy
        if (activeMember.team_id !== targetTeamId) {
            updateMutation.mutate({ 
                staffId, 
                teamId: targetTeamId,
                role: 'MEMBER' // Default to member on move
            });
        }
    };

    const filteredStaff = useMemo(() => {
        if (!staff) return [];
        return staff.filter(s => 
            s.full_name?.toLowerCase().includes(globalSearch.toLowerCase()) ||
            s.email?.toLowerCase().includes(globalSearch.toLowerCase())
        );
    }, [staff, globalSearch]);

    const unassigned = useMemo(() => {
        return filteredStaff.filter(s => !s.team_id && s.full_name?.toLowerCase().includes(searchQuery.toLowerCase()));
    }, [filteredStaff, searchQuery]);


    if (teamsLoading || staffLoading) {
        return <LoadingSpinner fullPage title="Synchronizing Tactical Grid..." />;
    }

    return (
        <div className="pb-20 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <PageHeader 
                    title="Trigger Orchestration" 
                    subtitle="Visual sector management and tactical member deployment."
                />
                <button 
                    onClick={handleCreateSector}
                    className="btn btn-primary flex items-center gap-3 px-8 py-4 rounded-3xl"
                >
                    <UserPlus size={18} />
                    <span className="text-xs font-black uppercase tracking-widest">Establish New Sector</span>
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <PremiumStatBox title="Sectors" value={teams?.length} icon={LayoutGrid} color="indigo" />
                <PremiumStatBox title="Operatives" value={staff?.length} icon={Users} color="emerald" />
                <PremiumStatBox title="Commanders" value={staff?.filter(s => s.role === 'LEADER').length} icon={Trophy} color="amber" />
                <PremiumStatBox title="Reserves" value={unassigned.length} icon={Clock} color="red" />
            </div>

            <DndContext 
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
            >
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Left: Unassigned Pool */}
                    <div className="w-full lg:w-72 flex-shrink-0">
                        <UnassignedPool 
                            members={unassigned} 
                            searchQuery={searchQuery} 
                            setSearchQuery={setSearchQuery} 
                        />
                    </div>

                    {/* Center: Orchestration Canvas */}
                    <div className="flex-1 space-y-6">
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                            {teams?.map((team, idx) => (
                                <TeamSector 
                                    key={team.team_id} 
                                    team={team} 
                                    members={filteredStaff.filter(s => s.team_id === team.team_id)} 
                                    idx={idx}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Right: Global Ops Search */}
                    <div className="w-full lg:w-80 space-y-6">
                        <div className="bg-[#0c0d0e] border border-white/5 rounded-[32px] p-6">
                            <div className="flex items-center gap-3 mb-6">
                                <Search size={18} className="text-zinc-500" />
                                <h3 className="text-xs font-black text-white uppercase tracking-widest">Global Ops Search</h3>
                            </div>
                            <input 
                                type="text" 
                                placeholder="FIND_ANY_TRIGGER..."
                                value={globalSearch}
                                onChange={(e) => setGlobalSearch(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-[10px] font-bold text-white uppercase tracking-widest outline-none focus:border-indigo-500/50 transition-all mb-4"
                            />
                            
                            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-zinc-800">
                                {filteredStaff.slice(0, 10).map(s => (
                                    <div key={s.staff_id} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-white/5 transition-colors cursor-pointer group">
                                        <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center text-[10px] font-bold text-white">
                                            {s.full_name ? s.full_name[0] : '?'}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-[10px] font-bold text-white uppercase truncate">{s.full_name}</div>
                                            <div className="text-[8px] font-bold text-zinc-500 uppercase tracking-tighter">
                                                {teams?.find(t => t.team_id === s.team_id)?.team_name || 'UNASSIGNED'}
                                            </div>
                                        </div>
                                        {s.team_id && (
                                            <button 
                                                onClick={() => handleToggleLeader(s)}
                                                className={`p-2 rounded-lg transition-all ${
                                                    s.role === 'LEADER' ? 'bg-amber-500/20 text-amber-500' : 'bg-white/5 text-zinc-500 hover:text-white'
                                                }`}
                                                title={s.role === 'LEADER' ? 'Demote to Member' : 'Promote to Leader'}
                                            >
                                                <Trophy size={14} />
                                            </button>
                                        )}
                                        {!s.team_id && <ChevronRight size={14} className="text-zinc-700 group-hover:text-white transition-colors" />}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="p-6 rounded-[32px] bg-indigo-500/5 border border-indigo-500/10 relative overflow-hidden">
                            <Zap size={40} className="absolute -right-4 -bottom-4 text-indigo-500/10" />
                            <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] mb-2">Ops Intelligence</h4>
                            <p className="text-[10px] text-zinc-400 leading-relaxed font-bold uppercase tracking-tighter">
                                Drag operatives between sectors to adjust tactical load balance. Roles update automatically upon deployment.
                            </p>
                        </div>
                    </div>
                </div>

                <DragOverlay dropAnimation={{
                    sideEffects: defaultDropAnimationSideEffects({
                        styles: {
                            active: {
                                opacity: '0.5',
                            },
                        },
                    }),
                }}>
                    {activeId ? (
                        <DraggableMember 
                            member={staff.find(s => s.staff_id === activeId)} 
                            isOverlay 
                        />
                    ) : null}
                </DragOverlay>
            </DndContext>
        </div>
    );
}
