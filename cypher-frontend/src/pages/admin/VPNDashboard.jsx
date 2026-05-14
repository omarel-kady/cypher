import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { adminVpnApi, hybridVpnApi } from '../../api';
import { PageHeader, EmptyState, LoadingSpinner } from '../../components/common';
import {
    Shield, AlertTriangle, CheckCircle, XCircle, Activity,
    Users, RefreshCcw, ChevronDown, ChevronRight, Zap, Globe, Lock, ShieldAlert, Cpu, ArrowRight, Trash2
} from 'lucide-react';
import { PremiumStatBox, PremiumShimmer, PremiumCard } from '../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion'; // eslint-disable-line no-unused-vars
import { ScrollReveal } from '../../components/animation';
import { toast } from 'react-toastify';

const ROLE_COLORS = {
    RESEARCHER: 'indigo',
    ORG_MEMBER:  'emerald',
    STAFF:       'violet',
    ADMIN:       'amber',
    DEFAULT:     'gray',
};

export default function AdminVPN() {
    const [activeTab, setActiveTab] = useState('sessions');
    const [anomaliesOnly, setAnomaliesOnly] = useState(false);
    const [expandedSession, setExpandedSession] = useState(null);

    const { data: sessionsData, isLoading: sessLoading, refetch: refetchSess } = useQuery({
        queryKey: ['adminVpnSessions', anomaliesOnly],
        queryFn: () => adminVpnApi.getSessions({ anomalies_only: anomaliesOnly, limit: 100 }).then(r => r.data),
        refetchInterval: 5000,
    });
    const { data: sessionDetail, isLoading: sessionDetailLoading } = useQuery({
        queryKey: ['adminVpnSessionDetail', expandedSession],
        queryFn: () => adminVpnApi.getSessionDetail(expandedSession).then(r => r.data),
        enabled: !!expandedSession,
    });

    const { data: rbacData, isLoading: rbacLoading } = useQuery({
        queryKey: ['adminVpnRbac'],
        queryFn: () => adminVpnApi.getRbacMatrix().then(r => r.data),
    });

    const { data: reviewData, isLoading: reviewLoading, refetch: refetchReview } = useQuery({
        queryKey: ['adminVpnReview'],
        queryFn: () => adminVpnApi.getAccessReview().then(r => r.data),
        refetchInterval: 30000,
    });
    const { data: provisioning = [], refetch: refetchProvisioning } = useQuery({
        queryKey: ['adminVpnProvisioning'],
        queryFn: () => hybridVpnApi.listProvisioning().then(r => r.data),
    });
    const { data: billing = [] } = useQuery({
        queryKey: ['adminVpnBilling'],
        queryFn: () => hybridVpnApi.getBillingOverview().then(r => r.data),
    });
    const { data: health } = useQuery({
        queryKey: ['adminVpnHealth'],
        queryFn: () => hybridVpnApi.getHealth().then(r => r.data),
        refetchInterval: 15000,
    });

    const totalSessions = sessionsData?.length ?? 0;
    const anomalySessions = sessionsData?.filter(s => s.anomaly_flags?.length > 0).length ?? 0;
    const staleAccounts = reviewData?.stale_count ?? 0;

    const revokeMutation = useMutation({
        mutationFn: (id) => adminVpnApi.revokeAccess(id),
        onSuccess: () => {
            toast.success("VPN Access Revoked Successfully");
            refetchSess();
            refetchReview();
        },
        onError: (err) => toast.error(err.response?.data?.detail || "Revocation Failed")
    });
    const approveMutation = useMutation({
        mutationFn: (id) => hybridVpnApi.approveProvisioning(id),
        onSuccess: () => { toast.success('Provisioning approved'); refetchProvisioning(); },
        onError: (err) => toast.error(err.response?.data?.detail || 'Approval failed'),
    });
    const rejectMutation = useMutation({
        mutationFn: ({ id, reason }) => hybridVpnApi.rejectProvisioning(id, reason),
        onSuccess: () => { toast.success('Provisioning rejected'); refetchProvisioning(); },
    });

    const tabs = [
        { id: 'sessions',  label: 'TUNNEL MONITOR',    icon: Activity },
        { id: 'provisioning', label: 'PROVISIONING', icon: Cpu },
        { id: 'billing', label: 'BILLING', icon: Zap },
        { id: 'health', label: 'HEALTH', icon: CheckCircle },
        { id: 'rbac',      label: 'PROTOCOL MATRIX',   icon: Shield },
        { id: 'review',    label: 'ACCESS AUDIT',      icon: Lock },
    ];

    if (sessLoading || rbacLoading || reviewLoading) {
        return (
            <div className="space-y-10">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-3 gap-6 h-48">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-3xl" />)}
                </div>
                <div className="h-[600px] bg-white/5 rounded-[48px] animate-pulse" />
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10 leading-none">
            <ScrollReveal once={false} delay={0.05} distance={20}>
            <PageHeader
                title="Secure Nexus Monitoring"
                subtitle="Real-time surveillance of VPN tunnel activity, RBAC enforcement, and automated access audits."
            />
            </ScrollReveal>

            <ScrollReveal once={false} delay={0.1} distance={20}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <PremiumStatBox title="Active Tunnels" value={totalSessions} icon={Activity} color="indigo" trend="OPTIMIZED" />
                <PremiumStatBox title="Anomaly Detections" value={anomalySessions} icon={ShieldAlert} color="red" trend={anomalySessions > 0 ? "ACTION REQ" : "STABLE"} />
                <PremiumStatBox title="Stale Accounts" value={staleAccounts} icon={Users} color="amber" trend={staleAccounts > 0 ? "CLEANUP" : "CLEAN"} />
            </div>
            </ScrollReveal>

            <div className="flex gap-4 p-2 bg-black/40 border border-white/5 rounded-[32px] w-fit">
                {tabs.map(({ id, label }) => (
                    <button
                        key={id}
                        onClick={() => setActiveTab(id)}
                        className={`flex items-center gap-3 px-8 py-4 rounded-full text-xs font-semibold uppercase tracking-widest transition-all ${
                            activeTab === id
                                ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20'
                                : 'text-gray-300 hover:text-white'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            <AnimatePresence mode="wait">
                {activeTab === 'sessions' && (
                    <motion.div key="sessions" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                        <PremiumCard title="Encrypted Tunnel Monitor" icon={Activity} 
                            actions={
                                <div className="flex items-center gap-6">
                                    <label className="flex items-center gap-2 text-xs font-semibold text-gray-300 uppercase tracking-widest cursor-pointer group">
                                        <input
                                            type="checkbox"
                                            checked={anomaliesOnly}
                                            onChange={e => setAnomaliesOnly(e.target.checked)}
                                            className="hidden"
                                        />
                                        <div className={`w-10 h-5 rounded-full border border-white/10 transition-all relative ${anomaliesOnly ? 'bg-red-600 border-red-500' : 'bg-white/5'}`}>
                                            <div className={`absolute top-1 w-2.5 h-2.5 rounded-full transition-all ${anomaliesOnly ? 'left-6 bg-white' : 'left-1 bg-gray-400'}`} />
                                        </div>
                                        ANOMALIES ONLY
                                    </label>
                                    <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest px-4 py-2 bg-white/5 rounded-xl border border-white/5">Signal Scan Active</div>
                                </div>
                            }
                        >
                            {!sessionsData || sessionsData.length === 0 ? (
                                <EmptyState icon={Globe} title="Scan Neutral" description="No active encrypted transmissions detected on current node." />
                            ) : (
                                <div className="space-y-4">
                                    {sessionsData.map(s => (
                                        <div
                                            key={s.session_id}
                                            className={`group p-8 bg-black/40 border rounded-[32px] transition-all hover:border-white/10 ${s.anomaly_flags?.length > 0 ? 'border-red-500/30 bg-red-500/[0.02]' : 'border-white/5'}`}
                                        >
                                            <div
                                                className="flex items-center justify-between cursor-pointer"
                                                onClick={() => setExpandedSession(expandedSession === s.session_id ? null : s.session_id)}
                                            >
                                                <div className="flex items-center gap-6">
                                                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border transition-all ${s.anomaly_flags?.length > 0 ? 'bg-red-500/10 border-red-500/20 text-red-500' : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-500'}`}>
                                                        {s.anomaly_flags?.length > 0 ? <AlertTriangle size={24} className="animate-pulse" /> : <Shield size={24} />}
                                                    </div>
                                                    <div>
                                                        <div className="text-lg font-semibold text-white tracking-tighter uppercase mb-1">{s.vpn_username}</div>
                                                        <div className="text-xs text-zinc-300 font-semibold uppercase tracking-widest flex items-center gap-2">
                                                            <Globe size={10} /> {s.source_ip} <ArrowRight size={10} /> {s.assigned_vpn_ip}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-10">
                                                    <div className="text-right">
                                                        <div className="text-xs font-semibold text-zinc-200 uppercase tracking-widest mb-1">Status State</div>
                                                        <SessionBadge session={s} />
                                                    </div>
                                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border border-white/5 transition-all ${expandedSession === s.session_id ? 'bg-indigo-600 text-white' : 'text-zinc-200 group-hover:bg-white/5 group-hover:text-white'}`}>
                                                        {expandedSession === s.session_id ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                                                    </div>
                                                </div>
                                            </div>

                                            <AnimatePresence>
                                                {expandedSession === s.session_id && (
                                                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                                        <div className="mt-10 pt-10 border-t border-white/5 grid grid-cols-2 lg:grid-cols-4 gap-8">
                                                            <Detail label="Transmission Hash" value={s.session_id.substring(0, 16).toUpperCase()} />
                                                            <Detail label="MFA Handshake" value={s.mfa_verified ? 'PROTOCOL SECURE' : 'UNAUTHENTICATED'} color={s.mfa_verified ? 'emerald' : 'red'} />
                                                            <Detail label="Compliance State" value={s.compliance_status || 'NEUTRAL'} />
                                                            <Detail label="Data Bandwidth" value={s.bytes_transferred ? `${(s.bytes_transferred / 1e6).toFixed(1)} MB FLOW` : '0 FLOW'} />
                                                            <Detail label="Time Connected" value={s.connected_at ? new Date(s.connected_at).toLocaleString() : 'PENDING'} />
                                                            <Detail label="Signal State" value={s.disconnected_at ? 'CLOSED' : 'OPEN'} color={s.disconnected_at ? 'gray' : 'emerald'} />

                                                            <div className="col-span-full mt-2 rounded-[32px] border border-white/5 bg-white/[0.02] p-6">
                                                                {sessionDetailLoading ? (
                                                                    <div className="py-6 flex justify-center"><LoadingSpinner size="md" /></div>
                                                                ) : sessionDetail?.session_id === s.session_id ? (
                                                                    <SessionTelemetryDetail detail={sessionDetail} />
                                                                ) : (
                                                                    <div className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">Telemetry unavailable</div>
                                                                )}
                                                            </div>
                                                            
                                                            {s.anomaly_flags?.length > 0 && (
                                                                <div className="col-span-full mt-6 p-8 bg-red-500/5 border border-red-500/10 rounded-[40px] relative overflow-hidden">
                                                                    <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
                                                                    <h5 className="text-xs font-semibold text-red-400 uppercase tracking-widest mb-4 flex items-center gap-2"><Zap size={14} /> HEURISTIC DETECTION ALERTS</h5>
                                                                    <div className="space-y-4">
                                                                        {s.anomaly_flags.map((f, i) => (
                                                                            <div key={i} className="flex items-start gap-4 p-4 bg-white/[0.02] border border-white/5 rounded-2xl">
                                                                                <div className={`p-2 rounded-lg ${f.severity === 'HIGH' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}><ShieldAlert size={16} /></div>
                                                                                <div>
                                                                                    <div className="text-xs font-semibold text-white uppercase tracking-tight mb-0.5">{f.rule}</div>
                                                                                    <div className="text-xs text-gray-300 font-medium">{f.detail}</div>
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </PremiumCard>
                    </motion.div>
                )}

                {activeTab === 'rbac' && (
                    <motion.div key="rbac" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}>
                        <PremiumCard title="Authorization Matrix" icon={Shield}>
                            {rbacData ? (
                                <div className="space-y-10">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl">
                                            <div className="text-xs font-semibold text-zinc-200 uppercase tracking-widest mb-2 leading-none">Gateway Node</div>
                                            <div className="text-sm font-semibold text-white font-mono">{rbacData.vpn_server}</div>
                                        </div>
                                        <div className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl">
                                            <div className="text-xs font-semibold text-zinc-200 uppercase tracking-widest mb-2 leading-none">IP Pool Range</div>
                                            <div className="text-sm font-semibold text-white font-mono">{rbacData.ip_pool}</div>
                                        </div>
                                        <div className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl">
                                            <div className="text-xs font-semibold text-zinc-200 uppercase tracking-widest mb-2 leading-none">Split Tunnel State</div>
                                            <div className={`text-sm font-semibold ${rbacData.split_tunnel ? 'text-emerald-400' : 'text-red-400'}`}>{rbacData.split_tunnel ? 'STRICT PROTECT' : 'FULL TRANSMISSION'}</div>
                                        </div>
                                    </div>

                                    <div className="p-10 bg-indigo-500/5 border border-indigo-500/10 rounded-[48px]">
                                        <h4 className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-8 border-l-2 border-indigo-500 pl-4">ROLE PERMISSION SCHEMAS</h4>
                                        <div className="space-y-4">
                                            {rbacData.access_matrix?.map(row => {
                                                const c = ROLE_COLORS[row.role] || 'gray';
                                                return (
                                                    <div key={row.role} className="p-6 bg-black/40 border border-white/5 rounded-[32px] flex items-center justify-between group hover:border-white/10 transition-all">
                                                        <div className="flex items-center gap-6">
                                                            <div className={`w-3 h-3 rounded-full bg-${c}-500 shadow-[0_0_10px_#6366f1] animate-pulse`} />
                                                            <div className="text-sm font-semibold text-white tracking-widest italic uppercase">{row.role}</div>
                                                        </div>
                                                        <div className="font-mono text-xs text-emerald-400 bg-emerald-500/5 px-4 py-2 rounded-xl border border-emerald-500/10 tracking-widest">{row.allowed_ips}</div>
                                                        <div className="text-xs font-semibold text-zinc-200 uppercase tracking-tighter text-right max-w-sm">{row.description}</div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            ) : <EmptyState icon={Shield} title="Matrix Offline" description="Authority matrix protocol is idle. No active VPN sessions found in the secure nexus." />}
                        </PremiumCard>
                    </motion.div>
                )}

                {activeTab === 'provisioning' && (
                    <motion.div key="provisioning" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                        <PremiumCard title="Provisioning Queue" icon={Cpu}>
                            {provisioning.length === 0 ? <EmptyState icon={Cpu} title="Queue Empty" description="No Cypher-managed VPN requests are waiting." /> : (
                                <div className="space-y-4">
                                    {provisioning.map(req => (
                                        <div key={req.request_id} className="p-6 bg-black/40 border border-white/5 rounded-[28px] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                            <div>
                                                <div className="text-white font-semibold">{req.organization_name} · {req.program_title}</div>
                                                <div className="text-xs text-gray-400 mt-1">Requested by {req.requested_by || 'unknown'} · ${req.monthly_cost}/researcher/month</div>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="text-xs font-semibold text-indigo-300 bg-indigo-500/10 px-3 py-1 rounded-full">{req.provisioning_status}</span>
                                                {req.provisioning_status === 'PENDING' && (
                                                    <>
                                                        <button className="btn-primary" onClick={() => approveMutation.mutate(req.request_id)}>Approve</button>
                                                        <button className="btn-secondary text-red-300" onClick={() => rejectMutation.mutate({ id: req.request_id, reason: 'Rejected by admin' })}>Reject</button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </PremiumCard>
                    </motion.div>
                )}

                {activeTab === 'billing' && (
                    <motion.div key="billing" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                        <PremiumCard title="Billing Overview" icon={Zap}>
                            {billing.length === 0 ? <EmptyState icon={Zap} title="No Charges" description="VPN fee ledger entries will appear here." /> : (
                                <div className="space-y-4">
                                    {billing.map(row => (
                                        <div key={row.organization_id} className="p-6 bg-black/40 border border-white/5 rounded-[28px] grid grid-cols-1 md:grid-cols-4 gap-4">
                                            <span className="text-white">{row.org_name}</span>
                                            <span className="text-gray-400">{row.entry_count} entries</span>
                                            <span className="text-emerald-400">${row.total_charged}</span>
                                            <span className="text-gray-500">{row.last_charged_at ? new Date(row.last_charged_at).toLocaleString() : '-'}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </PremiumCard>
                    </motion.div>
                )}

                {activeTab === 'health' && (
                    <motion.div key="health" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                        <PremiumCard title="System Health" icon={CheckCircle}>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <Detail label="VPN Server" value={health?.vpn_server_status || 'unknown'} color={health?.vpn_server_status === 'online' ? 'emerald' : 'red'} />
                                <Detail label="Active Sessions" value={health?.active_sessions ?? 0} />
                                <Detail label="Anomaly Sessions" value={health?.anomaly_sessions ?? 0} />
                                <Detail label="Pending Requests" value={health?.pending_provisioning_requests ?? 0} />
                            </div>
                        </PremiumCard>
                    </motion.div>
                )}

                {activeTab === 'review' && (
                    <motion.div key="review" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                        <div className="flex items-center justify-between mb-8 px-4">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-amber-500/10 rounded-2xl border border-amber-500/20 text-amber-500"><Lock size={20} /></div>
                                <div>
                                    <div className="text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1">Audit Cycle</div>
                                    <div className="text-base font-semibold text-white tracking-tight uppercase">Monthly Account Integrity Review</div>
                                </div>
                            </div>
                            <div className="px-6 py-3 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-bold text-gray-500 uppercase tracking-widest">Audit Cycle Active</div>
                        </div>

                        {reviewData?.accounts?.length === 0 ? (
                            <EmptyState icon={Users} title="Audit Complete" description="No provisioned nodes found on this network cluster." />
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {reviewData?.accounts?.map((acc, idx) => (
                                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.05 }} key={acc.program_researcher_id}
                                        className={`p-8 rounded-[40px] border transition-all ${
                                            acc.stale ? 'border-amber-500/30 bg-amber-500/[0.02] shadow-[0_10px_30px_rgba(245,158,11,0.05)]' : 'border-white/5 bg-black/40'
                                        }`}
                                    >
                                        <div className="flex justify-between items-start mb-8">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${acc.stale ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' : 'bg-white/5 border-white/10 text-zinc-200'}`}><Cpu size={20} /></div>
                                                <div>
                                                    <div className="text-sm font-semibold text-white tracking-tighter uppercase">{acc.vpn_username}</div>
                                                    <div className="text-xs font-semibold text-zinc-200 uppercase tracking-widest mt-1">Status: {acc.status} · MFA: {acc.mfa_confirmed ? 'LOCKED' : 'OPEN'}</div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <div className={`px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest ${acc.recommendation === 'Deprovision' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
                                                    {acc.recommendation}
                                                </div>
                                                {acc.vpn_username && (
                                                    <button 
                                                        onClick={() => revokeMutation.mutate(acc.program_researcher_id)}
                                                        disabled={revokeMutation.isPending}
                                                        className="p-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 rounded-xl transition-all disabled:opacity-20"
                                                        title="Revoke VPN Access"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between text-xs font-semibold text-gray-300 uppercase tracking-widest pt-6 border-t border-white/5">
                                            <div className="flex items-center gap-2"><Globe size={12} /> {acc.assigned_ip}</div>
                                            <div className="flex items-center gap-2 italic">{acc.last_connected ? `SIGNAL: ${new Date(acc.last_connected).toLocaleDateString()}` : 'NEVER CONNECTED'}</div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function SessionBadge({ session }) {
    if (session.anomaly_flags?.length > 0) {
        return <span className="text-xs font-semibold text-red-500 bg-red-500/10 px-3 py-1 rounded-full border border-red-500/20 uppercase tracking-widest animate-pulse">CRITICAL ANOMALY</span>;
    }
    if (!session.disconnected_at) {
        return <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 uppercase tracking-widest">ACTIVE TUNNEL</span>;
    }
    return <span className="text-xs font-semibold text-zinc-200 bg-white/5 px-3 py-1 rounded-full border border-white/10 uppercase tracking-widest">SIGNAL TERMINATED</span>;
}

function Detail({ label, value, color = 'gray' }) {
    const colors = {
        gray: 'text-white',
        emerald: 'text-emerald-400',
        red: 'text-red-500'
    };
    return (
        <div>
            <p className="text-xs font-semibold text-zinc-200 uppercase tracking-widest mb-1 leading-none">{label}</p>
            <p className={`text-xs font-semibold tracking-tight uppercase ${colors[color]}`}>{value}</p>
        </div>
    );
}

function SessionTelemetryDetail({ detail }) {
    const compliance = detail.compliance_snapshot;
    const startTelemetry = detail.start_audit?.payload?.client_telemetry;
    const endTelemetry = detail.end_audit?.payload?.client_telemetry;

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <Detail label="Program" value={detail.program_title || 'UNKNOWN'} />
                <Detail label="Researcher" value={detail.researcher_email || 'UNKNOWN'} />
                <Detail label="Start IP" value={detail.start_audit?.ip_address || detail.source_ip || 'UNKNOWN'} />
                <Detail label="End Transfer" value={detail.bytes_downloaded ? `${(detail.bytes_downloaded / 1e6).toFixed(1)} MB DOWN` : '0 MB DOWN'} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <TelemetryPanel
                    title="Connection Telemetry"
                    audit={detail.start_audit}
                    telemetry={startTelemetry}
                    fallbackMessage="No connection audit telemetry was stored for this session."
                />
                <TelemetryPanel
                    title="Disconnect Telemetry"
                    audit={detail.end_audit}
                    telemetry={endTelemetry}
                    fallbackMessage="Session is still active or disconnect telemetry has not been recorded yet."
                />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="rounded-[24px] border border-white/5 bg-black/30 p-5 space-y-4">
                    <div className="text-xs font-semibold text-zinc-200 uppercase tracking-widest">Compliance Snapshot</div>
                    {compliance ? (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                <Detail label="Remediation" value={compliance.remediation || 'UNKNOWN'} color={compliance.compliant ? 'emerald' : 'red'} />
                                <Detail label="Client Version" value={compliance.client_version || 'UNKNOWN'} />
                                <Detail label="OS" value={compliance.os_name || 'UNKNOWN'} />
                                <Detail label="Evaluated" value={compliance.evaluated_at ? new Date(compliance.evaluated_at).toLocaleString() : 'UNKNOWN'} />
                            </div>
                            <div>
                                <div className="text-xs font-semibold text-zinc-200 uppercase tracking-widest mb-2">Failed Checks</div>
                                <div className="flex flex-wrap gap-2">
                                    {(compliance.failed_checks?.length ? compliance.failed_checks : ['none']).map((check) => (
                                        <span key={check} className="text-xs font-semibold text-zinc-200 bg-white/5 px-3 py-1 rounded-full border border-white/10 uppercase tracking-widest">{check}</span>
                                    ))}
                                </div>
                            </div>
                            <JsonBlock title="Raw Posture" value={compliance.raw_posture} />
                        </>
                    ) : (
                        <div className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">No compliance record for this session.</div>
                    )}
                </div>

                <div className="rounded-[24px] border border-white/5 bg-black/30 p-5 space-y-4">
                    <div className="text-xs font-semibold text-zinc-200 uppercase tracking-widest">Audit Metadata</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Detail label="Start Timestamp" value={detail.start_audit?.timestamp ? new Date(detail.start_audit.timestamp).toLocaleString() : 'UNKNOWN'} />
                        <Detail label="End Timestamp" value={detail.end_audit?.timestamp ? new Date(detail.end_audit.timestamp).toLocaleString() : 'PENDING'} />
                        <Detail label="Start Agent" value={shortenUserAgent(detail.start_audit?.user_agent)} />
                        <Detail label="End Agent" value={shortenUserAgent(detail.end_audit?.user_agent)} />
                    </div>
                    <JsonBlock title="Start Payload" value={detail.start_audit?.payload} />
                    <JsonBlock title="End Payload" value={detail.end_audit?.payload} />
                </div>
            </div>
        </div>
    );
}

function TelemetryPanel({ title, audit, telemetry, fallbackMessage }) {
    return (
        <div className="rounded-[24px] border border-white/5 bg-black/30 p-5 space-y-4">
            <div className="text-xs font-semibold text-zinc-200 uppercase tracking-widest">{title}</div>
            {telemetry ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Detail label="Public IP" value={telemetry.public_ip || audit?.ip_address || 'UNKNOWN'} />
                    <Detail label="Platform" value={telemetry.os_name || 'UNKNOWN'} />
                    <Detail label="Browser" value={[telemetry.browser_name, telemetry.browser_version].filter(Boolean).join(' ') || 'UNKNOWN'} />
                    <Detail label="Network" value={telemetry.network_effective_type || 'UNKNOWN'} />
                    <Detail label="Viewport" value={telemetry.viewport || 'UNKNOWN'} />
                    <Detail label="Timezone" value={telemetry.timezone || 'UNKNOWN'} />
                    <Detail label="Request Count" value={telemetry.browser_observed_request_count ?? telemetry.resource_count ?? 'N/A'} />
                    <Detail label="Observed Transfer" value={telemetry.browser_observed_transfer_bytes ? `${(telemetry.browser_observed_transfer_bytes / 1e6).toFixed(1)} MB` : (telemetry.transfer_size ? `${(telemetry.transfer_size / 1e6).toFixed(1)} MB` : 'N/A')} />
                </div>
            ) : (
                <div className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">{fallbackMessage}</div>
            )}
        </div>
    );
}

function JsonBlock({ title, value }) {
    return (
        <div>
            <div className="text-xs font-semibold text-zinc-200 uppercase tracking-widest mb-2">{title}</div>
            <pre className="rounded-2xl border border-white/5 bg-black/50 p-4 text-xs text-zinc-300 overflow-x-auto whitespace-pre-wrap break-all">{value ? JSON.stringify(value, null, 2) : 'No data'}</pre>
        </div>
    );
}

function shortenUserAgent(userAgent) {
    if (!userAgent) return 'UNKNOWN';
    return userAgent.length > 72 ? `${userAgent.slice(0, 69)}...` : userAgent;
}
