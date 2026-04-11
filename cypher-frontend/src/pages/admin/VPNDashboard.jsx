import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminVpnApi } from '../../api';
import { PageHeader, LoadingSpinner } from '../../components/common';
import {
    Shield, AlertTriangle, CheckCircle, XCircle, Activity,
    Users, Table2, ClipboardList, RefreshCcw, ChevronDown, ChevronRight,
} from 'lucide-react';

// ─── Phase 4 RBAC legend ─────────────────────────────────────────────────────
const ROLE_COLORS = {
    RESEARCHER: 'indigo',
    ORG_MEMBER:  'sky',
    STAFF:       'violet',
    ADMIN:       'amber',
    DEFAULT:     'gray',
};

export default function AdminVPN() {
    const [activeTab, setActiveTab] = useState('sessions');
    const [anomaliesOnly, setAnomaliesOnly] = useState(false);
    const [expandedSession, setExpandedSession] = useState(null);

    // ── Phase 5 — sessions
    const { data: sessionsData, isLoading: sessLoading, refetch: refetchSess } = useQuery({
        queryKey: ['adminVpnSessions', anomaliesOnly],
        queryFn: () => adminVpnApi.getSessions({ anomalies_only: anomaliesOnly, limit: 100 }).then(r => r.data),
    });

    // ── Phase 4 — RBAC matrix
    const { data: rbacData, isLoading: rbacLoading } = useQuery({
        queryKey: ['adminVpnRbac'],
        queryFn: () => adminVpnApi.getRbacMatrix().then(r => r.data),
    });

    // ── Phase 5 Task 5.4 — access review
    const { data: reviewData, isLoading: reviewLoading, refetch: refetchReview } = useQuery({
        queryKey: ['adminVpnReview'],
        queryFn: () => adminVpnApi.getAccessReview().then(r => r.data),
    });

    // ── Stats ─────────────────────────────────────────────────────────────────
    const totalSessions = sessionsData?.length ?? 0;
    const anomalySessions = sessionsData?.filter(s => s.anomaly_flags?.length > 0).length ?? 0;
    const staleAccounts = reviewData?.stale_count ?? 0;
    const totalAccounts = reviewData?.total ?? 0;

    const tabs = [
        { id: 'sessions',  label: 'Session Logs',    icon: Activity },
        { id: 'rbac',      label: 'RBAC Matrix',      icon: Shield },
        { id: 'review',    label: 'Access Review',    icon: ClipboardList },
    ];

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <PageHeader
                title="VPN Security Dashboard"
                subtitle="Monitor session activity, enforce RBAC, and manage access reviews — Phases 1–5."
            />

            {/* ── Summary cards ─────────────────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <StatCard
                    icon={<Activity className="h-5 w-5 text-indigo-400" />}
                    label="Total Sessions"
                    value={totalSessions}
                    sub="last 100 logged"
                    color="indigo"
                />
                <StatCard
                    icon={<AlertTriangle className="h-5 w-5 text-red-400" />}
                    label="Anomaly Sessions"
                    value={anomalySessions}
                    sub="require review"
                    color="red"
                    alert={anomalySessions > 0}
                />
                <StatCard
                    icon={<Users className="h-5 w-5 text-amber-400" />}
                    label="Stale Accounts"
                    value={staleAccounts}
                    sub={`of ${totalAccounts} provisioned`}
                    color="amber"
                    alert={staleAccounts > 0}
                />
            </div>

            {/* ── Tab bar ───────────────────────────────────────────────────── */}
            <div className="flex gap-1 p-1 bg-gray-900/60 rounded-xl border border-gray-800 mb-6 w-fit">
                {tabs.map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        onClick={() => setActiveTab(id)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            activeTab === id
                                ? 'bg-indigo-700 text-white shadow'
                                : 'text-gray-400 hover:text-white'
                        }`}
                    >
                        <Icon className="h-4 w-4" />
                        {label}
                    </button>
                ))}
            </div>

            {/* ── Tab: Session Logs (Phase 5) ───────────────────────────────── */}
            {activeTab === 'sessions' && (
                <div className="space-y-3">
                    <div className="flex items-center justify-between mb-2">
                        <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={anomaliesOnly}
                                onChange={e => setAnomaliesOnly(e.target.checked)}
                                className="rounded"
                            />
                            Show anomalies only
                        </label>
                        <button onClick={refetchSess} className="btn-secondary text-xs py-1.5 flex items-center gap-1.5">
                            <RefreshCcw className="h-3.5 w-3.5" /> Refresh
                        </button>
                    </div>

                    {sessLoading ? (
                        <div className="flex justify-center py-10"><LoadingSpinner /></div>
                    ) : !sessionsData || sessionsData.length === 0 ? (
                        <div className="card p-8 text-center text-gray-500">No sessions found.</div>
                    ) : (
                        sessionsData.map(s => (
                            <div
                                key={s.session_id}
                                className={`card border ${s.anomaly_flags?.length > 0 ? 'border-red-900/60' : 'border-gray-800'}`}
                            >
                                <div
                                    className="p-4 flex items-center justify-between cursor-pointer"
                                    onClick={() => setExpandedSession(expandedSession === s.session_id ? null : s.session_id)}
                                >
                                    <div className="flex items-center gap-4 min-w-0">
                                        {s.anomaly_flags?.length > 0
                                            ? <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0" />
                                            : <CheckCircle className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                                        }
                                        <div className="min-w-0">
                                            <p className="text-sm font-mono text-white truncate">{s.vpn_username}</p>
                                            <p className="text-xs text-gray-500">
                                                {s.source_ip} → {s.assigned_vpn_ip}
                                                &nbsp;·&nbsp;
                                                {s.connected_at ? new Date(s.connected_at).toLocaleString() : '—'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <SessionBadge session={s} />
                                        {expandedSession === s.session_id
                                            ? <ChevronDown className="h-4 w-4 text-gray-500" />
                                            : <ChevronRight className="h-4 w-4 text-gray-500" />
                                        }
                                    </div>
                                </div>

                                {expandedSession === s.session_id && (
                                    <div className="border-t border-gray-800 p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                        <Detail label="Session ID" value={s.session_id.substring(0, 8) + '…'} />
                                        <Detail label="MFA Verified" value={s.mfa_verified ? '✅ Yes' : '❌ No'} />
                                        <Detail label="Compliance" value={s.compliance_status || '—'} />
                                        <Detail label="Duration" value={s.duration_seconds != null ? `${s.duration_seconds}s` : 'Active'} />
                                        <Detail label="Bytes" value={s.bytes_transferred ? `${(s.bytes_transferred / 1e6).toFixed(1)} MB` : '0'} />
                                        <Detail label="Disconnect" value={s.disconnected_at ? new Date(s.disconnected_at).toLocaleString() : 'Active'} />

                                        {s.anomaly_flags?.length > 0 && (
                                            <div className="col-span-full">
                                                <p className="text-xs text-red-400 font-semibold mb-2 uppercase tracking-wide">🚨 Anomalies</p>
                                                <div className="space-y-1.5">
                                                    {s.anomaly_flags.map((f, i) => (
                                                        <div key={i} className={`flex items-start gap-2 text-xs rounded-lg px-3 py-2 ${
                                                            f.severity === 'HIGH' ? 'bg-red-900/30 text-red-300' :
                                                            f.severity === 'MEDIUM' ? 'bg-amber-900/30 text-amber-300' :
                                                            'bg-gray-800 text-gray-300'
                                                        }`}>
                                                            <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                                                            <div>
                                                                <span className="font-semibold">{f.rule}</span>
                                                                {' — '}
                                                                {f.detail}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* ── Tab: RBAC Matrix (Phase 4) ────────────────────────────────── */}
            {activeTab === 'rbac' && (
                <div className="card p-6 border border-gray-800">
                    {rbacLoading ? (
                        <div className="flex justify-center py-10"><LoadingSpinner /></div>
                    ) : rbacData ? (
                        <>
                            <div className="flex flex-wrap gap-4 mb-6 text-sm">
                                <Detail label="VPN Gateway" value={rbacData.vpn_server} />
                                <Detail label="IP Pool" value={rbacData.ip_pool} />
                                <Detail label="Split Tunnel" value={rbacData.split_tunnel ? '✅ Enabled' : '❌ Disabled'} />
                            </div>
                            <p className="text-xs text-gray-500 mb-4 italic">{rbacData.note}</p>

                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="text-left text-gray-500 text-xs uppercase tracking-wider border-b border-gray-800">
                                            <th className="pb-2 pr-6">Role</th>
                                            <th className="pb-2 pr-6">Allowed IPs (split-tunnel)</th>
                                            <th className="pb-2">Resource Scope</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-900">
                                        {rbacData.access_matrix?.map(row => {
                                            const c = ROLE_COLORS[row.role] || 'gray';
                                            return (
                                                <tr key={row.role} className="text-gray-300">
                                                    <td className="py-3 pr-6">
                                                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full bg-${c}-900/40 text-${c}-400`}>
                                                            {row.role}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 pr-6 font-mono text-xs text-emerald-300">{row.allowed_ips}</td>
                                                    <td className="py-3 text-xs text-gray-400">{row.description}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ) : (
                        <p className="text-gray-500 text-center py-6">No RBAC data available.</p>
                    )}
                </div>
            )}

            {/* ── Tab: Access Review (Phase 5 Task 5.4) ────────────────────── */}
            {activeTab === 'review' && (
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <p className="text-sm text-gray-400">
                            Monthly review of all provisioned VPN accounts. Stale = no activity in 30+ days.
                        </p>
                        <button onClick={refetchReview} className="btn-secondary text-xs py-1.5 flex items-center gap-1.5">
                            <RefreshCcw className="h-3.5 w-3.5" /> Refresh
                        </button>
                    </div>

                    {reviewLoading ? (
                        <div className="flex justify-center py-10"><LoadingSpinner /></div>
                    ) : reviewData?.accounts?.length === 0 ? (
                        <div className="card p-8 text-center text-gray-500">No provisioned accounts found.</div>
                    ) : (
                        <div className="space-y-2">
                            {reviewData?.accounts?.map(acc => (
                                <div key={acc.program_researcher_id}
                                    className={`card p-4 flex items-center justify-between border ${
                                        acc.stale ? 'border-amber-900/50 bg-amber-900/5' : 'border-gray-800'
                                    }`}
                                >
                                    <div>
                                        <p className="text-sm font-mono text-white">{acc.vpn_username}</p>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            IP: {acc.assigned_ip} · Status: {acc.status}
                                            {' · '}
                                            MFA: {acc.mfa_confirmed ? '✅' : '❌'}
                                            {acc.last_connected
                                                ? ` · Last seen: ${new Date(acc.last_connected).toLocaleDateString()}`
                                                : ' · Never connected'
                                            }
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                            acc.recommendation === 'Deprovision'
                                                ? 'bg-amber-900/40 text-amber-400'
                                                : 'bg-emerald-900/40 text-emerald-400'
                                        }`}>
                                            {acc.recommendation}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {reviewData && (
                        <p className="text-xs text-gray-600 mt-4 text-right">
                            Review generated: {new Date(reviewData.review_date).toLocaleString()}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, color, alert }) {
    const colors = {
        indigo: 'border-indigo-900/50 bg-indigo-900/10',
        red: 'border-red-900/50 bg-red-900/10',
        amber: 'border-amber-900/50 bg-amber-900/10',
    };
    return (
        <div className={`card p-5 border ${colors[color] || 'border-gray-800'} ${alert ? 'animate-pulse-slow' : ''}`}>
            <div className="flex items-center gap-3 mb-2">
                {icon}
                <span className="text-sm text-gray-400">{label}</span>
            </div>
            <p className="text-3xl font-bold text-white">{value}</p>
            <p className="text-xs text-gray-500 mt-1">{sub}</p>
        </div>
    );
}

function SessionBadge({ session }) {
    if (session.anomaly_flags?.length > 0) {
        return (
            <span className="text-xs bg-red-900/30 text-red-400 px-2 py-0.5 rounded-full font-medium">
                {session.anomaly_flags.length} anomal{session.anomaly_flags.length === 1 ? 'y' : 'ies'}
            </span>
        );
    }
    if (!session.disconnected_at) {
        return <span className="text-xs bg-emerald-900/30 text-emerald-400 px-2 py-0.5 rounded-full font-medium">Active</span>;
    }
    return <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full">Ended</span>;
}

function Detail({ label, value }) {
    return (
        <div>
            <p className="text-xs text-gray-500">{label}</p>
            <p className="text-sm text-gray-200 font-mono">{value}</p>
        </div>
    );
}
