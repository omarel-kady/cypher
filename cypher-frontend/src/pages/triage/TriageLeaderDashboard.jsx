import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
    Users, Trophy, Clock, Activity, Zap, Shield, 
    ArrowRightLeft, CheckCircle2, AlertCircle, 
    ChevronRight, BarChart3, TrendingUp, History,
    User, Search, Filter
} from 'lucide-react';
import { 
    BarChart, Bar, XAxis, YAxis, CartesianGrid, 
    Tooltip, ResponsiveContainer, LineChart, Line,
    Cell, PieChart, Pie
} from 'recharts';
import { managementApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { AnimatePresence } from 'framer-motion';
import { ScrollReveal } from '../../components/animation';

const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6'];

export default function TriageLeaderDashboard() {
    const [selectedTeam, setSelectedTeam] = useState(null);

    // 1. Fetch user profile to get their team_id (if they are a leader)
    const { data: teams } = useQuery({
        queryKey: ['management-teams'],
        queryFn: async () => {
            const res = await managementApi.getTeams();
            return res.data;
        }
    });

    React.useEffect(() => {
        if (teams?.length > 0 && !selectedTeam) {
            setSelectedTeam(teams[0].team_id);
        }
    }, [teams, selectedTeam]);

    // 2. Fetch team performance stats
    const { data: performance, isLoading: perfLoading } = useQuery({
        queryKey: ['team-performance', selectedTeam],
        queryFn: async () => {
            if (!selectedTeam) return null;
            const res = await managementApi.getTeamPerformance(selectedTeam);
            return res.data;
        },
        enabled: !!selectedTeam
    });

    // 3. Fetch audit logs for the team
    const { data: auditLogs, isLoading: logsLoading } = useQuery({
        queryKey: ['team-audit-logs', selectedTeam],
        queryFn: async () => {
            if (!selectedTeam) return null;
            const res = await managementApi.getAuditLogs({ team_id: selectedTeam, page_size: 10 });
            return res.data;
        },
        enabled: !!selectedTeam
    });

    const chartData = useMemo(() => {
        if (!performance?.members) return [];
        return performance.members.map(m => ({
            name: m.full_name,
            resolved: m.resolved,
            pending: m.pending,
            load: m.current_load
        }));
    }, [performance]);

    if (perfLoading) {
        return <LoadingSpinner fullPage title="Synchronizing Tactical Intelligence..." />;
    }

    return (
        <div className="pb-20 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <PageHeader 
                    title="Command Console" 
                    subtitle="Sector-wide performance tracking, member activity audit, and operational throughput analytics."
                />
                
                <div className="flex items-center gap-3 bg-[#0c0d0e] border border-white/5 p-2 rounded-2xl">
                    <div className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-3">Active Sector</div>
                    <select 
                        value={selectedTeam || ''} 
                        onChange={(e) => setSelectedTeam(e.target.value)}
                        className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-[10px] font-black text-indigo-400 uppercase tracking-widest outline-none focus:border-indigo-500/50"
                    >
                        {teams?.map(t => (
                            <option key={t.team_id} value={t.team_id}>{t.team_name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Top Level KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatBox 
                    title="Team Throughput" 
                    value={performance?.total_resolved || 0} 
                    icon={CheckCircle2} 
                    color="emerald" 
                    trend={`${performance?.avg_resolution_hours}h AVG`} 
                />
                <PremiumStatBox 
                    title="Active Backlog" 
                    value={performance?.total_pending || 0} 
                    icon={Activity} 
                    color="amber" 
                    trend="IN_QUEUE" 
                />
                <PremiumStatBox 
                    title="Current Load" 
                    value={performance?.total_load || 0} 
                    icon={Zap} 
                    color="indigo" 
                    trend="TACTICAL" 
                />
                <PremiumStatBox 
                    title="Team Strength" 
                    value={performance?.total_members || 0} 
                    icon={Users} 
                    color="indigo" 
                    trend="DEPLOYED" 
                />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Performance Analytics */}
                <div className="xl:col-span-2 space-y-8">
                    <PremiumCard title="Individual Output Breakdown" icon={BarChart3}>
                        <div className="h-[400px] w-full pt-6">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-color)" vertical={false} />
                                    <XAxis 
                                        dataKey="name" 
                                        stroke="#52525b" 
                                        fontSize={10} 
                                        fontWeight={800} 
                                        tick={{ fill: '#52525b' }}
                                        angle={-45}
                                        textAnchor="end"
                                    />
                                    <YAxis stroke="#52525b" fontSize={10} fontWeight={800} tick={{ fill: '#52525b' }} />
                                    <Tooltip 
                                        contentStyle={{ backgroundColor: '#0f1113', border: '1px solid #ffffff10', borderRadius: '16px', fontSize: '10px', fontWeight: 'bold' }}
                                        itemStyle={{ color: '#fff' }}
                                        cursor={{ fill: 'rgba(99, 102, 241, 0.04)', radius: [4, 4, 0, 0] }}
                                    />
                                    <Bar dataKey="resolved" fill="#6366f1" radius={[4, 4, 0, 0]} name="Resolved" activeBar={{ opacity: 0.85 }} />
                                    <Bar dataKey="pending" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Pending" activeBar={{ opacity: 0.85 }} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </PremiumCard>

                    {/* Member List with Detailed Stats */}
                    <div className="bg-[#0c0d0e] border border-white/5 rounded-[40px] overflow-hidden">
                        <div className="p-8 border-b border-white/5 flex justify-between items-center">
                            <h3 className="text-xs font-black text-white uppercase tracking-widest flex items-center gap-3">
                                <Users size={18} className="text-indigo-500" />
                                Sector Personnel Registry
                            </h3>
                        </div>
                        <div className="divide-y divide-white/5">
                            {performance?.members?.map((member) => (
                                <div key={member.staff_id} className="p-6 hover:bg-white/[0.02] transition-colors group flex items-center gap-6">
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg ${
                                        member.role === 'LEADER' ? 'bg-amber-500 text-black' : 'bg-zinc-800 text-zinc-400'
                                    }`}>
                                        {member.full_name[0]}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-1">
                                            <span className="text-sm font-black text-white uppercase tracking-tight">{member.full_name}</span>
                                            {member.role === 'LEADER' && (
                                                <span className="text-[8px] font-black bg-amber-500 text-black px-2 py-0.5 rounded-full uppercase tracking-widest">Team Leader</span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-1.5">
                                                <CheckCircle2 size={12} className="text-emerald-500" /> {member.resolved} Resolved
                                            </span>
                                            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-1.5">
                                                <Activity size={12} className="text-amber-500" /> {member.pending} Pending
                                            </span>
                                            <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">
                                                {member.permission_level?.replace('_', ' ') || 'STANDARD_ACCESS'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4 pr-4">
                                        <div className="text-right">
                                            <div className="text-[10px] font-black text-white uppercase mb-1">Load Intensity</div>
                                            <div className="w-24 h-1.5 bg-white/5 rounded-full overflow-hidden">
                                                <div 
                                                    className={`h-full rounded-full ${member.current_load > 10 ? 'bg-red-500' : 'bg-indigo-500'}`} 
                                                    style={{ width: `${Math.min(100, (member.current_load / 15) * 100)}%` }}
                                                />
                                            </div>
                                        </div>
                                        <button className="p-3 bg-white/5 border border-white/10 rounded-2xl text-zinc-500 hover:text-white hover:border-indigo-500/50 transition-all">
                                            <ChevronRight size={18} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Audit Trail & Quick Feed */}
                <div className="space-y-8">
                    <PremiumCard title="Operational Audit Trail" icon={History}>
                        <div className="space-y-6 pt-4">
                            {auditLogs?.items?.map((log) => (
                                <div key={log.log_id} className="relative pl-6 pb-6 border-l border-white/10 last:pb-0">
                                    <div className="absolute left-[-5px] top-0 w-[9px] h-[9px] rounded-full bg-indigo-500 shadow-[0_0_10px_#6366f1]" />
                                    <div className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1">
                                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                    <div className="text-[10px] font-bold text-white uppercase tracking-tight leading-relaxed">
                                        <span className="text-indigo-400">OPERATIVE_{log.user_id.substring(0, 4)}</span> {log.action.replace(/_/g, ' ')}
                                    </div>
                                    {log.target && (
                                        <div className="text-[9px] font-bold text-zinc-600 uppercase mt-1">
                                            TARGET: {log.target} {log.target_id?.substring(0, 8)}
                                        </div>
                                    )}
                                </div>
                            ))}
                            
                            {logsLoading && (
                                <div className="space-y-4">
                                    {Array(5).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-12 rounded-xl" />)}
                                </div>
                            )}

                            {auditLogs?.items?.length === 0 && (
                                <p className="text-[10px] font-black text-zinc-700 uppercase text-center py-10 tracking-[0.3em]">No Audit Data</p>
                            )}
                        </div>
                        <button className="w-full mt-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em] hover:text-white hover:border-indigo-500/50 transition-all">
                            View Full Audit Log
                        </button>
                    </PremiumCard>

                    <div className="p-8 rounded-[40px] bg-gradient-to-br from-indigo-500 to-indigo-700 text-white relative overflow-hidden shadow-2xl">
                        <TrendingUp size={80} className="absolute -right-4 -bottom-4 text-white/10" />
                        <h4 className="text-xs font-black uppercase tracking-[0.2em] mb-4">Tactical Summary</h4>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center border-b border-white/10 pb-3">
                                <span className="text-[10px] font-bold uppercase tracking-widest">Active Operatives</span>
                                <span className="text-xl font-black">{performance?.total_members || 0}</span>
                            </div>
                            <div className="flex justify-between items-center border-b border-white/10 pb-3">
                                <span className="text-[10px] font-bold uppercase tracking-widest">Critical Backlog</span>
                                <span className="text-xl font-black">{performance?.total_pending || 0}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-[10px] font-bold uppercase tracking-widest">Resolution Efficiency</span>
                                <span className="text-xl font-black">{performance?.avg_resolution_hours}H</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
