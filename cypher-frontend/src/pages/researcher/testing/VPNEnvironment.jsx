import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { testingApi, applicationsApi } from '../../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../../components/common';
import {
    Shield, Key, Download, AlertCircle, Copy, CheckCircle,
    Wifi, WifiOff, ShieldCheck, ShieldAlert, MonitorSmartphone,
    RotateCcw, Lock, Unlock, Activity, ShieldOff,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuthStore } from '../../../store/authStore';

// ─── Compliance check labels ────────────────────────────────────────────────
const COMPLIANCE_LABELS = {
    antivirus_up_to_date: 'Antivirus up to date (≤ 7 days)',
    os_patch_compliant: 'OS patches meet minimum version',
    disk_encryption: 'Disk encryption active (BitLocker / FileVault)',
    firewall_active: 'Personal firewall enabled',
};

export default function ResearcherVPN() {
    const qc = useQueryClient();
    const navigate = useNavigate();
    const currentUser = useAuthStore((s) => s.user);
    const isVerified = currentUser?.is_verified ?? false;

    const [selectedProgram, setSelectedProgram] = useState('');
    const [copied, setCopied] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [mfaCode, setMfaCode] = useState('');
    const [activeSessionId, setActiveSessionId] = useState(null);

    // Phase 3 — posture state
    const [posture, setPosture] = useState({
        antivirus_up_to_date: false,
        os_patch_compliant: false,
        disk_encryption: false,
        firewall_active: false,
    });

    // ── Queries ──────────────────────────────────────────────────────────────
    const { data: applications, isLoading: isAppsLoading } = useQuery({
        queryKey: ['myApplications'],
        queryFn: async () => {
            const res = await applicationsApi.myApplications();
            return res.data.filter(app => app.status === 'ACTIVE');
        },
    });

    const { data: vpnData, isLoading: isVpnLoading, refetch: refetchVpn } = useQuery({
        queryKey: ['vpnCreds', selectedProgram],
        queryFn: async () => {
            if (!selectedProgram) return null;
            try {
                const res = await testingApi.getCredentials(selectedProgram);
                return res.data;
            } catch {
                return null;
            }
        },
        enabled: !!selectedProgram,
        retry: 1,               // retry once on failure
        staleTime: 5000,        // consider fresh for 5 seconds
        gcTime: 30000,          // keep in cache for 30 seconds
    });

    // ── Mutations ─────────────────────────────────────────────────────────────

    // Phase 1 — generate credentials
    const generateMutation = useMutation({
        mutationFn: () => testingApi.setupTesting(selectedProgram),
        onSuccess: async () => {
            toast.success('VPN credentials generated successfully.');
            // Force a hard invalidate and wait for it
            await qc.invalidateQueries({ queryKey: ['vpnCreds', selectedProgram] });
            // The next line ensures we actually get the new data into the state
            await refetchVpn();
        },
        onError: (err) => toast.error(err?.response?.data?.detail || 'Failed to generate VPN credentials.'),
    });

    // Phase 2 — confirm MFA
    const mfaMutation = useMutation({
        mutationFn: () => testingApi.confirmMfa(selectedProgram, mfaCode),
        onSuccess: () => {
            toast.success('MFA confirmed! Your VPN authenticator is now active.');
            setMfaCode('');
            refetchVpn();
        },
        onError: (err) =>
            toast.error(err?.response?.data?.detail || 'Invalid TOTP code.'),
    });

    // Phase 3 — submit compliance
    const complianceMutation = useMutation({
        mutationFn: () =>
            testingApi.submitCompliance(selectedProgram, posture),
        onSuccess: (res) => {
            const d = res.data;
            if (d.compliant) {
                toast.success('Device is compliant. You may connect to the VPN.');
            } else if (d.remediation === 'Quarantine') {
                toast.warn('Minor issues found. Routed to quarantine subnet.');
            }
            refetchVpn();
        },
        onError: (err) => {
            const detail = err?.response?.data?.detail;
            if (detail && typeof detail === 'object') {
                toast.error(`Access blocked: ${detail.failed_checks?.join(', ')}`);
            } else {
                toast.error(detail || 'Compliance check failed.');
            }
        },
    });

    // Phase 5 — session connect/disconnect
    const connectMutation = useMutation({
        mutationFn: () => testingApi.sessionConnect(selectedProgram, {}),
        onSuccess: (res) => {
            const d = res.data;
            setActiveSessionId(d.session_id);
            if (d.anomalies?.length > 0) {
                toast.warn(`⚠ Anomaly detected: ${d.anomalies[0].rule}`);
            } else {
                toast.success('VPN session started and logged.');
            }
        },
        onError: (err) =>
            toast.error(err?.response?.data?.detail || 'Failed to log session.'),
    });

    const disconnectMutation = useMutation({
        mutationFn: () =>
            testingApi.sessionDisconnect(selectedProgram, {
                session_id: activeSessionId,
                bytes_transferred: 0,
            }),
        onSuccess: () => {
            toast.success('Session disconnected and logged.');
            setActiveSessionId(null);
        },
        onError: () => toast.error('Failed to log disconnect.'),
    });

    // ── Helpers ───────────────────────────────────────────────────────────────
    const copyToClipboard = (text, label = '') => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        toast.success(`Copied${label ? ' ' + label : ''} to clipboard`);
    };

    // ── Render ────────────────────────────────────────────────────────────────
    if (isAppsLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const activePrograms = applications || [];
    const currentProgramObj = activePrograms.find(p => p.program_id === selectedProgram);
    const programDisplayName = currentProgramObj?.program_title || (selectedProgram ? `Program ${selectedProgram.substring(0, 8)}` : '');
    const compliance = vpnData?.compliance;

    return (
        <div className="max-w-5xl mx-auto pb-12">
            <PageHeader
                title="Secure Testing Environment"
                subtitle="Manage WireGuard VPN access, device compliance, and MFA for your authorized programs."
            />

            {/* G5 — KYC Required Banner */}
            {!isVerified && (
                <div className="mb-6 flex items-start gap-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4">
                    <ShieldOff className="h-6 w-6 shrink-0 text-yellow-400 mt-0.5" />
                    <div className="flex-1">
                        <p className="font-semibold text-yellow-300">Identity Verification Required</p>
                        <p className="mt-0.5 text-sm text-yellow-200/70">
                            Your identity has not been verified yet. Complete the KYC process to unlock VPN access.
                        </p>
                    </div>
                    <button
                        onClick={() => navigate('/researcher/kyc')}
                        className="btn btn-sm border border-yellow-500/40 text-yellow-300 hover:bg-yellow-500/20 shrink-0"
                    >
                        Go to Verification →
                    </button>
                </div>
            )}

            {activePrograms.length === 0 ? (
                <div className="card p-8 text-center mt-8">
                    <Shield className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-white mb-2">No Active Authorizations</h2>
                    <p className="text-gray-400">You need an active program authorization (NDA signed) to access VPN environments.</p>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Program Selector */}
                    <div className="card p-8 border-l-4 border-l-indigo-500 bg-gradient-to-r from-white/[0.03] to-transparent">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="space-y-1">
                                <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] mb-2">Operational Scope</label>
                                <h3 className="text-xl font-bold text-white tracking-tight">Select Target Program</h3>
                                <p className="text-xs text-gray-500 italic">Select an authorized infrastructure node to begin secure testing protocols.</p>
                            </div>
                            <div className="relative w-full md:w-80 group">
                                <Activity size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-indigo-500 group-hover:scale-110 transition-transform" />
                                <select
                                    value={selectedProgram}
                                    onChange={(e) => { setSelectedProgram(e.target.value); setActiveSessionId(null); }}
                                    className="w-full pl-11 pr-4 py-4 bg-[#0a0a0b] border border-white/10 rounded-2xl text-xs font-black text-white hover:border-indigo-500/50 hover:bg-white/[0.02] focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all cursor-pointer appearance-none uppercase tracking-widest"
                                    style={{ WebkitAppearance: 'none' }}
                                >
                                    <option value="" className="bg-[#0a0a0b]">CHOOSE PROTOCOL ASSET</option>
                                    {activePrograms.map(app => (
                                        <option key={app.program_id} value={app.program_id} className="bg-[#0a0a0b] py-4">
                                            {app.program_title || `Program ${app.program_id.substring(0, 8)}`}
                                        </option>
                                    ))}
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-600">
                                    <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                </div>
                            </div>
                        </div>
                    </div>

                    {selectedProgram && (
                        isVpnLoading ? (
                            <div className="py-8 flex justify-center"><LoadingSpinner /></div>
                        ) : !vpnData ? (
                            /* ── Phase 1: Generate credentials ── */
                            <div className="card p-8 text-center border border-yellow-900/40">
                                <AlertCircle className="h-8 w-8 text-yellow-500 mx-auto mb-3" />
                                <h3 className="text-lg font-medium text-white mb-2">Credentials Not Generated</h3>
                                <p className="text-sm text-gray-400 mb-4 max-w-md mx-auto">
                                    You haven't initialized your VPN environment for this program yet.
                                    Click below to provision your dedicated access node.
                                </p>
                                <button
                                    onClick={() => generateMutation.mutate()}
                                    disabled={generateMutation.isPending || !isVerified}
                                    title={!isVerified ? 'Complete Identity Verification to access the testing environment' : undefined}
                                    className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    <Key className="h-4 w-4 mr-2" />
                                    {generateMutation.isPending ? 'Generating…' : 'Generate Credentials'}
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {/* ── Connection Details ─────────────────────────────────────── */}
                                <div className="card border border-indigo-900/40 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                                    <div className="p-8">
                                        <div className="flex items-center gap-4 mb-6">
                                            <div className="h-12 w-12 bg-indigo-900/40 rounded-xl flex items-center justify-center border border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
                                                <Shield className="h-6 w-6 text-indigo-400" />
                                            </div>
                                            <div>
                                                <h2 className="text-xl font-bold text-white uppercase tracking-tight">{programDisplayName}</h2>
                                                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">
                                                    WireGuard Protocol Node
                                                </p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {/* Left: connection details */}
                                            <div className="space-y-4">
                                                <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider border-b border-gray-800 pb-2">
                                                    Connection Details
                                                </h3>
                                                <div className="bg-black/40 rounded-lg p-4 font-mono text-sm border border-gray-800 space-y-3">
                                                    <Row label="VPN Host" value={vpnData.vpn_host || 'vpn.cypher.io'} color="emerald" />
                                                    <Row label="Port" value={vpnData.vpn_port || 51820} color="emerald" />
                                                    <Row label="Username" value={vpnData.vpn_username} />
                                                    <div>
                                                        <span className="text-gray-500">Password:</span>
                                                        <div className="flex justify-between items-center mt-1">
                                                            <span className="text-white">
                                                                {showPassword ? vpnData.vpn_password : '••••••••••••••••'}
                                                            </span>
                                                            <div className="flex gap-1">
                                                                <button
                                                                    onClick={() => setShowPassword(p => !p)}
                                                                    className="text-gray-400 hover:text-white p-1.5 rounded bg-gray-800/60"
                                                                    title={showPassword ? 'Hide' : 'Show'}
                                                                >
                                                                    {showPassword ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                                                                </button>
                                                                <button
                                                                    onClick={() => copyToClipboard(vpnData.vpn_password, 'password')}
                                                                    className="text-indigo-400 hover:text-indigo-300 p-1.5 rounded bg-indigo-900/30"
                                                                    title="Copy password"
                                                                >
                                                                    {copied ? <CheckCircle className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <Row label="Assigned IP" value={vpnData.assigned_ip_address} color="sky" />
                                                </div>

                                                {/* Download WireGuard config */}
                                                {vpnData.vpn_config && (
                                                    <a
                                                        href={`data:text/plain;charset=utf-8,${encodeURIComponent(vpnData.vpn_config)}`}
                                                        download={`cypher_${programDisplayName.replace(/\s+/g, '_').toLowerCase()}.conf`}
                                                        className="w-full btn-secondary justify-center py-2.5 mt-2 flex items-center"
                                                    >
                                                        <Download className="h-4 w-4 mr-2" /> Download WireGuard .conf
                                                    </a>
                                                )}
                                            </div>

                                            {/* Right: TOTP setup */}
                                            <div className="space-y-4">
                                                <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider border-b border-gray-800 pb-2 flex items-center gap-2">
                                                    Multi-Factor Authentication
                                                    {vpnData.mfa_confirmed && (
                                                        <span className="text-xs text-emerald-400 bg-emerald-900/30 px-2 py-0.5 rounded-full font-normal">Confirmed</span>
                                                    )}
                                                </h3>

                                                <div className="p-4 bg-gray-800/30 border border-gray-700/50 rounded-lg space-y-4">
                                                    {vpnData.totp_uri && (
                                                        <>
                                                            <p className="text-xs text-gray-400 leading-relaxed">
                                                                Scan this QR code with your authenticator app (e.g. Google Authenticator, Authy), then confirm below.
                                                            </p>
                                                            <div className="bg-white p-2 rounded-lg inline-block shadow-[0_0_15px_rgba(255,255,255,0.1)]">
                                                                <img
                                                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(vpnData.totp_uri)}`}
                                                                    alt="VPN TOTP QR Code"
                                                                    className="w-32 h-32"
                                                                />
                                                            </div>
                                                            <div>
                                                                <span className="text-xs text-gray-500">Manual key:</span>
                                                                <code className="block mt-1 bg-black/50 px-2 py-1.5 rounded text-sm text-indigo-300 font-mono tracking-wider text-center">
                                                                    {vpnData.testing_totp_secret}
                                                                </code>
                                                            </div>
                                                        </>
                                                    )}

                                                    {/* Phase 2: MFA confirm */}
                                                    {!vpnData.mfa_confirmed && (
                                                        <div className="flex gap-2">
                                                            <input
                                                                type="text"
                                                                inputMode="numeric"
                                                                maxLength={6}
                                                                value={mfaCode}
                                                                onChange={e => setMfaCode(e.target.value.replace(/\D/g, ''))}
                                                                placeholder="Enter 6-digit code"
                                                                className="input flex-1 text-center font-mono tracking-widest"
                                                            />
                                                            <button
                                                                onClick={() => mfaMutation.mutate()}
                                                                disabled={mfaCode.length < 6 || mfaMutation.isPending}
                                                                className="btn-primary px-4"
                                                            >
                                                                {mfaMutation.isPending ? '…' : 'Confirm'}
                                                            </button>
                                                        </div>
                                                    )}
                                                    {vpnData.mfa_confirmed && (
                                                        <div className="flex items-center gap-2 text-emerald-400 text-sm">
                                                            <CheckCircle className="h-4 w-4" />
                                                            Authenticator confirmed and active
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* ── Phase 3: Device Compliance Check ─────────────────────────── */}
                                <div className="card p-6 border border-slate-800">
                                    <div className="flex items-center gap-3 mb-4">
                                        <MonitorSmartphone className="h-5 w-5 text-sky-400" />
                                        <h2 className="text-lg font-semibold text-white">Device Compliance</h2>
                                        {compliance && (
                                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                                compliance.compliant
                                                    ? 'bg-emerald-900/40 text-emerald-400'
                                                    : 'bg-red-900/40 text-red-400'
                                            }`}>
                                                {compliance.remediation || 'Unknown'}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-sm text-gray-400 mb-4">
                                        Declare your device's security posture. Non-compliant devices will be blocked or quarantined.
                                    </p>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                                        {Object.entries(COMPLIANCE_LABELS).map(([key, label]) => (
                                            <label key={key} className="flex items-center gap-3 p-3 bg-gray-900/40 rounded-lg border border-gray-800 cursor-pointer hover:border-gray-600 transition-colors">
                                                <input
                                                    type="checkbox"
                                                    checked={posture[key]}
                                                    onChange={e => setPosture(p => ({ ...p, [key]: e.target.checked }))}
                                                    className="rounded"
                                                />
                                                <span className="text-sm text-gray-300">{label}</span>
                                            </label>
                                        ))}
                                    </div>

                                    <button
                                        onClick={() => complianceMutation.mutate()}
                                        disabled={complianceMutation.isPending}
                                        className="btn-secondary"
                                    >
                                        {complianceMutation.isPending ? (
                                            <span className="flex items-center gap-2"><LoadingSpinner size="sm" /> Evaluating…</span>
                                        ) : (
                                            <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Submit Compliance Check</span>
                                        )}
                                    </button>

                                    {compliance?.evaluated_at && (
                                        <p className="text-xs text-gray-500 mt-2">
                                            Last checked: {new Date(compliance.evaluated_at).toLocaleString()}
                                        </p>
                                    )}
                                </div>

                                {/* ── Phase 5: Session Management ───────────────────────────────── */}
                                {vpnData.mfa_confirmed && compliance?.compliant && (
                                    <div className="card p-6 border border-slate-800">
                                        <div className="flex items-center gap-3 mb-4">
                                            <Activity className="h-5 w-5 text-violet-400" />
                                            <h2 className="text-lg font-semibold text-white">Session Logging</h2>
                                            {activeSessionId && (
                                                <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-900/30 px-2 py-0.5 rounded-full">
                                                    <Wifi className="h-3 w-3" /> Active
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-sm text-gray-400 mb-4">
                                            Log your VPN session so the security team can maintain a complete audit trail.
                                            <br />
                                            <span className="text-xs text-gray-500">Anomaly detection runs automatically on connect.</span>
                                        </p>

                                        <div className="flex gap-3">
                                            {!activeSessionId ? (
                                                <button
                                                    onClick={() => connectMutation.mutate()}
                                                    disabled={connectMutation.isPending}
                                                    className="btn-primary flex items-center gap-2"
                                                >
                                                    <Wifi className="h-4 w-4" />
                                                    {connectMutation.isPending ? 'Logging…' : 'Log Connection Start'}
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => disconnectMutation.mutate()}
                                                    disabled={disconnectMutation.isPending}
                                                    className="btn-secondary flex items-center gap-2 border-red-800 text-red-400 hover:text-red-300"
                                                >
                                                    <WifiOff className="h-4 w-4" />
                                                    {disconnectMutation.isPending ? 'Logging…' : 'Log Disconnect'}
                                                </button>
                                            )}
                                        </div>
                                        {activeSessionId && (
                                            <p className="text-xs text-gray-500 mt-2">Session ID: {activeSessionId}</p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    )}
                </div>
            )}
        </div>
    );
}

// ── Small helper ─────────────────────────────────────────────────────────────
function Row({ label, value, color = 'white' }) {
    const colors = { emerald: 'text-emerald-400', sky: 'text-sky-400', white: 'text-white' };
    return (
        <div>
            <span className="text-gray-500">{label}:</span>
            <div className={`mt-0.5 ${colors[color] || 'text-white'}`}>{value}</div>
        </div>
    );
}
