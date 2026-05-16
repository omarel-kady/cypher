import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
    Users, Shield, UserPlus, ShieldAlert, MoreHorizontal, 
    User, Search, Filter, Settings, Info, ChevronRight, 
    Trophy, Clock, Activity, Zap, Plus, Edit2, Check, X,
    Mail, UserCheck, ShieldCheck, Trash2, Lock
} from 'lucide-react';
import { managementApi, adminApi } from '../../api';
import { PageHeader, EmptyState, LoadingSpinner } from '../../components/common';
import { PremiumCard, PremiumStatBox } from '../../components/PremiumUI';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

// --- Sub-components ---

function TeamRow({ team, members, onEditName, onAddMember, onToggleLeader, onRemoveMember, onDeleteTeam }) {
    const [isEditing, setIsEditing] = useState(false);
    const [newName, setNewName] = useState(team.team_name);
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const leader = members.find(m => m.role === 'LEADER');
    const regularMembers = members.filter(m => m.role !== 'LEADER');

    const handleSaveName = () => {
        if (newName.trim() && newName !== team.team_name) {
            onEditName(team.team_id, newName);
        }
        setIsEditing(false);
    };

    return (
        <div className="bg-[#0c0d0e] border border-white/5 rounded-[24px] p-4 group hover:border-indigo-500/20 transition-all duration-500">
            <div className="flex items-center gap-6">
                {/* Team Info & Name Editing */}
                <div className="w-64 flex-shrink-0">
                    <div className="flex items-center gap-3 mb-1">
                        {isEditing ? (
                            <div className="flex items-center gap-2 flex-1">
                                <input 
                                    autoFocus
                                    className="bg-white/5 border border-indigo-500/50 rounded-lg px-2 py-1 text-xs font-black text-white uppercase tracking-widest w-full outline-none"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                                />
                                <button onClick={handleSaveName} className="text-emerald-500 hover:text-emerald-400">
                                    <Check size={14} />
                                </button>
                                <button onClick={() => { setIsEditing(false); setNewName(team.team_name); }} className="text-red-500 hover:text-red-400">
                                    <X size={14} />
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 group/title">
                                <h3 className="text-sm font-black text-white uppercase tracking-widest truncate max-w-[180px]">
                                    {team.team_name}
                                </h3>
                                <button 
                                    onClick={() => setIsEditing(true)}
                                    className="opacity-0 group-hover/title:opacity-100 text-zinc-500 hover:text-indigo-400 transition-all"
                                >
                                    <Edit2 size={12} />
                                </button>
                            </div>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-tighter">
                            Active Units: {members.length}
                        </span>
                        <div className="w-1 h-1 rounded-full bg-zinc-700" />
                        <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-tighter">
                            Load: {members.reduce((acc, m) => acc + (m.current_load || 0), 0)}
                        </span>
                    </div>
                </div>

                {/* Team Leader Column */}
                <div className="w-48 flex-shrink-0 border-l border-r border-white/5 px-4">
                    <div className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mb-2">Team Leader</div>
                    {leader ? (
                        <div className="flex items-center gap-3 p-2 rounded-xl bg-amber-500/5 border border-amber-500/20">
                            <div className="w-8 h-8 rounded-lg bg-amber-500 text-black flex items-center justify-center font-bold text-xs">
                                {leader.full_name?.[0] || '?'}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-[10px] font-black text-white uppercase truncate">{leader.full_name || 'Unknown'}</div>
                                <button 
                                    onClick={() => onToggleLeader(leader)}
                                    className="text-[8px] font-bold text-amber-500 hover:text-amber-400 uppercase tracking-tighter transition-colors"
                                >
                                    Demote
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="h-12 rounded-xl border border-dashed border-white/10 bg-white/[0.02] flex items-center justify-center">
                            <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">VACANT</span>
                        </div>
                    )}
                </div>

                {/* Members Horizontal Grid */}
                <div className="flex-1 overflow-x-auto scrollbar-none py-2">
                    <div className="flex items-center gap-3">
                        {regularMembers.map(member => (
                            <div key={member.staff_id} className="group/member relative">
                                <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-white/5 flex items-center justify-center text-zinc-300 font-bold group-hover/member:border-indigo-500/30 group-hover/member:text-white transition-all duration-300">
                                    {member.full_name?.[0] || '?'}
                                </div>
                                {/* Hover Card */}
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-32 bg-zinc-900 border border-white/10 p-2 rounded-lg shadow-2xl opacity-0 group-hover/member:opacity-100 pointer-events-none transition-all z-10">
                                    <div className="text-[9px] font-black text-white uppercase mb-1">{member.full_name || 'Unknown'}</div>
                                    <div className="flex items-center justify-between gap-2">
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); onToggleLeader(member); }}
                                            className="text-[8px] font-black text-amber-500 uppercase hover:text-amber-400 pointer-events-auto"
                                        >
                                            Promote
                                        </button>
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); onRemoveMember(member.staff_id); }}
                                            className="text-[8px] font-black text-red-500 uppercase hover:text-red-400 pointer-events-auto"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                        
                        {/* Add Member Button */}
                        <button 
                            onClick={() => onAddMember(team.team_id)}
                            className="w-12 h-12 rounded-xl border-2 border-dashed border-white/10 bg-white/[0.02] flex items-center justify-center text-zinc-500 hover:border-indigo-500/30 hover:text-indigo-400 hover:bg-indigo-500/5 transition-all duration-300"
                        >
                            <Plus size={20} />
                        </button>
                    </div>
                </div>

                {/* Actions */}
                <div className="w-12 flex-shrink-0 flex items-center justify-center relative">
                    <button 
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        className="p-2 text-zinc-500 hover:text-white transition-colors"
                    >
                        <MoreHorizontal size={18} />
                    </button>

                    <AnimatePresence>
                        {isMenuOpen && (
                            <>
                                <div className="fixed inset-0 z-40" onClick={() => setIsMenuOpen(false)} />
                                <motion.div 
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                    className="absolute right-0 top-full mt-2 w-48 bg-[#0c0d0e] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden"
                                >
                                    <button 
                                        onClick={() => { setIsEditing(true); setIsMenuOpen(false); }}
                                        className="w-full flex items-center gap-3 px-4 py-3 text-left text-zinc-400 hover:text-white hover:bg-white/5 transition-all"
                                    >
                                        <Edit2 size={14} />
                                        <span className="text-[10px] font-black uppercase tracking-widest">Edit Team Name</span>
                                    </button>
                                    <button 
                                        onClick={() => { onDeleteTeam(team); setIsMenuOpen(false); }}
                                        className="w-full flex items-center gap-3 px-4 py-3 text-left text-red-500/80 hover:text-red-500 hover:bg-red-500/5 transition-all border-t border-white/5"
                                    >
                                        <Trash2 size={14} />
                                        <span className="text-[10px] font-black uppercase tracking-widest">Delete Team</span>
                                    </button>
                                </motion.div>
                            </>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}

function ConfirmDeleteModal({ isOpen, onClose, onConfirm, teamName }) {
    const [confirmText, setConfirmText] = useState('');
    const isMatched = confirmText.toUpperCase() === 'DELETE';

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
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

function AddMemberModal({ isOpen, onClose, onAdd, unassignedStaff }) {
    const [search, setSearch] = useState('');
    
    const filtered = useMemo(() => {
        return unassignedStaff.filter(s => 
            s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
            s.email?.toLowerCase().includes(search.toLowerCase())
        );
    }, [unassignedStaff, search]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                    />
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-lg bg-[#0c0d0e] border border-white/10 rounded-[32px] overflow-hidden shadow-2xl"
                    >
                        <div className="p-8">
                            <div className="flex items-center justify-between mb-8">
                                <div>
                                    <h2 className="text-xl font-black text-white uppercase tracking-widest">Assign Member</h2>
                                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Select personnel to add to this team</p>
                                </div>
                                <button onClick={onClose} className="p-2 text-zinc-500 hover:text-white bg-white/5 rounded-xl transition-colors">
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="relative mb-6">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={16} />
                                <input 
                                    autoFocus
                                    placeholder="SEARCH_BY_NAME_OR_EMAIL..."
                                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-4 text-xs font-black text-white uppercase tracking-widest outline-none focus:border-indigo-500/50 transition-all"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-zinc-800">
                                {filtered.map(staff => (
                                    <div 
                                        key={staff.staff_id}
                                        onClick={() => onAdd(staff.staff_id)}
                                        className="group flex items-center gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all cursor-pointer"
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-center font-bold text-zinc-400 group-hover:text-indigo-400 transition-colors">
                                            {staff.full_name[0]}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs font-black text-white uppercase truncate">{staff.full_name}</div>
                                            <div className="text-[9px] font-bold text-zinc-600 truncate">{staff.email}</div>
                                        </div>
                                        <button className="w-8 h-8 rounded-lg bg-indigo-500 text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Plus size={16} />
                                        </button>
                                    </div>
                                ))}
                                {filtered.length === 0 && (
                                    <div className="py-20 text-center opacity-20">
                                        <Users size={40} className="mx-auto mb-4" />
                                        <p className="text-xs font-black uppercase tracking-widest">No matching personnel found</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

function CreateStaffModal({ isOpen, onClose, onCreate }) {
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        password: '',
        staff_type: 'OPERATIVE'
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        onCreate(formData);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 overflow-hidden">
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
                        className="relative w-full max-w-xl bg-[#0c0d0e] border border-white/10 rounded-[40px] overflow-hidden shadow-2xl my-auto"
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
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3 ml-1">Full Legal Name</label>
                                            <div className="relative group">
                                                <User className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-600 group-focus-within:text-indigo-500 transition-colors" size={18} />
                                                <input 
                                                    required
                                                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-14 pr-6 py-4 text-xs font-bold text-white outline-none focus:border-indigo-500/50 transition-all placeholder:text-zinc-700"
                                                    placeholder="Enter full name"
                                                    value={formData.full_name}
                                                    onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3 ml-1">Role Type</label>
                                            <div className="relative">
                                                <select 
                                                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-xs font-bold text-white outline-none focus:border-indigo-500/50 appearance-none cursor-pointer transition-all uppercase tracking-widest"
                                                    value={formData.staff_type}
                                                    onChange={(e) => setFormData({...formData, staff_type: e.target.value})}
                                                >
                                                    <option value="OPERATIVE">OPERATIVE</option>
                                                    <option value="ADMIN">ADMINISTRATOR</option>
                                                    <option value="FINANCE">FINANCE_UNIT</option>
                                                </select>
                                                <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500">
                                                    <Shield size={16} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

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
                <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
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
                                CREATE_NEW_TEAM
                            </button>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

// --- Main Component ---

export default function TriggerTeamManagement() {
    const qc = useQueryClient();
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isSectorModalOpen, setIsSectorModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [activeTeamId, setActiveTeamId] = useState(null);
    const [teamToDelete, setTeamToDelete] = useState(null);

    // Lock body scroll when any modal is open
    useEffect(() => {
        const anyOpen = isAddModalOpen || isCreateModalOpen || isSectorModalOpen || isDeleteModalOpen;
        if (anyOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [isAddModalOpen, isCreateModalOpen, isSectorModalOpen, isDeleteModalOpen]);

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
        mutationFn: ({ staffId, teamId, role }) => managementApi.updateHierarchy(staffId, { 
            team_id: teamId,
            role: role || 'MEMBER'
        }),
        onSuccess: () => {
            toast.success('Grid Updated: Tactical Displacement Confirmed');
            qc.invalidateQueries(['management-teams']);
            qc.invalidateQueries(['management-staff']);
            setIsAddModalOpen(false);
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

    const unassigned = useMemo(() => {
        return staff?.filter(s => !s.team_id) || [];
    }, [staff]);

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
        <div className="pb-20 pt-10 px-4 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                <PageHeader 
                    title="Team Orchestration" 
                    subtitle="Tactical management of trigger sectors and operative deployment."
                />
                <div className="flex gap-3">
                    <button 
                        onClick={() => setIsCreateModalOpen(true)}
                        className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:border-white/20 transition-all"
                    >
                        <UserPlus size={18} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Create Trigger Account</span>
                    </button>
                    <button 
                        onClick={() => setIsSectorModalOpen(true)}
                        className="flex items-center gap-3 px-8 py-4 rounded-2xl bg-indigo-500 hover:bg-indigo-400 text-black transition-all shadow-[0_0_30px_rgba(99,102,241,0.1)]"
                    >
                        <Shield size={18} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Create New Team</span>
                    </button>
                </div>
            </div>

            {/* Stats Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-12">
                <PremiumStatBox title="Active Teams" value={teams?.length ?? 0} icon={Shield} color="indigo" />
                <PremiumStatBox title="Total Members" value={staff?.length ?? 0} icon={Users} color="emerald" />
                <PremiumStatBox title="Team Leaders" value={staff?.filter(s => s.role === 'LEADER').length ?? 0} icon={Trophy} color="amber" />
                <PremiumStatBox title="Reserve Pool" value={unassigned.length ?? 0} icon={ShieldAlert} color="red" />
            </div>

            {/* Tactical Grid */}
            <div className="space-y-6">
                {teams && teams.length > 0 ? (
                    teams.map(team => (
                        <TeamRow 
                            key={team.team_id}
                            team={team}
                            members={staff?.filter(s => s.team_id === team.team_id) || []}
                            onEditName={(teamId, name) => updateTeamMutation.mutate({ teamId, name })}
                            onAddMember={(teamId) => {
                                setActiveTeamId(teamId);
                                setIsAddModalOpen(true);
                            }}
                            onToggleLeader={(member) => {
                                const newRole = member.role === 'LEADER' ? 'MEMBER' : 'LEADER';
                                updateMutation.mutate({ 
                                    staffId: member.staff_id, 
                                    team_id: member.team_id, 
                                    role: newRole 
                                });
                            }}
                            onRemoveMember={(staffId) => {
                                updateMutation.mutate({ staffId, team_id: null, role: 'MEMBER' });
                            }}
                            onDeleteTeam={(t) => {
                                setTeamToDelete(t);
                                setIsDeleteModalOpen(true);
                            }}
                        />
                    ))
                ) : (
                    <div className="py-20 flex flex-col items-center justify-center border border-dashed border-white/5 rounded-[40px] bg-white/[0.01]">
                        <Shield size={40} className="text-zinc-800 mb-4" />
                        <h3 className="text-sm font-black text-zinc-600 uppercase tracking-[0.2em]">No Teams Defined</h3>
                        <p className="text-[10px] text-zinc-700 mt-2 uppercase font-bold tracking-widest">Create a new team to begin member assignment.</p>
                        <button 
                            onClick={() => setIsSectorModalOpen(true)}
                            className="mt-6 text-[10px] font-black text-indigo-500 hover:text-indigo-400 uppercase tracking-[0.2em] underline underline-offset-4"
                        >
                            CREATE_FIRST_TEAM
                        </button>
                    </div>
                )}
            </div>

            {/* Modals */}
            <AddMemberModal 
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                unassignedStaff={unassigned}
                onAdd={(staffId) => updateMutation.mutate({ staffId, team_id: activeTeamId })}
            />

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
        </div>
    );
}
