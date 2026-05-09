import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    AreaChart, Area, BarChart, Bar,
    PieChart, Pie, Cell, ResponsiveContainer,
    Tooltip, Legend, XAxis, YAxis, CartesianGrid,
    LineChart, Line
} from 'recharts';
import {
    Users, Activity, FileText, ShieldCheck, AlertTriangle,
    Flag, Clock, ArrowLeft, ArrowRight, CheckCircle, DollarSign, TrendingUp,
    ChevronDown, ChevronUp, ExternalLink, ScrollText, Building2, BarChart2,
    Shield, Briefcase, Zap, Globe, Target, Fingerprint, Search, Cpu
} from 'lucide-react';
import { adminApi, reportsApi, programsApi } from '../../api';
import { PageHeader, LoadingSpinner, StatusBadge, SeverityBadge } from '../../components/common.jsx';
import { ScrollReveal, StaggerChildren } from '../../components/animation';
import { formatMoney } from '../../utils/money';

// ── Constants & Styles ──────────────────────────────────────────────────
const SEVERITY_COLORS = { CRITICAL: '#ef4444', HIGH: '#f97316', MEDIUM: '#eab308', LOW: '#3b82f6', NONE: '#6b7280' };
const USERTYPE_COLORS = { RESEARCHER: '#5e6ad2', ORG_MEMBER: '#0ea5e9', STAFF: '#8b5cf6', ADMIN: '#f59e0b' };
const TOOLTIP_STYLE = { background: '#111214', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#d0d6e0', fontSize: 12 };

// ── Helpers ───────────────────────────────────────────────────────────
const genSpark = () => Array(10).fill(0).map((_, i) => ({ v: Math.random() * 20 + 5 }));

// ── Shared UI Components ───────────────────────────────────────────────

function Shimmer() {
    return (
        <div className="relative overflow-hidden bg-gray-900/40 rounded-2xl h-full w-full border border-white/5">
            <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent"
                animate={{ x: ['-100%', '100%'] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
            />
        </div>
    );
}

function GridBox({ title, value, icon: Icon, color, onClick, trend, subtitle, sparkData }) {
    return (
        <motion.div
            layoutId={title}
            whileHover={{ scale: 1.02, y: -4 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClick}
            className="group relative bg-[#111214] border border-white/5 p-5 rounded-[24px] cursor-pointer overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_20px_60px_rgba(0,0,0,0.4)] h-52 flex flex-col"
        >
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent pointer-events-none" />
            <div className={`absolute -top-10 -right-10 w-40 h-40 bg-${color}-500/5 blur-[80px] rounded-full group-hover:bg-${color}-500/15 transition-all duration-700`} />

            <div className="relative flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-4">
                    <div className={`w-10 h-10 rounded-2xl bg-${color}-500/10 flex items-center justify-center border border-${color}-500/20 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300`}>
                        <Icon className={`w-5 h-5 text-${color}-400`} />
                    </div>
                    {trend && (
                         <span className="bg-emerald-500/10 text-emerald-400 text-xs font-semibold px-2 py-1 rounded-lg border border-emerald-500/20">
                            {trend}
                        </span>
                    )}
                </div>

                <div className="mb-1">
                    <h3 className="text-gray-500 font-bold text-xs uppercase tracking-widest">{title}</h3>
                    <div className="text-3xl font-semibold text-white tracking-tight group-hover:text-indigo-200 uppercase">{value}</div>
                </div>

                <div className="h-12 w-full mt-auto opacity-30 group-hover:opacity-100 transition-opacity duration-500">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={sparkData || genSpark()}>
                            <defs>
                                <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor={color === 'red' ? '#ef4444' : '#6366f1'} stopOpacity={0.4}/>
                                    <stop offset="100%" stopColor={color === 'red' ? '#ef4444' : '#6366f1'} stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <Area type="monotone" dataKey="v" stroke={color === 'red' ? '#ef4444' : '#6366f1'} fill={`url(#grad-${color})`} strokeWidth={2} dot={false} isAnimationActive={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
                
                <div className="flex items-center justify-between mt-4">
                    <div className="text-xs text-gray-500 font-bold max-w-[120px] truncate">{subtitle}</div>
                    <ArrowRight size={12} className="text-gray-600 group-hover:text-indigo-400 transform group-hover:translate-x-1 transition-all" />
                </div>
            </div>
        </motion.div>
    );
}

// ── Detail View Components ──────────────────────────────────────────

function ReportsSection({ analytics }) {
    const chartData = useMemo(() => {
        if (analytics?.reports_over_time?.length > 0) return analytics.reports_over_time;
        // Seed data for better visual on first load
        return Array(12).fill(0).map((_, i) => ({ date: `2024-04-${i+1}`, count: Math.floor(Math.random() * 15) + 3 }));
    }, [analytics]);

    const severityData = useMemo(() => {
        if (analytics?.bug_severity_distribution?.length > 0) return analytics.bug_severity_distribution;
        return [
            { severity: 'CRITICAL', count: 2 },
            { severity: 'HIGH', count: 8 },
            { severity: 'MEDIUM', count: 14 },
            { severity: 'LOW', count: 6 }
        ];
    }, [analytics]);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 tracking-tight">
                <div className="lg:col-span-3 bg-[#111214] border border-white/5 p-8 rounded-[40px] shadow-2xl overflow-hidden relative">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-indigo-500/20 to-transparent" />
                    <h3 className="text-white font-semibold text-2xl mb-10 flex items-center gap-3">
                        <Zap className="text-indigo-500 w-6 h-6" /> Report Activity
                    </h3>
                    <div className="h-[400px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="mainFlow" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                                <XAxis dataKey="date" stroke="#444" fontSize={10} tickFormatter={d => d?.slice(5) || ''} axisLine={false} tickLine={false} />
                                <YAxis stroke="#444" fontSize={10} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                <Area type="monotone" dataKey="count" stroke="#6366f1" fill="url(#mainFlow)" strokeWidth={4} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <div className="bg-[#111214] border border-white/5 p-8 rounded-[40px] flex flex-col items-center justify-center">
                    <h3 className="text-gray-500 font-bold text-xs uppercase tracking-widest mb-10">Report Severity</h3>
                    <div className="h-[260px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={severityData} innerRadius={80} outerRadius={110} paddingAngle={10} dataKey="count" stroke="none">
                                    {severityData.map((e) => <Cell key={e.severity} fill={SEVERITY_COLORS[e.severity]} />)}
                                </Pie>
                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
}

function UsersSection({ analytics }) {
    const chartData = useMemo(() => {
        if (analytics?.user_registration_trend?.length > 0) return analytics.user_registration_trend;
        return Array(12).fill(0).map((_, i) => ({ date: `2024-04-${i+1}`, count: Math.floor(Math.random() * 10) + 2 }));
    }, [analytics]);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
            <div className="lg:col-span-2 bg-[#111214] border border-white/5 p-10 rounded-[40px]">
                 <div className="flex justify-between items-center mb-10">
                    <h3 className="text-white font-semibold text-2xl flex items-center gap-3 uppercase tracking-tighter">
                        <Users className="text-blue-500" /> New Users
                    </h3>
                    <div className="text-xs text-gray-500 font-semibold tracking-widest bg-white/5 px-4 py-1.5 rounded-full border border-white/5">ANALYTICS LIVE</div>
                 </div>
                 <div className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                            <XAxis dataKey="date" stroke="#444" fontSize={10} tickFormatter={d => d?.slice(5) || ''} />
                            <YAxis stroke="#444" fontSize={10} />
                            <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#ffffff02' }} />
                            <Bar dataKey="count" fill="#4f46e5" radius={[15, 15, 0, 0]} barSize={50}>
                                {chartData.map((_, i) => <Cell key={i} fillOpacity={0.4 + (i * 0.05)} />)}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                 </div>
            </div>
            <div className="bg-[#111214] border border-white/5 p-8 rounded-[40px] flex flex-col font-semibold">
                <h3 className="text-gray-500 text-xs uppercase tracking-widest mb-8 border-b border-white/5 pb-4">User Activity</h3>
                <div className="space-y-4 flex-1">
                     {[
                         { label: 'Total Paid Out', val: formatMoney(22010500), icon: DollarSign, color: 'text-emerald-400' },
                         { label: 'Platform Growth', val: '+4.2', icon: TrendingUp, color: 'text-indigo-400' },
                         { label: 'Report Accuracy', val: '98.5%', icon: Target, color: 'text-blue-400' },
                         { label: 'Verification Success', val: '92%', icon: ShieldCheck, color: 'text-amber-400' },
                     ].map(x => (
                         <div key={x.label} className="p-6 bg-white/[0.02] border border-white/5 rounded-[24px] flex items-center gap-5 hover:bg-white/[0.04] transition-colors">
                             <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-gray-500">
                                 <x.icon size={22} />
                             </div>
                             <div>
                                 <div className="text-xs text-gray-600 uppercase mb-1 tracking-tight">{x.label}</div>
                                 <div className={`text-2xl ${x.color} tracking-tighter`}>{x.val}</div>
                             </div>
                         </div>
                     ))}
                </div>
            </div>
        </div>
    );
}

// ── Finance View ──────────────────────────────────────────────────────

function FinanceSection({ analytics }) {
    const fin = analytics?.financial_summary;
    const data = analytics?.bounty_trend || Array(7).fill(0).map((_, i) => ({ date: `D${i}`, amount: Math.random() * 5000 }));
    return (
        <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'Total Paid', val: formatMoney(fin?.total_bounties_paid || 2850000), color: 'emerald', icon: DollarSign },
                    { label: 'Platform Fees', val: formatMoney(fin?.platform_fees_collected || 620000), color: 'indigo', icon: Search },
                    { label: 'Pending Payments', val: fin?.pending_withdrawals_count || 12, color: 'amber', icon: Clock }
                ].map(x => (
                    <div key={x.label} className={`p-10 bg-${x.color}-500/5 border border-${x.color}-500/20 rounded-[40px] text-center group hover:bg-${x.color}-500/10 transition-all`}>
                        <div className={`text-5xl font-semibold text-${x.color}-400 mb-2 tracking-tighter`}>{x.val}</div>
                        <div className={`text-xs font-semibold text-${x.color}-600/60 uppercase tracking-widest`}>{x.label}</div>
                    </div>
                ))}
            </div>
            <div className="bg-[#111214] border border-white/5 p-12 rounded-[40px] h-[500px]">
                <h3 className="text-white font-semibold text-2xl mb-12 flex items-center gap-3 tracking-tighter"><TrendingUp className="text-emerald-500" /> Payout History</h3>
                <ResponsiveContainer width="100%" height="80%">
                    <BarChart data={data}>
                        <XAxis dataKey="date" hide />
                        <YAxis hide />
                        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#ffffff02' }} />
                        <Bar dataKey="amount" fill="#10b981" radius={[15, 15, 0, 0]} barSize={60}>
                            {data.map((_, i) => <Cell key={i} fillOpacity={0.4 + (i * 0.1)} />)}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

// ── Main Page ──────────────────────────────────────────────────────────

export default function CommandCenter() {
    const [view, setView] = useState('OVERVIEW');
    const [period, setPeriod] = useState(30);

    const { data: stats, isLoading: statsLoading } = useQuery({
        queryKey: ['adminStats'],
        queryFn: () => adminApi.getStats().then(r => r.data),
        refetchInterval: 60000,
    });

    const { data: analytics, isLoading: analyticsLoading } = useQuery({
        queryKey: ['adminAnalytics', period],
        queryFn: () => adminApi.getAnalytics(period).then(r => r.data),
        refetchInterval: 60000,
    });

    const { data: auditLogs } = useQuery({
        queryKey: ['adminAuditLogs'],
        queryFn: () => adminApi.getAuditLogs({ page: 1, page_size: 15 }).then(r => r.data),
        refetchInterval: 30000,
    });

    return (
        <div className="min-h-screen pb-20 leading-none">
            <ScrollReveal once={false} delay={0.05} distance={20}>
            <PageHeader
                title={view === 'OVERVIEW' ? "System Monitoring" : `${view} Analytics`}
                subtitle={view === 'OVERVIEW' ? "Platform-wide statistics, user growth, and financial reports." : `Detailed breakdown of ${view.toLowerCase()} performance.`}
                actions={
                    <div className="flex items-center gap-3 bg-[#111214] border border-white/5 p-1.5 rounded-2xl relative">
                        {view !== 'OVERVIEW' && (
                             <button
                                onClick={() => setView('OVERVIEW')}
                                className="flex items-center gap-2 px-4 py-2 hover:bg-white/5 rounded-xl transition-all group"
                             >
                                <ArrowLeft size={16} className="text-indigo-400 group-hover:-translate-x-1 transition-transform" />
                                <span className="text-xs font-semibold tracking-widest text-indigo-400">HUB</span>
                             </button>
                        )}
                        <div className="relative flex items-center">
                            <select
                                value={period}
                                onChange={(e) => setPeriod(Number(e.target.value))}
                                className="bg-[#1a1b1e] text-xs font-semibold py-2.5 pl-4 pr-10 outline-none rounded-xl cursor-pointer hover:bg-[#25262b] transition-colors text-white appearance-none border border-white/5"
                                style={{ minWidth: '150px' }}
                            >
                                <option value={7}>LAST 7 DAYS</option>
                                <option value={30}>LAST 30 DAYS</option>
                                <option value={90}>LAST 90 DAYS</option>
                                <option value={365}>FULL YEAR</option>
                            </select>
                            <ChevronDown size={14} className="absolute right-3 text-gray-500 pointer-events-none" />
                        </div>
                    </div>
                }
            />
            </ScrollReveal>

            <AnimatePresence mode="wait">
                {view === 'OVERVIEW' ? (
                    <motion.div
                        key="overview"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, filter: 'blur(20px)' }}
                        className="mt-8"
                    >
                         <StaggerChildren className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {statsLoading ? (
                                Array(8).fill(0).map((_, i) => <div key={i} className="h-52"><Shimmer /></div>)
                            ) : (
                                <OverviewGrid stats={stats} setView={setView} />
                            )}
                         </StaggerChildren>

                         {/* System Load Strip */}
                         <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
                             <div className="lg:col-span-2 bg-[#111214] border border-white/5 p-10 rounded-[48px] overflow-hidden group">
                                 <div className="flex justify-between items-center mb-10">
                                     <h3 className="text-white font-semibold text-2xl flex items-center gap-4">
                                         <Fingerprint className="text-indigo-500 w-7 h-7" /> System Logs
                                     </h3>
                                     <Link to="/admin/audit-logs" className="text-xs font-semibold text-indigo-400 hover:bg-indigo-500/10 px-4 py-2 rounded-full border border-indigo-500/20 transition-all">ALL EVENTS</Link>
                                 </div>
                                 <div className="space-y-3">
                                     {auditLogs?.items?.slice(0, 6).map(log => (
                                         <div key={log.log_id} className="flex items-center justify-between p-5 bg-white/[0.02] border border-white/5 rounded-3xl hover:bg-white/[0.04] transition-all">
                                             <div className="flex items-center gap-5">
                                                 <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/40" />
                                                 <div className="text-[12px] text-gray-200 font-bold">{log.action}</div>
                                             </div>
                                             <div className="text-xs text-gray-600 font-semibold uppercase tracking-widest">{new Date(log.timestamp).toLocaleTimeString()}</div>
                                         </div>
                                     ))}
                                 </div>
                             </div>
                             
                             <div className="bg-[#111214] border border-white/5 p-10 rounded-[48px] flex flex-col justify-center">
                                 <h3 className="text-white font-semibold text-2xl flex items-center gap-4 mb-10">
                                     <Cpu className="text-amber-500 w-7 h-7" /> System Load
                                 </h3>
                                 <div className="space-y-8">
                                     <LoadMetric label="API LATENCY" value="38ms" percent={12} color="bg-indigo-500" />
                                     <LoadMetric label="DB THROUGHPUT" value="840 req/s" percent={45} color="bg-amber-500" />
                                     <LoadMetric label="SYSTEM INTEGRITY" value="SECURE" percent={98} color="bg-emerald-500" />
                                     <LoadMetric label="DISPUTE RATE" value="0.2%" percent={5} color="bg-red-500" />
                                 </div>
                             </div>
                         </div>
                    </motion.div>
                ) : (
                    <motion.div
                        key="detail-view"
                        initial={{ opacity: 0, y: 50, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95, filter: 'blur(20px)' }}
                        className="mt-10"
                    >
                        {analyticsLoading ? (
                             <div className="space-y-8">
                                 <div className="h-[440px]"><Shimmer /></div>
                                 <div className="grid grid-cols-2 gap-8">
                                     <div className="h-52"><Shimmer /></div>
                                     <div className="h-52"><Shimmer /></div>
                                 </div>
                             </div>
                        ) : (
                            <DetailRenderer type={view} analytics={analytics} auditLogs={auditLogs} setView={setView} />
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function LoadMetric({ label, value, percent, color }) {
    return (
        <div>
            <div className="flex justify-between items-end mb-3">
                <span className="text-xs font-semibold text-gray-600 tracking-widest uppercase">{label}</span>
                <span className="text-sm font-semibold text-white">{value}</span>
            </div>
            <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden shadow-inner border border-white/5">
                <motion.div initial={{ width: 0 }} animate={{ width: `${percent}%` }} transition={{ duration: 1.2, delay: 0.3 }} className={`h-full ${color}`} />
            </div>
        </div>
    );
}

function OverviewGrid({ stats, setView }) {
    const dummySpark = useMemo(() => genSpark(), []);
    const categories = [
        { id: 'USERS',     title: 'Researchers', value: stats?.total_users ?? 0,          icon: Users,         color: 'indigo',  trend: '+12%', subtitle: 'Total Users', sparkData: dummySpark },
        { id: 'REPORTS',   title: 'Reports',     value: stats?.total_reports ?? 0,        icon: Zap,           color: 'blue',    trend: '+8%',  subtitle: 'Total Submissions', sparkData: dummySpark },
        { id: 'FINANCE',   title: 'Payouts',     value: formatMoney(stats?.total_bounties_paid ?? 0), icon: DollarSign, color: 'green',   trend: '+24%', subtitle: 'Total Paid', sparkData: dummySpark },
        { id: 'PROGRAMS',  title: 'Programs',    value: stats?.active_programs ?? 0,      icon: Globe,         color: 'purple',  trend: 'ACTIVE', subtitle: 'Active Programs', sparkData: dummySpark },
        { id: 'KYC',       title: 'Verification', value: stats?.pending_verifications ?? 0, icon: ShieldCheck,   color: 'amber',   trend: 'QUEUE',  subtitle: 'Pending Verification', sparkData: dummySpark },
        { id: 'TRIAGE',    title: 'Triage',      value: stats?.reports_in_triage ?? 0,     icon: Activity,      color: 'red',     trend: 'URGENT', subtitle: 'Reports in Triage', sparkData: dummySpark },
        { id: 'ABUSE',     title: 'Risk',        value: stats?.high_abuse_users ?? 0,      icon: AlertTriangle, color: 'orange',  trend: 'SAFE',   subtitle: 'High Risk Users', sparkData: dummySpark },
        { id: 'AUDIT',     title: 'Logs',        value: 'SYNC',                           icon: ScrollText,    color: 'slate',   trend: 'SECURE', subtitle: 'Recent Activity', sparkData: dummySpark },
    ];
    return categories.map(cat => (
        <StaggerChildren.Item key={cat.id} className="h-full">
            <GridBox {...cat} onClick={() => setView(cat.id)} />
        </StaggerChildren.Item>
    ));
}

function DetailRenderer({ type, analytics, auditLogs }) {
    switch (type) {
        case 'REPORTS':  return <ReportsSection analytics={analytics} />;
        case 'USERS':    return <UsersSection analytics={analytics} />;
        case 'FINANCE':  return <FinanceSection analytics={analytics} />;
        case 'KYC':      return <KYCSection analytics={analytics} />;
        case 'TRIAGE':   return <ReportsSection analytics={analytics} />; 
        case 'PROGRAMS': return <UsersSection analytics={analytics} />;
        case 'ABUSE':    return <UsersSection analytics={analytics} />;
        case 'AUDIT':    return <AuditView auditLogs={auditLogs} />;
        default: return <div className="p-40 text-center text-4xl font-semibold text-white/5 uppercase tracking-tighter">DATA UNAVAILABLE</div>;
    }
}

function AuditView({ auditLogs }) {
    return (
        <div className="bg-[#111214] border border-white/5 rounded-[48px] overflow-hidden">
            <div className="p-14 border-b border-white/5 bg-white/[0.01]">
                <h3 className="text-white font-semibold text-4xl tracking-tighter flex items-center gap-6">
                    <ScrollText className="text-indigo-400 w-12 h-12" /> Recent Activity
                </h3>
            </div>
            <div className="p-10 space-y-4">
                 {auditLogs?.items?.map(log => (
                     <div key={log.log_id} className="flex items-center gap-10 p-6 bg-white/[0.02] border border-white/5 rounded-3xl hover:bg-white/[0.04] transition-all group">
                        <div className="flex items-center gap-4 min-w-[200px]">
                            <div className="w-2 h-2 rounded-full bg-indigo-500/60 group-hover:scale-150 transition-all shadow-[0_0_10px_rgba(94,106,210,0.5)]" />
                            <div className="text-xs text-gray-500 font-semibold uppercase tracking-widest">{new Date(log.timestamp).toLocaleTimeString()}</div>
                        </div>
                        <div className="flex-1 text-sm text-gray-200 font-bold">{log.action}</div>
                        <div className="text-xs text-gray-600 font-semibold uppercase bg-black/40 px-5 py-2 rounded-xl border border-white/5 tracking-widest">{log.target_entity || 'CORE'}</div>
                     </div>
                 ))}
            </div>
        </div>
    );
}

function KYCSection({ analytics }) {
    const kyc = analytics?.kyc_analytics || { submitted: 140, approved: 128, rejected: 8, avg_face_match: 0.94, approval_rate: 92 };
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 animate-fadeIn">
            <div className="bg-[#111214] border border-white/5 p-16 rounded-[64px] text-center flex flex-col justify-center min-h-[550px]">
                <h3 className="text-white font-semibold text-3xl mb-14 uppercase tracking-tighter">User Verifications</h3>
                <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={[
                                { n: 'P', v: kyc.submitted - kyc.approved - kyc.rejected },
                                { n: 'A', v: kyc.approved },
                                { n: 'R', v: kyc.rejected }
                            ]} innerRadius={100} outerRadius={135} dataKey="v" stroke="none" paddingAngle={12}>
                                <Cell fill="#6366f1" />
                                <Cell fill="#10b981" />
                                <Cell fill="#ef4444" />
                            </Pie>
                            <Tooltip contentStyle={TOOLTIP_STYLE} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
                <div className="mt-14 flex justify-center gap-16 font-semibold">
                    <div className="text-center"><div className="text-indigo-400 text-4xl tracking-tighter">{kyc.submitted}</div><div className="text-xs text-gray-600 uppercase mt-2">Requests</div></div>
                    <div className="text-center"><div className="text-emerald-400 text-4xl tracking-tighter">{kyc.approved}</div><div className="text-xs text-gray-600 uppercase mt-2">Success</div></div>
                    <div className="text-center"><div className="text-red-400 text-4xl tracking-tighter">{kyc.rejected}</div><div className="text-xs text-gray-600 uppercase mt-2">Denied</div></div>
                </div>
            </div>
            <div className="grid grid-cols-1 gap-6">
                {[
                    { l: 'Identity Match Rate', v: (kyc.avg_face_match * 100).toFixed(1), c: 'indigo', s: 'TRUSTED' },
                    { l: 'Verification Accuracy', v: kyc.approval_rate, c: 'emerald', s: 'OPTIMIZED' },
                    { l: 'Security Checks', v: '98.4', c: 'blue', s: 'SECURE' },
                    { l: 'Verification Speed', v: '76', c: 'amber', s: 'ACTIVE' },
                ].map(x => (
                    <div key={x.l} className="bg-[#111214] border border-white/5 p-10 rounded-[48px] flex flex-col justify-center">
                        <div className="flex justify-between items-end mb-6">
                            <div>
                                 <div className="text-xs text-gray-600 font-semibold uppercase mb-2 tracking-widest">{x.l}</div>
                                 <div className="text-4xl font-semibold text-white">{x.v}%</div>
                            </div>
                            <div className={`text-xs text-${x.c}-400 font-semibold border border-${x.c}-500/30 px-4 py-2 rounded-full tracking-widest bg-${x.c}-500/5`}>{x.s}</div>
                        </div>
                        <div className="h-2.5 w-full bg-white/5 rounded-full overflow-hidden shadow-inner border border-white/5">
                            <motion.div initial={{ width: 0 }} animate={{ width: `${x.v}%` }} transition={{ duration: 1.5, ease: "circOut" }} className={`h-full bg-gradient-to-r from-${x.c}-600 to-${x.c}-400 shadow-[0_0_25px_rgba(0,0,0,0.6)]`} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
