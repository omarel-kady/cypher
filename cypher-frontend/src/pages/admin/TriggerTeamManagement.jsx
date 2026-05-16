import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
    Users, Shield, UserPlus, ShieldAlert, 
    User, Search, Filter, Settings, Info, ChevronRight, 
    Trophy, Clock, Activity, Zap, Plus, Edit2, Check, X,
    Mail, UserCheck, ShieldCheck, Trash2, Lock
} from 'lucide-react';
import { managementApi, adminApi } from '../../api';
import { PageHeader, EmptyState, LoadingSpinner } from '../../components/common';
import { PremiumCard, PremiumStatBox } from '../../components/PremiumUI';
import { toast } from 'react-toastify';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';

// --- Design Constants ---
const AESTHETIC = {
    bg: '#0c0d0e',
    accent: '#6366f1',
    zinc: {
        900: '#18181b',
        800: '#27272a',
        700: '#3f3f46',
        600: '#52525b',
        500: '#71717a'
    }
};

function TeamCard({ team, members, onEditName, onAddMember, onToggleLeader, onRemoveMember, onDeleteTeam, onViewStaff }) {
    const [isEditing, setIsEditing] = useState(false);
    const [newName, setNewName] = useState(team.team_name);

    const leader = members.find(m => m.role === 'LEADER');
    const regularMembers = members.filter(m => m.role !== 'LEADER');

    const handleSaveName = () => {
        if (newName.trim() && newName !== team.team_name) {
            onEditName(team.team_id, newName);
        }
        setIsEditing(false);
    };

    return (
        <motion.div 
            layout
            className="relative bg-[#0c0d0e] border border-white/5 rounded-3xl group hover:border-indigo-500/30 transition-all duration-500"
        >
            {/* Accent Bar */}
            <div className="absolute top-0 left-0 w-full h-1 bg-white/5 group-hover:bg-indigo-500/50 transition-colors" />
            
            <div className="p-5">
                <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                    {/* Left: Team Meta */}
                    <div className="lg:w-80 flex-shrink-0">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                                <Shield className="text-indigo-500" size={24} />
                            </div>
                            <div className="flex-1 min-w-0">
                                {isEditing ? (
                                    <div className="flex items-center gap-2">
                                        <input 
                                            autoFocus
                                            className="bg-white/5 border border-indigo-500/50 rounded-lg px-2 py-1 text-xs font-black text-white uppercase tracking-widest w-full outline-none focus:ring-2 ring-indigo-500/20"
                                            value={newName}
                                            onChange={(e) => setNewName(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                                        />
                                        <button onClick={handleSaveName} className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg hover:bg-emerald-500 hover:text-black transition-all">
                                            <Check size={14} />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-3">
                                        <h3 className="text-xl font-black text-white uppercase tracking-[0.1em] truncate">
                                            {team.team_name}
                                        </h3>
                                        <button 
                                            onClick={() => setIsEditing(true)}
                                            className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-500 hover:text-white transition-all"
                                        >
                                            <Edit2 size={14} />
                                        </button>
                                    </div>
                                )}
                                 <div className="flex items-center gap-2 mt-1">
                                    <div className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[8px] font-black text-zinc-500 uppercase tracking-widest">ID: {team.team_id?.slice(0, 8) || '...'}</div>
                                    <div className="w-1 h-1 rounded-full bg-zinc-800" />
                                    <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">{team.active_count || 0} ACTIVE</div>
                                    <div className="w-1 h-1 rounded-full bg-zinc-800" />
                                    <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{members?.length || 0} UNITS</div>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-white/5 border border-white/5 rounded-xl p-3">
                                <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-1">Total Load</div>
                                <div className="text-lg font-black text-white uppercase tracking-tighter">
                                    {members?.reduce((acc, m) => acc + (m.current_load || 0), 0) || 0}
                                    <span className="text-[10px] text-zinc-600 ml-1">PTS</span>
                                </div>
                            </div>
                            <div className="bg-white/5 border border-white/5 rounded-xl p-3">
                                <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-1">Status</div>
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                                    <div className="text-[10px] font-black text-white uppercase tracking-widest">Active</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Middle: Staff HUD */}
                    <div className="flex-1 flex flex-col md:flex-row gap-6">
                        {/* Leader Slot */}
                        <div className="w-full md:w-56 flex-shrink-0">
                            <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <ShieldCheck size={12} className="text-amber-500" />
                                Team Leader
                            </div>
                            {leader ? (
                                <div 
                                    onClick={() => onViewStaff(leader)}
                                    className="group/staff flex items-center gap-4 p-4 rounded-3xl bg-amber-500/5 border border-amber-500/20 hover:border-amber-500/50 hover:bg-amber-500/10 cursor-pointer transition-all duration-300"
                                >
                                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-black flex items-center justify-center font-black text-base shadow-[0_0_20px_rgba(245,158,11,0.2)]">
                                        {leader.full_name?.[0] || '?'}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-xs font-black text-white uppercase truncate tracking-widest">{leader.full_name}</div>
                                        <div className="text-[8px] font-bold text-amber-500/60 uppercase tracking-widest mt-1 group-hover/staff:text-amber-500">View Dossier</div>
                                    </div>
                                </div>
                            ) : (
                                <div className="h-20 rounded-3xl border-2 border-dashed border-white/5 bg-white/[0.02] flex items-center justify-center group/empty cursor-pointer hover:border-amber-500/30 transition-all">
                                    <span className="text-[9px] font-black text-zinc-700 uppercase tracking-[0.2em] group-hover/empty:text-amber-500/50 transition-colors">Assign Leader</span>
                                </div>
                            )}
                        </div>

                        {/* Operatives Grid */}
                        <div className="flex-1">
                            <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Users size={12} className="text-indigo-500" />
                                Deployment Units
                            </div>
                            <div className="flex flex-wrap gap-3">
                                {regularMembers.map(member => (
                                    <motion.div 
                                        key={member.staff_id}
                                        layoutId={member.staff_id}
                                        onClick={() => onViewStaff(member)}
                                        className="w-12 h-12 rounded-xl bg-white/5 border border-white/5 hover:border-indigo-500/30 hover:bg-indigo-500/10 flex items-center justify-center text-zinc-400 font-black text-base cursor-pointer transition-all group/member overflow-hidden relative"
                                    >
                                        <span className="group-hover/member:scale-110 transition-transform">{member.full_name?.[0]}</span>
                                        {/* Permission Dot: Green for Edit/Full, Zinc for ReadOnly */}
                                        <div className={`absolute top-2 right-2 w-1.5 h-1.5 rounded-full ${member.permission_level === 'READ_ONLY' ? 'bg-zinc-500' : 'bg-emerald-500'} border border-black`} />
                                        <div className="absolute inset-0 bg-indigo-500/0 group-hover/member:bg-indigo-500/5 transition-colors" />
                                    </motion.div>
                                ))}
                                
                                <button 
                                    onClick={() => onAddMember(team.team_id)}
                                    className="w-12 h-12 rounded-xl border-2 border-dashed border-white/10 bg-white/[0.02] flex items-center justify-center text-zinc-600 hover:border-indigo-500/40 hover:text-indigo-400 hover:bg-indigo-500/5 transition-all group/add"
                                >
                                    <Plus size={24} className="group-hover:rotate-90 transition-transform" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex lg:flex-col items-center justify-center gap-2 border-t lg:border-t-0 lg:border-l border-white/5 pt-6 lg:pt-0 lg:pl-8">
                        <button 
                            onClick={() => onDeleteTeam(team)}
                            className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-black transition-all shadow-lg group/del"
                            title="Delete Team"
                        >
                            <Trash2 size={20} className="group-hover/del:scale-110 transition-transform" />
                        </button>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}

function StaffDetailView({ staff, onBack, onToggleLeader, onRemove, onUpdatePermission, teams }) {
    const team = teams.find(t => t.team_id === staff.team_id);
    
    return (
        <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/5 space-y-12"
        >
            <div className="flex items-center justify-between">
                <button 
                    onClick={onBack}
                    className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition-all group"
                >
                    <X size={18} className="group-hover:-rotate-90 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Back to Grid</span>
                </button>
                <div className="flex gap-3">
                    <button 
                        onClick={() => onToggleLeader(staff)}
                        className={`px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                            staff.role === 'LEADER' 
                            ? 'bg-amber-500 text-black' 
                            : 'bg-white/5 border border-white/10 text-amber-500 hover:bg-amber-500 hover:text-black'
                        }`}
                    >
                        {staff.role === 'LEADER' ? 'Demote Leader' : 'Promote Leader'}
                    </button>
                    <button 
                        onClick={() => onRemove(staff.staff_id)}
                        className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-[9px] font-black uppercase tracking-widest hover:bg-red-500 hover:text-black transition-all"
                    >
                        Remove Operative
                    </button>
                </div>
            </div>

            <div className="bg-[#0c0d0e] border border-white/5 rounded-3xl overflow-hidden p-8">
                <div className="flex flex-col md:flex-row gap-10 items-start">
                    {/* Large Avatar */}
                    <div className="w-32 h-32 rounded-3xl bg-indigo-500 text-black flex items-center justify-center text-5xl font-black shadow-[0_0_30px_rgba(99,102,241,0.2)] relative">
                        {staff.full_name?.[0]}
                        <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl bg-[#0c0d0e] border-2 border-[#0c0d0e] flex items-center justify-center">
                            <Shield className="text-indigo-500" size={20} />
                        </div>
                    </div>

                    <div className="flex-1 space-y-6">
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <h2 className="text-3xl font-black text-white uppercase tracking-tighter">{staff.full_name}</h2>
                                <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[8px] font-black text-emerald-500 uppercase tracking-widest">ACTIVE_UNIT</div>
                            </div>
                            <p className="text-zinc-500 font-mono text-xs tracking-widest">{staff.email}</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="p-6 rounded-2xl bg-white/5 border border-white/5">
                                <div className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-3">Target Sector</div>
                                <div className="text-lg font-black text-white uppercase tracking-widest">{team?.team_name || 'UNASSIGNED'}</div>
                                <div className="text-[8px] font-bold text-zinc-500 mt-2 uppercase">SYNC: {new Date(staff.created_at).toLocaleDateString()}</div>
                            </div>
                            <div className="p-6 rounded-2xl bg-white/5 border border-white/5">
                                <div className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-3">Unit Designation</div>
                                <div className="text-lg font-black text-amber-500 uppercase tracking-widest">{staff.role || 'MEMBER'}</div>
                                <div className="text-[8px] font-bold text-zinc-500 mt-2 uppercase">LEVEL_4_CLEARANCE</div>
                            </div>
                            <div className="p-6 rounded-2xl bg-white/5 border border-white/5">
                                <div className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-3">Active Load</div>
                                <div className="text-lg font-black text-white uppercase tracking-tighter">{staff.current_load || 0} <span className="text-[10px] text-zinc-600">PTS</span></div>
                                <div className="w-full h-1 bg-zinc-900 rounded-full mt-3 overflow-hidden">
                                    <div className="h-full bg-indigo-500" style={{ width: `${Math.min((staff.current_load || 0) * 10, 100)}%` }} />
                                </div>
                            </div>
                        </div>

                        <div className="pt-6 border-t border-white/5">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Tactical Access Level</h3>
                                <div className="flex gap-1.5">
                                    {[
                                        { id: 'READ_ONLY', label: 'View Only', color: 'zinc' },
                                        { id: 'WRITE', label: 'Active Edit', color: 'indigo' },
                                        { id: 'FULL_CONTROL', label: 'Full Admin', color: 'emerald' }
                                    ].map(level => (
                                        <button
                                            key={level.id}
                                            onClick={() => onUpdatePermission(staff.staff_id, level.id)}
                                            className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                                                staff.permission_level === level.id
                                                ? `bg-${level.id === 'READ_ONLY' ? 'zinc-500' : level.id === 'WRITE' ? 'indigo-500' : 'emerald-500'} text-black`
                                                : 'bg-white/5 border border-white/10 text-zinc-500 hover:text-white'
                                            }`}
                                        >
                                            {level.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <p className="text-[10px] text-zinc-600 uppercase font-bold tracking-wider leading-relaxed">
                                {staff.permission_level === 'READ_ONLY' && 'Restricted to observation and report viewing. Cannot modify hierarchy or triage state.'}
                                {staff.permission_level === 'WRITE' && 'Authorized for full triage operations, bug review, and report state modification.'}
                                {staff.permission_level === 'FULL_CONTROL' && 'Total command authority over sector members and tactical configurations.'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}

function AssignmentFlowView({ allStaff = [], teams = [], onBack, onAssign, preSelectedTeamId }) {
    const [search, setSearch] = useState('');
    const [searchTeam, setSearchTeam] = useState('');
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [selectedTeamId, setSelectedTeamId] = useState(preSelectedTeamId || null);
    const [permissionLevel, setPermissionLevel] = useState('WRITE');

    const selectedTeam = useMemo(() => teams?.find(t => t.team_id === selectedTeamId), [teams, selectedTeamId]);
    const teamMembers = useMemo(() => allStaff?.filter(s => s.team_id === selectedTeamId) || [], [allStaff, selectedTeamId]);
    const leader = useMemo(() => teamMembers?.find(m => m.role === 'LEADER'), [teamMembers]);
    const regularMembers = useMemo(() => teamMembers?.filter(m => m.role !== 'LEADER') || [], [teamMembers]);

    const availableStaff = useMemo(() => {
        return allStaff?.filter(s => !s.team_id && (
            s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
            s.email?.toLowerCase().includes(search.toLowerCase())
        )) || [];
    }, [allStaff, search]);

    return (
        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex-1 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/5 space-y-6"
        >
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-black text-white uppercase tracking-[0.2em]">Personnel Deployment</h2>
                    <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.2em] mt-1">Strategic assignment of available units to tactical sectors</p>
                </div>
                <button 
                    onClick={onBack}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition-all group"
                >
                    <X size={16} className="group-hover:rotate-90 transition-transform" />
                    <span className="text-[9px] font-black uppercase tracking-widest">Abort</span>
                </button>
            </div>

            {/* Step 1: Sector Selection */}
            <section className="space-y-6">
                <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-black text-indigo-500 uppercase tracking-[0.3em] flex items-center gap-3">
                        <span className="w-6 h-6 rounded-lg bg-indigo-500 text-black flex items-center justify-center text-[10px]">01</span>
                        Select Target Sector
                    </h3>
                    <div className="relative w-64">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={14} />
                        <input 
                            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-[9px] font-bold text-white outline-none focus:border-indigo-500/50 transition-all"
                            placeholder="SEARCH_SECTORS..."
                            value={searchTeam}
                            onChange={(e) => setSearchTeam(e.target.value)}
                        />
                    </div>
                </div>
                
                <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-zinc-800">
                    {teams.filter(t => t.team_name.toLowerCase().includes(searchTeam.toLowerCase())).map(t => (
                        <button 
                            key={t.team_id}
                            onClick={() => {
                                setSelectedTeamId(t.team_id);
                                setSelectedStaff(null);
                            }}
                            className={`flex-shrink-0 px-6 py-5 rounded-2xl border transition-all duration-300 text-left min-w-[200px] ${
                                selectedTeamId === t.team_id 
                                ? 'bg-indigo-500 border-indigo-400 text-black shadow-[0_0_20px_rgba(99,102,241,0.2)]' 
                                : 'bg-white/5 border-white/5 hover:border-white/20 text-white'
                            }`}
                        >
                            <Shield className={selectedTeamId === t.team_id ? 'text-black' : 'text-indigo-500'} size={20} />
                            <div className="mt-3">
                                <div className="text-xs font-black uppercase tracking-widest truncate">{t.team_name}</div>
                                <div className={`text-[8px] font-bold uppercase mt-1 ${selectedTeamId === t.team_id ? 'text-black/60' : 'text-zinc-500'}`}>
                                    {allStaff.filter(s => s.team_id === t.team_id).length} UNITS
                                </div>
                            </div>
                        </button>
                    ))}
                    {teams.filter(t => t.team_name.toLowerCase().includes(searchTeam.toLowerCase())).length === 0 && (
                        <div className="text-[10px] font-black text-zinc-700 uppercase py-4">No sectors found matching search</div>
                    )}
                </div>
            </section>

            {selectedTeam && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-4">
                    {/* Step 2: Team Preview */}
                    <div className="lg:col-span-5 space-y-8">
                        <h3 className="text-[11px] font-black text-amber-500 uppercase tracking-[0.3em] flex items-center gap-3">
                            <span className="w-6 h-6 rounded-lg bg-amber-500 text-black flex items-center justify-center text-[10px]">02</span>
                            Current Deployment: {selectedTeam.team_name}
                        </h3>
                        
                        <div className="bg-white/5 border border-white/5 rounded-3xl p-6 space-y-6">
                            {/* Leader Slot */}
                            <div>
                                <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-3">Commanding Officer</div>
                                {leader ? (
                                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                                        <div className="w-10 h-10 rounded-xl bg-amber-500 text-black flex items-center justify-center font-black text-base">
                                            {leader.full_name?.[0]}
                                        </div>
                                        <div>
                                            <div className="text-[10px] font-black text-white uppercase tracking-widest">{leader.full_name}</div>
                                            <div className="text-[7px] font-bold text-amber-500 uppercase tracking-widest mt-1">Sector Leader</div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="p-3 rounded-2xl border-2 border-dashed border-white/5 flex items-center justify-center text-[9px] font-black text-zinc-700 uppercase tracking-widest">
                                        NO LEADER
                                    </div>
                                )}
                            </div>

                            {/* Members Grid */}
                            <div>
                                <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-3">Tactical Units</div>
                                <div className="flex flex-wrap gap-2">
                                    {regularMembers.length > 0 ? regularMembers.map(m => (
                                        <div key={m.staff_id} className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[10px] font-black text-zinc-400" title={m.full_name}>
                                            {m.full_name?.[0]}
                                        </div>
                                    )) : (
                                        <div className="text-[8px] font-bold text-zinc-800 uppercase tracking-widest py-1">Empty</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Step 3: Selection */}
                    <div className="lg:col-span-7 space-y-8">
                        <div className="flex items-center justify-between">
                            <h3 className="text-[11px] font-black text-emerald-500 uppercase tracking-[0.3em] flex items-center gap-3">
                                <span className="w-6 h-6 rounded-lg bg-emerald-500 text-black flex items-center justify-center text-[10px]">03</span>
                                Available Personnel
                            </h3>
                            <div className="relative w-64">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={14} />
                                <input 
                                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-[9px] font-bold text-white outline-none focus:border-indigo-500/50 transition-all"
                                    placeholder="SEARCH_AVAILABILITY..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[450px] overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-zinc-800">
                            {availableStaff.length > 0 ? availableStaff.map(s => (
                                <button 
                                    key={s.staff_id}
                                    onClick={() => setSelectedStaff(s)}
                                    className={`group p-5 rounded-[28px] border transition-all text-left flex items-center gap-5 ${
                                        selectedStaff?.staff_id === s.staff_id 
                                        ? 'bg-emerald-500 border-emerald-400 text-black shadow-[0_0_30px_rgba(16,185,129,0.2)]' 
                                        : 'bg-white/5 border-white/5 hover:border-white/20 text-white'
                                    }`}
                                >
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-black ${
                                        selectedStaff?.staff_id === s.staff_id ? 'bg-black text-emerald-500' : 'bg-zinc-900 text-zinc-500'
                                    }`}>
                                        {s.full_name?.[0] || '?'}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-xs font-black uppercase tracking-widest truncate">{s.full_name}</div>
                                        <div className={`text-[8px] font-bold uppercase mt-1 truncate ${selectedStaff?.staff_id === s.staff_id ? 'text-black/60' : 'text-zinc-600'}`}>{s.email}</div>
                                    </div>
                                    {selectedStaff?.staff_id === s.staff_id && <Check size={20} />}
                                </button>
                            )) : (
                                <div className="col-span-2 py-12 text-center bg-white/5 border border-dashed border-white/10 rounded-[32px]">
                                    <Users size={32} className="text-zinc-800 mx-auto mb-4" />
                                    <div className="text-[10px] font-black text-zinc-700 uppercase tracking-widest">No available personnel matching search</div>
                                </div>
                            )}
                        </div>

                        {/* Action Bar */}
                        <div className="space-y-6 pt-4">
                            <div className="flex items-center justify-between p-5 rounded-3xl bg-white/5 border border-white/5">
                                <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Access Clearance</div>
                                <div className="flex gap-1.5">
                                    {[
                                        { id: 'READ_ONLY', label: 'View', color: 'zinc' },
                                        { id: 'WRITE', label: 'Edit', color: 'indigo' },
                                        { id: 'FULL_CONTROL', label: 'Full', color: 'emerald' }
                                    ].map(level => (
                                        <button
                                            key={level.id}
                                            onClick={() => setPermissionLevel(level.id)}
                                            className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${
                                                permissionLevel === level.id
                                                ? `bg-${level.id === 'READ_ONLY' ? 'zinc-500' : level.id === 'WRITE' ? 'indigo-500' : 'emerald-500'} text-black`
                                                : 'bg-white/5 border border-white/10 text-zinc-500 hover:text-white'
                                            }`}
                                        >
                                            {level.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <button 
                                disabled={!selectedStaff || !selectedTeamId}
                                onClick={() => onAssign(selectedStaff.staff_id, selectedTeamId, permissionLevel)}
                                className={`w-full py-4 rounded-3xl text-[10px] font-black uppercase tracking-[0.3em] transition-all duration-500 ${
                                    selectedStaff && selectedTeamId
                                    ? 'bg-white text-black hover:bg-indigo-500 shadow-xl scale-[1.01]'
                                    : 'bg-zinc-900 text-zinc-700 border border-white/5 cursor-not-allowed opacity-50'
                                }`}
                            >
                                {selectedStaff ? `DEPLOY ${selectedStaff.full_name} TO ${selectedTeam?.team_name || 'SECTOR'}` : 'Awaiting Selection'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </motion.div>
    );
}

function LeaderSwapModal({ isOpen, onClose, onConfirm, newLeader, oldLeader }) {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/80 backdrop-blur-md"
                    />
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-lg bg-[#0c0d0e] border border-amber-500/20 rounded-[40px] overflow-hidden shadow-2xl"
                    >
                        <div className="absolute top-0 left-0 w-full h-1 bg-amber-500" />
                        <div className="p-12 text-center">
                            <div className="w-20 h-20 rounded-3xl bg-amber-500/10 flex items-center justify-center mx-auto mb-8 border border-amber-500/20">
                                <Trophy className="text-amber-500" size={32} />
                            </div>
                            <h2 className="text-2xl font-black text-white uppercase tracking-widest mb-4">Leadership Conflict</h2>
                            <p className="text-zinc-500 text-sm leading-relaxed mb-10">
                                <span className="text-white font-bold">{oldLeader?.full_name}</span> is currently the leader of this sector. 
                                Promoting <span className="text-amber-500 font-bold">{newLeader?.full_name}</span> will demote the current leader to a regular operative.
                            </p>
                            <div className="flex gap-4">
                                <button 
                                    onClick={onClose}
                                    className="flex-1 py-4 rounded-2xl bg-white/5 border border-white/10 text-zinc-400 text-[10px] font-black uppercase tracking-widest hover:text-white transition-all"
                                >
                                    ABORT_SWAP
                                </button>
                                <button 
                                    onClick={onConfirm}
                                    className="flex-1 py-4 rounded-2xl bg-amber-500 text-black font-black text-[10px] uppercase tracking-widest shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:bg-amber-400 transition-all"
                                >
                                    CONFIRM_DISPLACEMENT
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

function ConfirmDeleteModal({ isOpen, onClose, onConfirm, teamName }) {
    const [confirmText, setConfirmText] = useState('');
    const isMatched = confirmText.toUpperCase() === 'DELETE';

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/90 backdrop-blur-md"
                    />
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-md bg-[#0c0d0e] border border-red-500/20 rounded-[32px] p-8 shadow-2xl"
                    >
                        <div className="text-center mb-8">
                            <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-6">
                                <Trash2 className="text-red-500" size={32} />
                            </div>
                            <h2 className="text-xl font-black text-white uppercase tracking-widest mb-2">Delete Team</h2>
                            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-4 leading-relaxed">
                                You are about to delete <span className="text-white">{teamName}</span>. 
                                All assigned members will be moved to the <span className="text-red-400">Reserve Pool</span>.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest text-center">
                                Type <span className="text-red-500">DELETE</span> to confirm deletion
                            </p>
                            <input 
                                autoFocus
                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-center text-xs font-black text-white uppercase tracking-[0.3em] outline-none focus:border-red-500/50 transition-all placeholder:text-zinc-800"
                                placeholder="TYPE HERE..."
                                value={confirmText}
                                onChange={(e) => setConfirmText(e.target.value)}
                            />
                        </div>

                        <div className="flex gap-3 mt-8">
                            <button 
                                onClick={onClose}
                                className="flex-1 py-4 rounded-2xl bg-white/5 border border-white/10 text-zinc-400 text-[10px] font-black uppercase tracking-widest hover:text-white transition-all"
                            >
                                ABORT
                            </button>
                            <button 
                                disabled={!isMatched}
                                onClick={() => {
                                    onConfirm();
                                    setConfirmText('');
                                }}
                                className={`flex-1 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${
                                    isMatched 
                                    ? 'bg-red-500 text-black shadow-[0_0_20px_rgba(239,68,68,0.3)] hover:bg-red-400' 
                                    : 'bg-zinc-800 text-zinc-600 cursor-not-allowed opacity-50'
                                }`}
                            >
                                CONFIRM_DELETE
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

function CreateStaffModal({ isOpen, onClose, onCreate }) {
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        full_name: '', // Will be derived from email
        staff_type: 'OPERATIVE'
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        if (formData.password !== formData.confirmPassword) {
            toast.error("PASSWORDS_DO_NOT_MATCH");
            return;
        }
        // Derive full_name from email if not provided
        const finalData = {
            ...formData,
            full_name: formData.full_name || formData.email.split('@')[0]
        };
        onCreate(finalData);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/80 backdrop-blur-md"
                    />
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-xl bg-[#0c0d0e] border border-white/10 rounded-[40px] shadow-2xl max-h-[90vh] overflow-y-auto"
                    >
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
                        
                        <div className="p-8 md:p-12">
                            <div className="flex items-center justify-between mb-10">
                                <div>
                                    <h2 className="text-2xl font-black text-white uppercase tracking-[0.2em]">New Trigger Account</h2>
                                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] mt-2">Create new account & send activation email</p>
                                </div>
                                <button onClick={onClose} className="p-3 text-zinc-500 hover:text-white bg-white/5 rounded-2xl transition-colors">
                                    <X size={20} />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-8">
                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3 ml-1">Secure Email Address</label>
                                        <div className="relative group">
                                            <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-600 group-focus-within:text-indigo-500 transition-colors" size={18} />
                                            <input 
                                                required
                                                type="email"
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl pl-14 pr-6 py-4 text-xs font-bold text-white outline-none focus:border-indigo-500/50 transition-all placeholder:text-zinc-700"
                                                placeholder="operative@cypher.com"
                                                value={formData.email}
                                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3 ml-1">Temporary Password</label>
                                            <div className="relative group">
                                                <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-600 group-focus-within:text-indigo-500 transition-colors" size={18} />
                                                <input 
                                                    required
                                                    type="password"
                                                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-14 pr-6 py-4 text-xs font-bold text-white outline-none focus:border-indigo-500/50 transition-all placeholder:text-zinc-700"
                                                    placeholder="••••••••"
                                                    value={formData.password}
                                                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3 ml-1">Confirm Password</label>
                                            <div className="relative group">
                                                <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-600 group-focus-within:text-indigo-500 transition-colors" size={18} />
                                                <input 
                                                    required
                                                    type="password"
                                                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-14 pr-6 py-4 text-xs font-bold text-white outline-none focus:border-indigo-500/50 transition-all placeholder:text-zinc-700"
                                                    placeholder="••••••••"
                                                    value={formData.confirmPassword}
                                                    onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-6 rounded-[24px] bg-amber-500/5 border border-amber-500/10 flex items-start gap-4">
                                    <ShieldAlert className="text-amber-500 shrink-0" size={20} />
                                    <p className="text-[9px] font-bold text-amber-500/80 uppercase leading-relaxed tracking-wider">
                                        An activation link will be dispatched to the specified email. The account will remain <span className="text-amber-500">LOCKED</span> until verification is complete.
                                    </p>
                                </div>

                                <button 
                                    type="submit"
                                    className="w-full py-5 rounded-[24px] bg-indigo-500 hover:bg-indigo-400 text-black text-[11px] font-black uppercase tracking-[0.3em] shadow-[0_0_30px_rgba(99,102,241,0.2)] transition-all"
                                >
                                    CREATE ACCOUNT
                                </button>
                            </form>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

function CreateSectorModal({ isOpen, onClose, onCreate }) {
    const [name, setName] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (name.trim()) {
            onCreate(name.toUpperCase());
            setName('');
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/80 backdrop-blur-md"
                    />
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-md bg-[#0c0d0e] border border-white/10 rounded-[32px] overflow-hidden shadow-2xl"
                    >
                        <form onSubmit={handleSubmit} className="p-8">
                            <div className="flex items-center justify-between mb-8">
                                <div>
                                    <h2 className="text-xl font-black text-white uppercase tracking-widest">Create New Team</h2>
                                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Initialize a new team for management</p>
                                </div>
                                <button type="button" onClick={onClose} className="p-2 text-zinc-500 hover:text-white bg-white/5 rounded-xl transition-colors">
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-2 ml-1">Team Name</label>
                                    <input 
                                        autoFocus
                                        required
                                        placeholder="E.G. GAMMA_STRIKE"
                                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-xs font-black text-white uppercase tracking-[0.2em] outline-none focus:border-indigo-500/50 transition-all"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                    />
                                </div>
                            </div>

                            <button 
                                type="submit"
                                className="w-full mt-8 py-4 rounded-2xl bg-indigo-500 hover:bg-indigo-400 text-black text-xs font-black uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(99,102,241,0.2)] transition-all"
                            >
                                INITIALIZE_SECTOR
                            </button>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

export default function TriggerTeamManagement() {
    const qc = useQueryClient();
    
    // View Management
    const [view, setView] = useState('LIST'); // LIST | STAFF_DETAIL | ASSIGN_MEMBER
    const [activeStaff, setActiveStaff] = useState(null);
    const [preSelectedTeamId, setPreSelectedTeamId] = useState(null);

    // Modals
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isSectorModalOpen, setIsSectorModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isLeaderModalOpen, setIsLeaderModalOpen] = useState(false);
    const [teamToDelete, setTeamToDelete] = useState(null);
    const [pendingLeaderChange, setPendingLeaderChange] = useState(null);

    // Lock body and dashboard scroll when any modal is open
    useEffect(() => {
        const anyOpen = isCreateModalOpen || isSectorModalOpen || isDeleteModalOpen || isLeaderModalOpen;
        const mainEl = document.querySelector('.dash-main');
        
        if (anyOpen) {
            document.body.style.overflow = 'hidden';
            if (mainEl) {
                mainEl.style.overflow = 'hidden';
                mainEl.style.paddingRight = '6px'; // Prevent layout shift from scrollbar removal
            }
        } else {
            document.body.style.overflow = 'unset';
            if (mainEl) {
                mainEl.style.overflow = 'auto';
                mainEl.style.paddingRight = '0px';
            }
        }
        return () => { 
            document.body.style.overflow = 'unset';
            if (mainEl) {
                mainEl.style.overflow = 'auto';
                mainEl.style.paddingRight = '0px';
            }
        };
    }, [isCreateModalOpen, isSectorModalOpen, isDeleteModalOpen, isLeaderModalOpen]);

    const { data: teams = [], isLoading: teamsLoading, error: teamsError } = useQuery({
        queryKey: ['management-teams'],
        queryFn: async () => {
            const res = await managementApi.getTeams();
            return res.data || [];
        }
    });

    const { data: staff = [], isLoading: staffLoading, error: staffError } = useQuery({
        queryKey: ['management-staff'],
        queryFn: async () => {
            const res = await managementApi.getStaff();
            return res.data || [];
        }
    });

    const updateMutation = useMutation({
        mutationFn: ({ staffId, teamId, role, permission_level }) => managementApi.updateHierarchy(staffId, { 
            team_id: teamId,
            role: role || 'MEMBER',
            permission_level: permission_level
        }),
        onSuccess: () => {
            toast.success('Tactical displacement confirmed');
            qc.invalidateQueries(['management-teams']);
            qc.invalidateQueries(['management-staff']);
            setView('LIST');
        }
    });

    const updateTeamMutation = useMutation({
        mutationFn: ({ teamId, name }) => managementApi.updateTeam(teamId, { team_name: name }),
        onSuccess: () => {
            toast.success('Sector Renamed: Command Identity Synchronized');
            qc.invalidateQueries(['management-teams']);
        }
    });

    const deleteTeamMutation = useMutation({
        mutationFn: (teamId) => managementApi.deleteTeam(teamId),
        onSuccess: () => {
            toast.success('Sector Decommissioned: Neural Pathing Reset');
            qc.invalidateQueries(['management-teams']);
            qc.invalidateQueries(['management-staff']);
            setIsDeleteModalOpen(false);
            setTeamToDelete(null);
        },
        onError: (err) => toast.error(err.response?.data?.detail || 'Decommissioning Failed')
    });

    const createTeamMutation = useMutation({
        mutationFn: (name) => managementApi.createTeam({ team_name: name }),
        onSuccess: () => {
            toast.success('New Sector Initialized');
            qc.invalidateQueries(['management-teams']);
            setIsSectorModalOpen(false);
        }
    });

    const createStaffMutation = useMutation({
        mutationFn: (data) => adminApi.createStaff(data),
        onSuccess: () => {
            toast.success('Personnel Dispatched: Verification Email Sent');
            qc.invalidateQueries(['management-staff']);
            setIsCreateModalOpen(false);
        },
        onError: (err) => toast.error(err.response?.data?.detail || 'Recruitment Failed')
    });

    const handleToggleLeader = async (member) => {
        if (member.role === 'LEADER') {
            // Already leader, just demote
            updateMutation.mutate({ 
                staffId: member.staff_id, 
                team_id: member.team_id, 
                role: 'MEMBER' 
            });
            if (activeStaff?.staff_id === member.staff_id) {
                setActiveStaff({...member, role: 'MEMBER'});
            }
            return;
        }

        // Trying to promote. Check for existing leader in this team.
        const currentLeader = staff.find(s => s.team_id === member.team_id && s.role === 'LEADER');
        
        if (currentLeader) {
            setPendingLeaderChange({
                newLeader: member,
                oldLeader: currentLeader
            });
            setIsLeaderModalOpen(true);
        } else {
            // No leader, just promote
            updateMutation.mutate({ 
                staffId: member.staff_id, 
                team_id: member.team_id, 
                role: 'LEADER' 
            });
            if (activeStaff?.staff_id === member.staff_id) {
                setActiveStaff({...member, role: 'LEADER'});
            }
        }
    };

    const confirmLeaderSwap = async () => {
        if (!pendingLeaderChange) return;

        const { newLeader, oldLeader } = pendingLeaderChange;

        try {
            // 1. Demote old leader
            await managementApi.updateHierarchy(oldLeader.staff_id, {
                team_id: oldLeader.team_id,
                role: 'MEMBER'
            });

            // 2. Promote new leader
            await updateMutation.mutateAsync({
                staffId: newLeader.staff_id,
                teamId: newLeader.team_id,
                role: 'LEADER'
            });

            if (activeStaff?.staff_id === newLeader.staff_id) {
                setActiveStaff({...newLeader, role: 'LEADER'});
            }

            setIsLeaderModalOpen(false);
            setPendingLeaderChange(null);
        } catch (error) {
            toast.error("Failed to synchronize leadership swap");
        }
    };

    if (teamsLoading || staffLoading) {
        return <LoadingSpinner fullPage title="Synchronizing Command Grid..." />;
    }

    if (teamsError || staffError) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-center">
                <ShieldAlert size={48} className="text-red-500 mb-4" />
                <h2 className="text-xl font-black text-white uppercase tracking-widest">Tactical Link Failure</h2>
                <p className="text-zinc-500 mt-2 uppercase text-[10px] font-bold">Unable to retrieve command data from the neural grid.</p>
                <button 
                    onClick={() => qc.invalidateQueries()}
                    className="mt-6 px-8 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-all"
                >
                    RETRY_HANDSHAKE
                </button>
            </div>
        );
    }

    return (
        <div className="pb-20 pt-10 px-4 max-w-7xl mx-auto min-h-screen lg:h-[calc(100vh-64px)] lg:overflow-hidden lg:flex lg:flex-col">
            <AnimatePresence mode="wait">
                {view === 'LIST' && (
                    <motion.div 
                        key="list"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="flex-1 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/5 space-y-12"
                    >
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                            <PageHeader 
                                title="Team Orchestration" 
                                subtitle="Tactical management of trigger sectors and operative deployment."
                            />
                            <div className="flex gap-3">
                                <button 
                                    onClick={() => setIsCreateModalOpen(true)}
                                    className="flex items-center gap-3 px-5 py-3 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:border-white/20 transition-all"
                                >
                                    <UserPlus size={16} />
                                    <span className="text-[9px] font-black uppercase tracking-widest">Add User</span>
                                </button>
                                <button 
                                    onClick={() => setIsSectorModalOpen(true)}
                                    className="flex items-center gap-3 px-6 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-black transition-all shadow-[0_0_20px_rgba(99,102,241,0.1)]"
                                >
                                    <Shield size={16} />
                                    <span className="text-[9px] font-black uppercase tracking-widest">New Team</span>
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <PremiumStatBox title="Active Teams" value={teams?.length || 0} icon={Shield} color="indigo" />
                            <PremiumStatBox title="Total Members" value={staff?.length || 0} icon={Users} color="emerald" />
                            <PremiumStatBox title="Team Leaders" value={(staff?.filter(s => s.role === 'LEADER') || []).length} icon={Trophy} color="amber" />
                            <PremiumStatBox title="Reserve Pool" value={(staff?.filter(s => !s.team_id) || []).length} icon={ShieldAlert} color="red" />
                        </div>

                        <div className="space-y-6">
                            {teams && teams.length > 0 ? (
                                teams.map(team => (
                                    <TeamCard 
                                        key={team.team_id}
                                        team={team}
                                        members={staff?.filter(s => s.team_id === team.team_id) || []}
                                        onEditName={(teamId, name) => updateTeamMutation.mutate({ teamId, name })}
                                        onAddMember={(teamId) => {
                                            setPreSelectedTeamId(teamId);
                                            setView('ASSIGN_MEMBER');
                                        }}
                                        onToggleLeader={handleToggleLeader}
                                        onRemoveMember={(staffId) => {
                                            updateMutation.mutate({ staffId, teamId: null, role: 'MEMBER' });
                                        }}
                                        onDeleteTeam={(t) => {
                                            setTeamToDelete(t);
                                            setIsDeleteModalOpen(true);
                                        }}
                                        onViewStaff={(s) => {
                                            setActiveStaff(s);
                                            setView('STAFF_DETAIL');
                                        }}
                                    />
                                ))
                            ) : (
                                <EmptyState 
                                    icon={Shield}
                                    title="No Teams Defined"
                                    description="Create a new team to begin member assignment."
                                    action={{
                                        label: "CREATE_FIRST_TEAM",
                                        onClick: () => setIsSectorModalOpen(true)
                                    }}
                                />
                            )}
                        </div>
                    </motion.div>
                )}

                {view === 'STAFF_DETAIL' && activeStaff && (
                    <StaffDetailView 
                        staff={activeStaff}
                        teams={teams}
                        onBack={() => setView('LIST')}
                        onToggleLeader={handleToggleLeader}
                        onUpdatePermission={(staffId, level) => {
                            updateMutation.mutate({ staffId, teamId: activeStaff.team_id, role: activeStaff.role, permission_level: level });
                            setActiveStaff({...activeStaff, permission_level: level});
                        }}
                        onRemove={(staffId) => {
                            updateMutation.mutate({ staffId, teamId: null, role: 'MEMBER' });
                            setView('LIST');
                        }}
                    />
                )}

                {view === 'ASSIGN_MEMBER' && (
                    <AssignmentFlowView 
                        allStaff={staff}
                        teams={teams}
                        preSelectedTeamId={preSelectedTeamId}
                        onBack={() => setView('LIST')}
                        onAssign={(staffId, teamId, level) => updateMutation.mutate({ staffId, teamId, role: 'MEMBER', permission_level: level })}
                    />
                )}
            </AnimatePresence>

            <CreateStaffModal 
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onCreate={(data) => createStaffMutation.mutate(data)}
            />

            <CreateSectorModal 
                isOpen={isSectorModalOpen}
                onClose={() => setIsSectorModalOpen(false)}
                onCreate={(name) => createTeamMutation.mutate(name)}
            />

            <ConfirmDeleteModal 
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                teamName={teamToDelete?.team_name}
                onConfirm={() => deleteTeamMutation.mutate(teamToDelete.team_id)}
            />

            <LeaderSwapModal 
                isOpen={isLeaderModalOpen}
                onClose={() => setIsLeaderModalOpen(false)}
                newLeader={pendingLeaderChange?.newLeader}
                oldLeader={pendingLeaderChange?.oldLeader}
                onConfirm={confirmLeaderSwap}
            />
        </div>
    );
}

