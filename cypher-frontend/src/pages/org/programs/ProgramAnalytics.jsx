import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { programsApi } from '../../../api';
import { PremiumShimmer } from '../../../components/PremiumUI';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    AreaChart, Area, PieChart, Pie, Cell, Legend
} from 'recharts';
import { motion } from 'framer-motion';
import { fadeUp } from '../../../utils/motionVariants';
import { TrendingUp, ShieldAlert, Clock, DollarSign, Users, BarChart2 } from 'lucide-react';

const SEVERITY_COLORS = {
    CRITICAL: '#ef4444',
    HIGH: '#f97316',
    MEDIUM: '#f59e0b',
    LOW: '#3b82f6',
    NONE: '#6b7280',
};

const BUG_COLORS = ['#8b5cf6', '#6366f1', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

function StatCard({ icon: Icon, label, value, color = 'indigo' }) {
    const colors = {
        indigo: 'border-indigo-500/20 bg-indigo-500/5 text-indigo-400',
        emerald: 'border-emerald-500/20 bg-emerald-500/5 text-emerald-400',
        amber: 'border-amber-500/20 bg-amber-500/5 text-amber-400',
        violet: 'border-violet-500/20 bg-violet-500/5 text-violet-400',
    };
    return (
        <div className={`border ${colors[color]} rounded-2xl p-5 flex items-center gap-4`}>
            <div className={`w-10 h-10 rounded-xl border ${colors[color]} flex items-center justify-center shrink-0`}>
                <Icon size={16} />
            </div>
            <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</div>
                <div className="text-xl font-bold text-white">{value ?? '—'}</div>
            </div>
        </div>
    );
}

const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-[#0d0d10] border border-white/10 rounded-xl px-4 py-3 shadow-2xl">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1">{label}</p>
            {payload.map((p, i) => (
                <p key={i} style={{ color: p.color }} className="text-xs font-semibold">
                    {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
                </p>
            ))}
        </div>
    );
};

export default function ProgramAnalytics() {
    const { id } = useParams();
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const params = {};
    if (dateFrom) params.from_date = dateFrom;
    if (dateTo) params.to_date = dateTo;

    const { data, isLoading, isError } = useQuery({
        queryKey: ['programAnalytics', id, dateFrom, dateTo],
        queryFn: () => programsApi.getAnalytics(id, params).then(r => r.data),
        staleTime: 1000 * 60 * 5,
    });

    if (isLoading) return (
        <div className="max-w-7xl mx-auto pb-20 space-y-8">
            <PremiumShimmer className="h-12 w-72 rounded-2xl" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-24 rounded-2xl" />)}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <PremiumShimmer className="h-64 rounded-[24px]" />
                <PremiumShimmer className="h-64 rounded-[24px]" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <PremiumShimmer className="h-64 rounded-[24px]" />
                <PremiumShimmer className="h-64 rounded-[24px]" />
            </div>
        </div>
    );

    if (isError) return (
        <div className="text-center py-20">
            <ShieldAlert className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <p className="text-gray-400">Failed to load analytics data.</p>
        </div>
    );

    const bugTypeData = Object.entries(data?.bug_type_distribution || {}).map(([name, value]) => ({ name, value }));
    const severityData = data?.severity_over_time || [];
    const funnelData = [
        { name: 'Applied', value: data?.researcher_funnel?.applied || 0 },
        { name: 'Accepted', value: data?.researcher_funnel?.accepted || 0 },
        { name: 'Submitted', value: data?.researcher_funnel?.submitted || 0 },
        { name: 'Resolved', value: data?.researcher_funnel?.resolved || 0 },
    ];
    const mttrData = Object.entries(data?.mttr_by_severity || {}).map(([severity, days]) => ({
        severity,
        days: Math.round(days * 10) / 10,
        fill: SEVERITY_COLORS[severity] || '#6b7280',
    }));

    return (
        <div className="max-w-7xl mx-auto pb-20 space-y-8">
            {/* Header */}
            <motion.div variants={fadeUp} initial="hidden" animate="visible" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-white">Program Analytics</h1>
                    <p className="text-sm text-gray-500 mt-1">Bug bounty performance metrics and insights</p>
                </div>
                {/* Date range filter */}
                <div className="flex gap-2 items-center">
                    <input
                        type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                        className="input text-xs font-mono"
                    />
                    <span className="text-gray-600 text-xs">→</span>
                    <input
                        type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                        className="input text-xs font-mono"
                    />
                </div>
            </motion.div>

            {/* Stat cards */}
            <motion.div variants={fadeUp} initial="hidden" animate="visible" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon={ShieldAlert} label="Total Reports" value={data?.researcher_funnel?.submitted || 0} color="indigo" />
                <StatCard icon={Users} label="Active Researchers" value={data?.researcher_funnel?.accepted || 0} color="violet" />
                <StatCard icon={Clock} label="Avg MTTR (days)" value={
                    mttrData.length ? (mttrData.reduce((s, d) => s + d.days, 0) / mttrData.length).toFixed(1) : '—'
                } color="amber" />
                <StatCard icon={DollarSign} label="Avg Cost/Bug" value={
                    data?.cost_per_bug ? `$${Object.values(data.cost_per_bug).reduce((s, v) => s + v, 0) / Object.values(data.cost_per_bug).length | 0}` : '—'
                } color="emerald" />
            </motion.div>

            {/* Charts row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Bug type distribution */}
                <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
                    className="border border-white/5 rounded-[24px] bg-white/[0.02] p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <BarChart2 size={14} className="text-violet-400" />
                        <span className="text-xs font-medium text-white uppercase tracking-wider">Bug Type Distribution</span>
                    </div>
                    {bugTypeData.length === 0 ? (
                        <div className="h-48 flex items-center justify-center text-gray-600 text-sm">No data yet</div>
                    ) : (
                        <ResponsiveContainer width="100%" height={220}>
                            <PieChart>
                                <Pie data={bugTypeData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                                    {bugTypeData.map((_, i) => <Cell key={i} fill={BUG_COLORS[i % BUG_COLORS.length]} />)}
                                </Pie>
                                <Tooltip content={<CustomTooltip />} />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </motion.div>

                {/* MTTR by severity */}
                <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
                    className="border border-white/5 rounded-[24px] bg-white/[0.02] p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <Clock size={14} className="text-amber-400" />
                        <span className="text-xs font-medium text-white uppercase tracking-wider">MTTR by Severity (days)</span>
                    </div>
                    {mttrData.length === 0 ? (
                        <div className="h-48 flex items-center justify-center text-gray-600 text-sm">No data yet</div>
                    ) : (
                        <ResponsiveContainer width="100%" height={220}>
                            <BarChart data={mttrData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="severity" tick={{ fill: '#6b7280', fontSize: 10 }} />
                                <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="days" name="Days" radius={[4, 4, 0, 0]}>
                                    {mttrData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </motion.div>
            </div>

            {/* Charts row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Severity over time */}
                <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
                    className="border border-white/5 rounded-[24px] bg-white/[0.02] p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <TrendingUp size={14} className="text-indigo-400" />
                        <span className="text-xs font-medium text-white uppercase tracking-wider">Severity Over Time</span>
                    </div>
                    {severityData.length === 0 ? (
                        <div className="h-48 flex items-center justify-center text-gray-600 text-sm">No data yet</div>
                    ) : (
                        <ResponsiveContainer width="100%" height={220}>
                            <AreaChart data={severityData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="month" tick={{ fill: '#6b7280', fontSize: 10 }} />
                                <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend wrapperStyle={{ fontSize: '10px' }} />
                                <Area type="monotone" dataKey="CRITICAL" stackId="1" stroke="#ef4444" fill="#ef4444" fillOpacity={0.3} />
                                <Area type="monotone" dataKey="HIGH" stackId="1" stroke="#f97316" fill="#f97316" fillOpacity={0.3} />
                                <Area type="monotone" dataKey="MEDIUM" stackId="1" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.3} />
                                <Area type="monotone" dataKey="LOW" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                            </AreaChart>
                        </ResponsiveContainer>
                    )}
                </motion.div>

                {/* Researcher funnel */}
                <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
                    className="border border-white/5 rounded-[24px] bg-white/[0.02] p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <Users size={14} className="text-emerald-400" />
                        <span className="text-xs font-medium text-white uppercase tracking-wider">Researcher Funnel</span>
                    </div>
                    <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={funnelData} layout="vertical" margin={{ top: 5, right: 10, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis type="number" tick={{ fill: '#6b7280', fontSize: 10 }} />
                            <YAxis type="category" dataKey="name" tick={{ fill: '#9ca3af', fontSize: 10 }} />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="value" name="Count" fill="#10b981" radius={[0, 4, 4, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </motion.div>
            </div>
        </div>
    );
}
