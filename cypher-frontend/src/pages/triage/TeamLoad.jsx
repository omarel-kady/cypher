import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { triageApi, managementApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { PageHeader, EmptyState } from '../../components/common';
import { PremiumCard, PremiumShimmer } from '../../components/PremiumUI';
import { Users, Activity, CheckCircle, AlertCircle, RotateCcw, ChevronDown, Shield, Eye, Pencil } from 'lucide-react';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

function LoadBar({ value, max = 20 }) {
    const pct = Math.min(100, Math.round((value / max) * 100));
    const color = pct > 80 ? '#ef4444' : pct > 50 ? '#f59e0b' : '#10b981';
    return (
        <div className="flex items-center gap-3">
            <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
                <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                />
            </div>
            <span className="text-xs font-semibold tabular-nums" style={{ color }}>{value}</span>
        </div>
    );
}

function ReassignModal({ onAssign, onClose, members = [] }) {
    const [selectedReport, setSelectedReport] = useState('');
    const [selectedStaff, setSelectedStaff] = useState('');

    const handleSubmit = () => {
        if (!selectedReport || !selectedStaff) return;
        onAssign({ report_id: selectedReport, staff_id: selectedStaff });
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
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
                className="relative w-full max-w-md rounded-[32px] p-8 space-y-8 shadow-2xl" 
                style={{ background: 'var(--dropdown-bg, rgba(12,13,15,0.98))', border: '1px solid var(--border)' }}
            >
                <h3 className="text-sm font-semibold text-white">Reassign Report</h3>

                <div className="space-y-4">
                    <div>
                        <label className="text-xs text-gray-500 mb-2 block ml-1">Report ID</label>
                        <input
                            value={selectedReport}
                            onChange={e => setSelectedReport(e.target.value)}
                            placeholder="Paste report UUID..."
                            className="input w-full font-mono"
                        />
                    </div>
                    <div>
                        <label className="text-xs text-gray-500 mb-2 block ml-1">Assign To</label>
                        <div className="relative">
                            <select
                                value={selectedStaff}
                                onChange={e => setSelectedStaff(e.target.value)}
                                className="input w-full appearance-none cursor-pointer"
                            >
                                <option value="">Select team member...</option>
                                {members?.filter(m => m.is_active).map(m => (
                                    <option key={m.staff_id} value={m.staff_id}>
                                        {m.full_name} (@{m.username}) — Load: {m.current_load}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                        </div>
                    </div>
                </div>

                <div className="flex gap-3 pt-2">
                    <button
                        onClick={handleSubmit}
                        disabled={!selectedReport || !selectedStaff}
                        className="btn btn-primary flex items-center gap-2 text-xs flex-1 disabled:opacity-40"
                    >
                        Reassign
                    </button>
                    <button
                        onClick={onClose}
                        className="btn btn-secondary flex items-center gap-2 text-xs"
                    >
                        Cancel
                    </button>
                </div>
            </motion.div>
        </div>
    );
}

function CustomPermissionDropdown({ value, onChange, disabled }) {
    const [isOpen, setIsOpen] = useState(false);
    
    const options = [
        { value: 'READ_ONLY', label: 'Read Only (See Only)', desc: 'View reports without write access', icon: Eye },
        { value: 'WRITE', label: 'Write (Edit/Validate Bugs)', desc: 'Full triage and edit permissions', icon: Pencil },
    ];
    
    const selectedOption = options.find(opt => opt.value === value) || options[0];
    const SelectedIcon = selectedOption.icon;
    
    useEffect(() => {
        if (!isOpen) return;
        const handleOutsideClick = (e) => {
            if (!e.target.closest('.custom-dropdown-container')) {
                setIsOpen(false);
            }
        };
        document.addEventListener('click', handleOutsideClick);
        return () => document.removeEventListener('click', handleOutsideClick);
    }, [isOpen]);
    
    return (
        <div className="relative custom-dropdown-container">
            <button
                type="button"
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                className="w-full flex items-center justify-between bg-black/40 hover:bg-black/60 border border-white/10 hover:border-indigo-500/30 rounded-xl text-xs text-white p-3 outline-none focus:border-indigo-500/50 transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]"
            >
                <div className="flex items-center gap-3">
                    <div className="p-1 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        <SelectedIcon size={14} />
                    </div>
                    <div className="text-left">
                        <span className="font-semibold block text-white/90 leading-tight">{selectedOption.label}</span>
                    </div>
                </div>
                <ChevronDown 
                    size={14} 
                    className={`text-gray-500 transition-transform duration-300 ${isOpen ? 'rotate-180 text-white' : ''}`} 
                />
            </button>
            
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.96 }}
                        transition={{ duration: 0.15, ease: 'easeOut' }}
                        className="absolute z-50 left-0 right-0 mt-2 rounded-2xl overflow-hidden border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl bg-[#0c0d0f]/95 p-1.5 space-y-1"
                    >
                        {options.map((opt) => {
                            const OptIcon = opt.icon;
                            const isSelected = opt.value === value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                        onChange(opt.value);
                                        setIsOpen(false);
                                    }}
                                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left text-xs transition-all ${
                                        isSelected 
                                            ? 'bg-indigo-500/10 border border-indigo-500/20 text-white shadow-[inset_0_1px_1px_rgba(99,102,241,0.1)]' 
                                            : 'border border-transparent hover:bg-white/[0.04] text-white/60 hover:text-white'
                                    }`}
                                >
                                    <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-indigo-500/20 text-indigo-400' : 'bg-white/5 text-gray-400'}`}>
                                        <OptIcon size={14} />
                                    </div>
                                    <div>
                                        <span className="font-semibold block leading-snug">{opt.label}</span>
                                        <span className="text-[10px] text-gray-500 block leading-tight mt-0.5">{opt.desc}</span>
                                    </div>
                                </button>
                            );
                        })}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default function TeamLoad() {
    const [showModal, setShowModal] = useState(false);
    const { user } = useAuthStore();
    const isAdmin = user?.user_type === 'ADMIN';
    const isLeaderOrAdmin = isAdmin || user?.staff?.role === 'LEADER';
    const qc = useQueryClient();

    useEffect(() => {
        if (showModal) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [showModal]);

    const { data, isLoading } = useQuery({
        queryKey: ['triageTeamMembers'],
        queryFn: () => triageApi.getTeamMembers().then(r => r.data),
        refetchInterval: 30000,
    });

    const members = data?.members || data?.items || (Array.isArray(data) ? data : []);

    const assignMutation = useMutation({
        mutationFn: ({ report_id, staff_id }) => triageApi.assignReport(report_id, staff_id),
        onSuccess: () => {
            toast.success('Report reassigned successfully');
            qc.invalidateQueries({ queryKey: ['triageTeamMembers'] });
            qc.invalidateQueries({ queryKey: ['triageQueue'] });
        },
        onError: (err) => toast.error(err?.response?.data?.detail || 'Reassignment failed'),
    });

    const permissionMutation = useMutation({
        mutationFn: ({ staff_id, permission_level }) => managementApi.updateMemberPermission(staff_id, { permission_level }),
        onSuccess: () => {
            toast.success('Permissions updated');
            qc.invalidateQueries({ queryKey: ['triageTeamMembers'] });
        },
        onError: (err) => toast.error(err?.response?.data?.detail || 'Failed to update permissions'),
    });

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-52 rounded-2xl" />)}
                </div>
            </div>
        );
    }

    const safeMembers = Array.isArray(members) ? members : [];
    const totalLoad     = safeMembers.reduce((s, m) => s + (m.current_load || 0), 0);
    const totalReviewed = safeMembers.reduce((s, m) => s + (m.total_reviewed || 0), 0);
    const activeCount   = safeMembers.filter(m => m.is_active).length;

    return (
        <div className="pb-20 space-y-6">
            <PageHeader
                title="Team Load"
                subtitle="Monitor analyst capacity, workload distribution, and reassign reports in real time."
                actions={
                    isAdmin && (
                        <button
                            onClick={() => setShowModal(true)}
                            className="btn btn-primary flex items-center gap-2 text-xs"
                        >
                            <RotateCcw size={14} /> Reassign Report
                        </button>
                    )
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'Active Analysts', value: activeCount, icon: Users, color: 'indigo' },
                    { label: 'Active Reports', value: totalLoad, icon: Activity, color: 'amber' },
                    { label: 'Total Reviewed', value: totalReviewed, icon: CheckCircle, color: 'emerald' },
                ].map(({ label, value, icon: Icon, color }, i) => (
                    <motion.div 
                        key={label}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="flex items-center gap-4 p-5 rounded-3xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition-all"
                    >
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-${color}-900/30 border border-${color}-800/30 shadow-[0_0_20px_rgba(0,0,0,0.2)]`}>
                            <Icon size={20} className={`text-${color}-400`} />
                        </div>
                        <div>
                            <div className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-1">{label}</div>
                            <div className="text-2xl font-black text-white tracking-tighter tabular-nums">{value}</div>
                        </div>
                    </motion.div>
                ))}
            </div>

            <PremiumCard title="Analyst Workload" icon={Users}>
                {safeMembers.length === 0 ? (
                    <EmptyState icon={Users} title="No Triage Staff" description="No triage analysts have been added to the team yet." />
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <AnimatePresence mode="popLayout">
                            {safeMembers.map((member, i) => (
                                <motion.div
                                    key={member.staff_id}
                                    layout
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    transition={{ duration: 0.3, delay: i * 0.05 }}
                                >
                                    <PremiumCard 
                                        title={member.full_name}
                                        icon={Shield}
                                        className="h-full hover:border-indigo-500/30 transition-colors"
                                        actions={
                                            <div className="flex items-center gap-2">
                                                <div className={`w-1.5 h-1.5 rounded-full ${member.is_active ? 'bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'bg-gray-600'}`} />
                                                <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">{member.is_active ? 'Online' : 'Offline'}</span>
                                            </div>
                                        }
                                    >
                                        <div className="flex items-center gap-2 mb-4">
                                            <div className="text-xs text-gray-500 font-mono">@{member.username}</div>
                                            {member.role === 'LEADER' && (
                                                <span className="px-2 py-0.5 rounded text-[9px] font-bold tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase">
                                                    Leader
                                                </span>
                                            )}
                                        </div>
                                        
                                        {isLeaderOrAdmin && member.role !== 'LEADER' && (
                                            <div className="mb-4 bg-white/[0.02] border border-white/5 rounded-xl p-3">
                                                <div className="flex justify-between items-center mb-2">
                                                    <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">Permission Level</span>
                                                    {permissionMutation.isPending && <div className="w-2 h-2 rounded-full border border-indigo-500 border-t-transparent animate-spin" />}
                                                </div>
                                                <CustomPermissionDropdown
                                                    value={member.permission_level || 'READ_ONLY'}
                                                    onChange={(val) => permissionMutation.mutate({ staff_id: member.staff_id, permission_level: val })}
                                                    disabled={permissionMutation.isPending}
                                                />
                                            </div>
                                        )}
                                        
                                        <div className="mb-4">
                                            <div className="flex justify-between mb-2">
                                                <span className="text-xs text-gray-500 ml-1">Current Load</span>
                                            </div>
                                            <LoadBar value={member.current_load} />
                                        </div>

                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 text-center">
                                                <div className="text-lg font-semibold text-white">{member.total_reviewed}</div>
                                                <div className="text-xs text-gray-500">Reviewed</div>
                                            </div>
                                            <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 text-center">
                                                <div className="text-lg font-semibold text-white">
                                                    {member.total_reviewed > 0
                                                        ? `${Math.round((member.total_reviewed / (member.total_reviewed + member.current_load)) * 100)}%`
                                                        : '—'}
                                                </div>
                                                <div className="text-xs text-gray-500">Completion</div>
                                            </div>
                                        </div>
                                    </PremiumCard>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </PremiumCard>

            <AnimatePresence>
                {showModal && (
                    <ReassignModal
                        members={safeMembers}
                        onAssign={(data) => assignMutation.mutate(data)}
                        onClose={() => setShowModal(false)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
