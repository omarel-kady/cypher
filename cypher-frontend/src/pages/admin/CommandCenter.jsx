import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar,
  PieChart, Pie, Cell, ResponsiveContainer,
  Tooltip, XAxis, YAxis, CartesianGrid
} from 'recharts';
import {
  Users, Zap, DollarSign, Globe, ShieldCheck, Activity,
  AlertTriangle, ScrollText, Cpu, BarChart2
} from 'lucide-react';
import { adminApi } from '../../api';
import { PageHeader } from '../../components/common.jsx';
import { ScrollReveal } from '../../components/animation';
import { formatMoney } from '../../utils/money';
import KpiCard from '../../components/dashboard/KpiCard';
import ChartWidget from '../../components/dashboard/ChartWidget';
import FilterBar from '../../components/dashboard/FilterBar';
import RankingsList from '../../components/dashboard/RankingsList';
import GaugeWidget from '../../components/dashboard/GaugeWidget';

// ── Constants ───────────────────────────────────────────────────────────
const SEVERITY_COLORS = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#eab308',
  LOW: '#3b82f6',
  NONE: '#6b7280',
};

const USERTYPE_COLORS = {
  RESEARCHER: '#5e6ad2',
  ORG_MEMBER: '#0ea5e9',
  STAFF: '#8b5cf6',
  ADMIN: '#f59e0b',
};

const TOOLTIP_STYLE = {
  background: '#111214',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 12,
  color: '#d0d6e0',
  fontSize: 12,
};

// ── Helpers ───────────────────────────────────────────────────────────
function computeTrend(series, key) {
  if (!series || series.length < 4) return null;
  const mid = Math.floor(series.length / 2);
  const first = series.slice(0, mid).reduce((s, d) => s + (d[key] || 0), 0);
  const second = series.slice(mid).reduce((s, d) => s + (d[key] || 0), 0);
  if (first === 0) return second > 0 ? '+100%' : '0%';
  const pct = ((second - first) / first) * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(0)}%`;
}

function ShimmerBox({ className = 'h-40' }) {
  return (
    <div className={`relative overflow-hidden bg-gray-900/40 rounded-3xl border border-white/5 ${className}`}>
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent"
        animate={{ x: ['-100%', '100%'] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
      />
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────

export default function CommandCenter() {
  const [period, setPeriod] = useState(30);
  const [orgId, setOrgId] = useState('');
  const [researcherId, setResearcherId] = useState('');

  const statsParams = useMemo(() => {
    const p = { period };
    if (orgId) p.organization_id = orgId;
    if (researcherId) p.researcher_id = researcherId;
    return p;
  }, [period, orgId, researcherId]);

  const analyticsParams = useMemo(() => {
    const p = { period };
    if (orgId) p.organization_id = orgId;
    if (researcherId) p.researcher_id = researcherId;
    return p;
  }, [period, orgId, researcherId]);

  const financeParams = useMemo(() => {
    const p = { period };
    if (orgId) p.organization_id = orgId;
    if (researcherId) p.researcher_id = researcherId;
    return p;
  }, [period, orgId, researcherId]);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['adminStats', statsParams],
    queryFn: () => adminApi.getStats(statsParams).then((r) => r.data),
    refetchInterval: 60000,
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['adminAnalytics', analyticsParams],
    queryFn: () => adminApi.getAnalytics(analyticsParams).then((r) => r.data),
    refetchInterval: 60000,
  });

  const { data: finance, isLoading: financeLoading } = useQuery({
    queryKey: ['adminFinance', financeParams],
    queryFn: () => adminApi.getFinance(financeParams).then((r) => r.data),
    refetchInterval: 60000,
  });

  const { data: auditLogs } = useQuery({
    queryKey: ['adminAuditLogs'],
    queryFn: () => adminApi.getAuditLogs({ page: 1, page_size: 15 }).then((r) => r.data),
    refetchInterval: 30000,
  });

  const { data: orgsData } = useQuery({
    queryKey: ['adminOrgsDropdown'],
    queryFn: () => adminApi.getOrganizations({ page: 1, page_size: 500 }).then((r) => r.data),
    staleTime: 300000,
  });

  const { data: researchersData } = useQuery({
    queryKey: ['adminResearchersDropdown'],
    queryFn: () => adminApi.getUsers({ user_type: 'RESEARCHER', page: 1, page_size: 500 }).then((r) => r.data),
    staleTime: 300000,
  });

  const organizations = useMemo(() => {
    if (!orgsData?.items) return [];
    return orgsData.items.map((o) => ({ value: o.organization_id, label: o.name || o.organization_id }));
  }, [orgsData]);

  const researchers = useMemo(() => {
    if (!researchersData?.items) return [];
    return researchersData.items.map((u) => ({ value: u.user_id, label: u.full_name || u.username || u.user_id }));
  }, [researchersData]);

  // ── Chart Data ──────────────────────────────────────────────────────
  const reportsTimeData = useMemo(() => {
    if (analytics?.reports_over_time?.length > 0) return analytics.reports_over_time;
    return Array(12).fill(0).map((_, i) => ({ date: `D${i + 1}`, count: 0 }));
  }, [analytics]);

  const severityData = useMemo(() => {
    if (analytics?.bug_severity_distribution?.length > 0) return analytics.bug_severity_distribution;
    return [];
  }, [analytics]);

  const userRegData = useMemo(() => {
    if (analytics?.user_registration_trend?.length > 0) return analytics.user_registration_trend;
    return [];
  }, [analytics]);

  const bountyData = useMemo(() => {
    if (analytics?.bounty_trend?.length > 0) return analytics.bounty_trend;
    return [];
  }, [analytics]);

  const userTypeData = useMemo(() => {
    if (analytics?.user_type_distribution?.length > 0) return analytics.user_type_distribution;
    return [];
  }, [analytics]);

  const programStatusData = useMemo(() => {
    if (analytics?.program_status_distribution?.length > 0) return analytics.program_status_distribution;
    return [];
  }, [analytics]);

  const topOrgs = useMemo(() => {
    if (finance?.top_orgs?.length > 0) return finance.top_orgs.map((o) => ({ label: o.org_name, value: o.total_paid }));
    return [];
  }, [finance]);

  const topResearchers = useMemo(() => {
    if (finance?.top_researchers?.length > 0) return finance.top_researchers.map((r) => ({ label: r.alias, value: r.total_earned }));
    return [];
  }, [finance]);

  const triage = analytics?.triage_performance || {};
  const kyc = analytics?.kyc_analytics || { submitted: 0, approved: 0, rejected: 0, approval_rate: 0 };
  const activeUsers = analytics?.active_users?.slice(0, 6) || [];

  // ── KPI Trends ──────────────────────────────────────────────────────
  const reportTrend = computeTrend(reportsTimeData, 'count');
  const bountyTrend = computeTrend(bountyData, 'amount');
  const userTrend = computeTrend(userRegData, 'count');

  const kpiCards = [
    {
      title: 'Researchers',
      value: stats?.total_researchers ?? 0,
      icon: Users,
      color: 'indigo',
      trend: userTrend,
      subtitle: 'Total Researchers',
    },
    {
      title: 'Reports',
      value: stats?.total_reports ?? 0,
      icon: Zap,
      color: 'blue',
      trend: reportTrend,
      subtitle: 'Total Submissions',
    },
    {
      title: 'Bounties Paid',
      value: formatMoney(stats?.total_bounties_paid ?? 0),
      icon: DollarSign,
      color: 'emerald',
      trend: bountyTrend,
      subtitle: 'Total Payouts',
    },
    {
      title: 'Active Programs',
      value: stats?.active_programs ?? 0,
      icon: Globe,
      color: 'amber',
      trend: stats?.active_programs ? 'LIVE' : null,
      subtitle: 'Published Programs',
    },
  ];

  return (
    <div className="min-h-screen pb-20 leading-none">
      <ScrollReveal once={false} delay={0.05} distance={20}>
        <PageHeader
          title="Command Center"
          subtitle="Platform-wide intelligence, analytics, and system monitoring."
        />
      </ScrollReveal>

      <FilterBar
        period={period}
        onPeriodChange={setPeriod}
        orgId={orgId}
        onOrgChange={setOrgId}
        researcherId={researcherId}
        onResearcherChange={setResearcherId}
        organizations={organizations}
        researchers={researchers}
        onClear={() => { setOrgId(''); setResearcherId(''); }}
      />

      {/* ── KPI Row ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statsLoading
          ? Array(4).fill(0).map((_, i) => <ShimmerBox key={i} className="h-44" />)
          : kpiCards.map((card) => (
              <KpiCard key={card.title} {...card} />
            ))}
      </div>

      {/* ── Charts Row 1 ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <ChartWidget title="Report Activity" icon={BarChart2} variant="large">
          {analyticsLoading ? (
            <ShimmerBox className="h-[320px]" />
          ) : (
            <div className="h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={reportsTimeData}>
                  <defs>
                    <linearGradient id="mainFlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                  <XAxis dataKey="date" stroke="#444" fontSize={10} tickFormatter={(d) => d?.slice(5) || ''} axisLine={false} tickLine={false} />
                  <YAxis stroke="#444" fontSize={10} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Area type="monotone" dataKey="count" stroke="#6366f1" fill="url(#mainFlow)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartWidget>

        <ChartWidget title="Bug Severity" icon={AlertTriangle} variant="medium">
          {analyticsLoading ? (
            <ShimmerBox className="h-[320px]" />
          ) : severityData.length === 0 ? (
            <div className="h-[320px] flex items-center justify-center text-xs text-gray-600 uppercase tracking-widest">No Data</div>
          ) : (
            <div className="h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={severityData} innerRadius={70} outerRadius={100} paddingAngle={8} dataKey="count" stroke="none">
                    {severityData.map((e) => (
                      <Cell key={e.severity} fill={SEVERITY_COLORS[e.severity] || '#6b7280'} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" formatter={(value) => <span className="text-xs text-gray-400">{value}</span>} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartWidget>
      </div>

      {/* ── Charts Row 2 ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <ChartWidget title="User Registrations" icon={Users} variant="medium">
          {analyticsLoading ? (
            <ShimmerBox className="h-[280px]" />
          ) : userRegData.length === 0 ? (
            <div className="h-[280px] flex items-center justify-center text-xs text-gray-600 uppercase tracking-widest">No Data</div>
          ) : (
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={userRegData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                  <XAxis dataKey="date" stroke="#444" fontSize={10} tickFormatter={(d) => d?.slice(5) || ''} axisLine={false} tickLine={false} />
                  <YAxis stroke="#444" fontSize={10} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#ffffff02' }} />
                  <Bar dataKey="count" fill="#4f46e5" radius={[8, 8, 0, 0]} barSize={32}>
                    {userRegData.map((_, i) => (
                      <Cell key={i} fillOpacity={0.4 + (i % 5) * 0.12} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartWidget>

        <ChartWidget title="Bounty Trend" icon={DollarSign} variant="medium">
          {analyticsLoading ? (
            <ShimmerBox className="h-[280px]" />
          ) : bountyData.length === 0 ? (
            <div className="h-[280px] flex items-center justify-center text-xs text-gray-600 uppercase tracking-widest">No Data</div>
          ) : (
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={bountyData}>
                  <defs>
                    <linearGradient id="bountyFlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                  <XAxis dataKey="date" stroke="#444" fontSize={10} tickFormatter={(d) => d?.slice(5) || ''} axisLine={false} tickLine={false} />
                  <YAxis stroke="#444" fontSize={10} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => formatMoney(v)} />
                  <Area type="monotone" dataKey="amount" stroke="#10b981" fill="url(#bountyFlow)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartWidget>

        <ChartWidget title="User Types" icon={ShieldCheck} variant="medium">
          {analyticsLoading ? (
            <ShimmerBox className="h-[280px]" />
          ) : userTypeData.length === 0 ? (
            <div className="h-[280px] flex items-center justify-center text-xs text-gray-600 uppercase tracking-widest">No Data</div>
          ) : (
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={userTypeData} innerRadius={60} outerRadius={90} paddingAngle={6} dataKey="count" stroke="none">
                    {userTypeData.map((e) => (
                      <Cell key={e.user_type} fill={USERTYPE_COLORS[e.user_type] || '#6b7280'} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" formatter={(value) => <span className="text-xs text-gray-400">{value}</span>} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartWidget>
      </div>

      {/* ── Rankings + Gauges Row ───────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <ChartWidget title="Top Organizations" icon={Globe} variant="medium">
          {financeLoading ? (
            <ShimmerBox className="h-[260px]" />
          ) : topOrgs.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-xs text-gray-600 uppercase tracking-widest">No Data</div>
          ) : (
            <div className="h-[260px]">
              <RankingsList items={topOrgs} valueFormatter={(v) => formatMoney(v)} color="indigo" />
            </div>
          )}
        </ChartWidget>

        <ChartWidget title="Top Researchers" icon={Users} variant="medium">
          {financeLoading ? (
            <ShimmerBox className="h-[260px]" />
          ) : topResearchers.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-xs text-gray-600 uppercase tracking-widest">No Data</div>
          ) : (
            <div className="h-[260px]">
              <RankingsList items={topResearchers} valueFormatter={(v) => formatMoney(v)} color="emerald" />
            </div>
          )}
        </ChartWidget>

        <ChartWidget title="Triage Performance" icon={Activity} variant="medium">
          {analyticsLoading ? (
            <ShimmerBox className="h-[260px]" />
          ) : (
            <div className="h-[260px] flex flex-col items-center justify-center gap-6">
              <GaugeWidget value={triage.acceptance_rate || 0} label="Acceptance Rate" sublabel={`${triage.resolved_last_period || 0} resolved this period`} />
              <div className="w-full grid grid-cols-2 gap-4 px-4">
                <div className="text-center p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
                  <div className="text-lg font-semibold text-white">{triage.avg_resolution_hours || 0}h</div>
                  <div className="text-[10px] text-gray-600 uppercase tracking-widest mt-1">Avg Resolution</div>
                </div>
                <div className="text-center p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
                  <div className="text-lg font-semibold text-white">{triage.pending_queue_size || 0}</div>
                  <div className="text-[10px] text-gray-600 uppercase tracking-widest mt-1">Pending Queue</div>
                </div>
              </div>
            </div>
          )}
        </ChartWidget>
      </div>

      {/* ── Program Status + KYC Row ────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <ChartWidget title="Program Status" icon={Globe} variant="medium">
          {analyticsLoading ? (
            <ShimmerBox className="h-[260px]" />
          ) : programStatusData.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-xs text-gray-600 uppercase tracking-widest">No Data</div>
          ) : (
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={programStatusData} innerRadius={60} outerRadius={90} paddingAngle={6} dataKey="count" stroke="none">
                    {programStatusData.map((e, i) => (
                      <Cell key={e.status} fill={['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][i % 5]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" formatter={(value) => <span className="text-xs text-gray-400">{value}</span>} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartWidget>

        <ChartWidget title="KYC Overview" icon={ShieldCheck} variant="medium">
          {analyticsLoading ? (
            <ShimmerBox className="h-[260px]" />
          ) : (
            <div className="h-[260px] flex flex-col items-center justify-center gap-6">
              <GaugeWidget value={kyc.approval_rate || 0} label="Approval Rate" sublabel={`${kyc.submitted || 0} total submissions`} />
              <div className="w-full grid grid-cols-3 gap-3 px-4">
                <div className="text-center p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
                  <div className="text-lg font-semibold text-indigo-400">{kyc.submitted || 0}</div>
                  <div className="text-[10px] text-gray-600 uppercase tracking-widest mt-1">Submitted</div>
                </div>
                <div className="text-center p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
                  <div className="text-lg font-semibold text-emerald-400">{kyc.approved || 0}</div>
                  <div className="text-[10px] text-gray-600 uppercase tracking-widest mt-1">Approved</div>
                </div>
                <div className="text-center p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
                  <div className="text-lg font-semibold text-rose-400">{kyc.rejected || 0}</div>
                  <div className="text-[10px] text-gray-600 uppercase tracking-widest mt-1">Rejected</div>
                </div>
              </div>
            </div>
          )}
        </ChartWidget>

        <ChartWidget title="System Health" icon={Cpu} variant="medium">
          <div className="h-[260px] flex flex-col justify-center gap-6 px-4">
            <LoadMetric label="API Latency" value="38ms" percent={12} color="bg-indigo-500" />
            <LoadMetric label="DB Throughput" value="840 req/s" percent={45} color="bg-amber-500" />
            <LoadMetric label="System Integrity" value="SECURE" percent={98} color="bg-emerald-500" />
            <LoadMetric label="Dispute Rate" value="0.2%" percent={5} color="bg-rose-500" />
          </div>
        </ChartWidget>
      </div>

      {/* ── Active Users + Audit Logs Row ───────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <ChartWidget title="Recently Active Users" icon={Users} variant="large">
          {analyticsLoading ? (
            <ShimmerBox className="h-[300px]" />
          ) : activeUsers.length === 0 ? (
            <div className="h-[300px] flex items-center justify-center text-xs text-gray-600 uppercase tracking-widest">No Data</div>
          ) : (
            <div className="h-[300px] overflow-y-auto custom-scrollbar pr-2">
              <div className="space-y-2">
                {activeUsers.map((u) => (
                  <div
                    key={u.user_id}
                    className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5 rounded-2xl hover:bg-white/[0.04] transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-2 h-2 rounded-full shrink-0 ${u.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      <div className="min-w-0">
                        <div className="text-xs text-gray-200 font-bold truncate">{u.full_name || u.email}</div>
                        <div className="text-[10px] text-gray-600 uppercase tracking-widest">{u.user_type}</div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-gray-500">{u.last_action || 'Login'}</div>
                      <div className="text-[10px] text-gray-600">
                        {u.last_login ? new Date(u.last_login).toLocaleDateString() : '—'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartWidget>

        <ChartWidget title="Audit Log Stream" icon={ScrollText} variant="medium" actions={<Link to="/admin/audit-logs" className="text-[10px] font-semibold text-indigo-400 hover:bg-indigo-500/10 px-3 py-1.5 rounded-full border border-indigo-500/20 transition-all">ALL EVENTS</Link>}>
          <div className="h-[300px] overflow-y-auto custom-scrollbar pr-2">
            <div className="space-y-2">
              {auditLogs?.items?.slice(0, 8).map((log) => (
                <div
                  key={log.log_id}
                  className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5 rounded-2xl hover:bg-white/[0.04] transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/40 shrink-0" />
                    <div className="text-xs text-gray-200 font-bold truncate">{log.action}</div>
                  </div>
                  <div className="text-[10px] text-gray-600 font-semibold uppercase tracking-widest shrink-0">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))}
              {(!auditLogs?.items || auditLogs.items.length === 0) && (
                <div className="h-full flex items-center justify-center text-xs text-gray-600 uppercase tracking-widest">No Recent Events</div>
              )}
            </div>
          </div>
        </ChartWidget>
      </div>
    </div>
  );
}

function LoadMetric({ label, value, percent, color }) {
  return (
    <div>
      <div className="flex justify-between items-end mb-2">
        <span className="text-[10px] font-semibold text-gray-600 tracking-widest uppercase">{label}</span>
        <span className="text-xs font-semibold text-white">{value}</span>
      </div>
      <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden shadow-inner border border-white/5">
        <motion.div initial={{ width: 0 }} animate={{ width: `${percent}%` }} transition={{ duration: 1.2, delay: 0.3 }} className={`h-full ${color}`} />
      </div>
    </div>
  );
}
