import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { triageApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { PageHeader, EmptyState } from '../../components/common.jsx';
import { PremiumCard, PremiumShimmer } from '../../components/PremiumUI';
import { Users, Activity, CheckCircle, AlertCircle, RotateCcw, ChevronDown } from 'lucide-react';
import { toast } from 'react-toastify';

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

function ReassignModal({ reports, onAssign, onClose, members }) {
    const [selectedReport, setSelectedReport] = useState('');
    const [selectedStaff, setSelectedStaff]   = useState('');

    const handleSubmit = () => {
        if (!selectedReport || !selectedStaff) return;
        onAssign(selectedReport, selectedStaff);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}>
            <div className="w-full max-w-md rounded-[32px] p-8 space-y-6" style={{ background: 'rgba(12,13,15,0.95)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <h3 className="text-white font-semibold text-lg uppercase tracking-tight">Reassign Report</h3>

                <div className="space-y-4">
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2 block">Report ID</label>
                        <input
                            value={selectedReport}
                            onChange={e => setSelectedReport(e.target.value)}
                            placeholder="Paste report UUID..."
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white font-mono outline-none focus:border-indigo-500/50 transition-colors"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2 block">Assign To</label>
                        <div className="relative">
                            <select
                                value={selectedStaff}
                                onChange={e => setSelectedStaff(e.target.value)}
                                className="w-full appearance-none bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-indigo-500/50 transition-colors cursor-pointer"
                            >
                                <option value="">Select team member...</option>
                                {members.filter(m => m.is_active).map(m => (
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
                        className="flex-1 py-3 rounded-2xl font-semibold text-xs uppercase tracking-widest text-white disabled:opacity-40 transition-all"
                        style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)' }}
                    >
                        Reassign
                    </button>
                    <button
                        onClick={onClose}
                        className="px-6 py-3 rounded-2xl font-semibold text-xs uppercase tracking-widest text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 transition-all"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function TeamLoad() {
    const [showModal, setShowModal] = useState(false);
    const { user } = useAuthStore();
    const isAdmin = user?.user_type === 'ADMIN';
    const qc = useQueryClient();

    const { data: members = [], isLoading } = useQuery({
        queryKey: ['triageTeamMembers'],
        queryFn: () => triageApi.getTeamMembers().then(r => r.data),
        refetchInterval: 30000,
    });

    const assignMutation = useMutation({
        mutationFn: ({ reportId, staffId }) => triageApi.assignReport(reportId, staffId),
        onSuccess: () => {
            toast.success('Report reassigned successfully');
            qc.invalidateQueries({ queryKey: ['triageTeamMembers'] });
            qc.invalidateQueries({ queryKey: ['triageQueue'] });
        },
        onError: (err) => toast.error(err?.response?.data?.detail || 'Reassignment failed'),
    });

    if (isLoading) {
        return (
            <div className="space-y-10">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-52 rounded-[32px]" />)}
                </div>
            </div>
        );
    }

    const totalLoad     = members.reduce((s, m) => s + m.current_load, 0);
    const totalReviewed = members.reduce((s, m) => s + m.total_reviewed, 0);
    const activeCount   = members.filter(m => m.is_active).length;

    return (
        <div className="pb-20 space-y-10">
            <PageHeader
                title="Team Load"
                subtitle="Monitor analyst capacity, workload distribution, and reassign reports in real time."
                actions={
                    isAdmin && (
                        <button
                            onClick={() => setShowModal(true)}
                            className="flex items-center gap-2 px-6 py-3 rounded-[24px] font-semibold text-xs uppercase tracking-widest text-white transition-all hover:scale-105"
                            style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 0 20px rgba(99,102,241,0.25)' }}
                        >
                            <RotateCcw size={14} /> Reassign Report
                        </button>
                    )
                }
            />

            {/* Summary strip */}
            <div className="grid grid-cols-3 gap-6">
                {[
                    { label: 'Active Analysts', value: activeCount, icon: Users, color: 'indigo' },
                    { label: 'Active Reports', value: totalLoad, icon: Activity, color: 'amber' },
                    { label: 'Total Reviewed', value: totalReviewed, icon: CheckCircle, color: 'emerald' },
                ].map(({ label, value, icon: Icon, color }) => (
                    <div key={label} className="flex items-center gap-4 p-6 rounded-[32px] border border-white/5 bg-white/[0.02]">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-${color}-900/30 border border-${color}-800/30`}>
                            <Icon size={20} className={`text-${color}-400`} />
                        </div>
                        <div>
                            <div className="text-2xl font-semibold text-white">{value}</div>
                            <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest">{label}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Member cards */}
            <PremiumCard title="Analyst Workload" icon={Users}>
                {members.length === 0 ? (
                    <EmptyState icon={Users} title="No Triage Staff" description="No triage analysts have been added to the team yet." />
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {members.map((member) => (
                            <div
                                key={member.staff_id}
                                className="p-6 rounded-[28px] border transition-all hover:border-indigo-500/20"
                                style={{ background: 'rgba(255,255,255,0.02)', borderColor: 'rgba(255,255,255,0.06)' }}
                            >
                                {/* Header */}
                                <div className="flex items-center gap-4 mb-5">
                                    <div className="w-11 h-11 rounded-2xl flex items-center justify-center font-semibold text-lg"
                                        style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8' }}>
                                        {member.full_name?.charAt(0) ?? '?'}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-semibold text-white tracking-tight truncate">{member.full_name}</div>
                                        <div className="text-xs text-gray-600 font-extrabold uppercase tracking-widest">@{member.username}</div>
                                    </div>
                                    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-widest ${
                                        member.is_active
                                            ? 'bg-emerald-900/30 border border-emerald-800/30 text-emerald-400'
                                            : 'bg-gray-800/30 border border-gray-700/30 text-gray-500'
                                    }`}>
                                        <div className={`w-1.5 h-1.5 rounded-full ${member.is_active ? 'bg-emerald-400 animate-pulse' : 'bg-gray-600'}`} />
                                        {member.is_active ? 'ACTIVE' : 'INACTIVE'}
                                    </div>
                                </div>

                                {/* Load bar */}
                                <div className="mb-4">
                                    <div className="flex justify-between mb-2">
                                        <span className="text-xs font-semibold text-gray-600 uppercase tracking-widest">Current Load</span>
                                        <span className="text-xs font-semibold text-gray-500">{member.current_load} active</span>
                                    </div>
                                    <LoadBar value={member.current_load} />
                                </div>

                                {/* Stats */}
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 text-center">
                                        <div className="text-lg font-semibold text-white">{member.total_reviewed}</div>
                                        <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest">Total Reviewed</div>
                                    </div>
                                    <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 text-center">
                                        <div className="text-lg font-semibold text-white">
                                            {member.total_reviewed > 0
                                                ? `${Math.round((member.total_reviewed / (member.total_reviewed + member.current_load)) * 100)}%`
                                                : '—'}
                                        </div>
                                        <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest">Completion</div>
                                    </div>
                                </div>

                                {/* Hire date */}
                                {member.hire_date && (
                                    <div className="mt-3 text-xs font-semibold text-gray-700 uppercase tracking-widest text-center">
                                        Joined {new Date(member.hire_date).toLocaleDateString()}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </PremiumCard>

            {showModal && (
                <ReassignModal
                    members={members}
                    onAssign={(reportId, staffId) => assignMutation.mutate({ reportId, staffId })}
                    onClose={() => setShowModal(false)}
                />
            )}
        </div>
    );
}
