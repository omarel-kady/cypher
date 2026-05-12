import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { applicationsApi, hybridVpnApi } from '../../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../../components/common';
import {
    Shield, Key, Download, AlertCircle, Copy, CheckCircle,
    Wifi, WifiOff, ShieldCheck, ShieldAlert, MonitorSmartphone,
    RotateCcw, Lock, Unlock, Activity, ShieldOff,
    Terminal, Monitor, ChevronDown, ChevronUp, BookOpen, Filter
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuthStore } from '../../../store/authStore';
import { PremiumCard, PremiumStatBox, PremiumShimmer, PremiumDropdown } from '../../../components/PremiumUI';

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

    const { data: vpnData, isLoading: isVpnLoading, refetch: refetchVpn, error: vpnError } = useQuery({
        queryKey: ['vpnCreds', selectedProgram],
        queryFn: async () => {
            if (!selectedProgram) return null;
            const res = await hybridVpnApi.getMyAccess(selectedProgram);
            return res.data;
        },
        enabled: !!selectedProgram,
        retry: 0,               // Don't retry security gate failures
        staleTime: 5000,
    });

    // ── Mutations ─────────────────────────────────────────────────────────────

    // Phase 1 — generate credentials
    const generateMutation = useMutation({
        mutationFn: () => hybridVpnApi.setupTesting(selectedProgram),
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
        mutationFn: () => hybridVpnApi.confirmMfa(selectedProgram, mfaCode),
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
            hybridVpnApi.submitCompliance(selectedProgram, posture),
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
        mutationFn: () => hybridVpnApi.sessionConnect(selectedProgram, {}),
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
            hybridVpnApi.sessionDisconnect(selectedProgram, {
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

            {/* Connection Setup Guide — always visible */}
            <ConnectionGuide />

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
                <div className="card p-5 text-center mt-8">
                    <Shield className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                    <h2 className="text-sm font-semibold text-white mb-2">No Active Authorizations</h2>
                    <p className="text-gray-400">You need an active program authorization (NDA signed) to access VPN environments.</p>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Program Selector */}
                    <div className="card p-5 border-l-4 border-l-indigo-500 bg-gradient-to-r from-white/[0.03] to-transparent">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="space-y-1">
                                <label className="block text-xs text-gray-500 mb-2">Operational Scope</label>
                                <h3 className="text-sm font-semibold text-white">Select Target Program</h3>
                                <p className="text-xs text-gray-500 italic">Select an authorized infrastructure node to begin secure testing protocols.</p>
                            </div>
                            <PremiumDropdown
                                placeholder="CHOOSE PROTOCOL ASSET"
                                icon={Activity}
                                className="w-full md:w-80"
                                options={[
                                    { label: 'CHOOSE PROTOCOL ASSET', value: '' },
                                    ...activePrograms.map(app => ({
                                        value: app.program_id,
                                        label: app.program_title || `Program ${app.program_id.substring(0, 8)}`
                                    }))
                                ]}
                                value={selectedProgram}
                                onChange={(val) => { setSelectedProgram(val); setActiveSessionId(null); }}
                            />
                        </div>
                    </div>

                    {selectedProgram && (
                        <>
                            {currentProgramObj && (
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                                    <PremiumStatBox
                                        title="Target Asset"
                                        value={programDisplayName}
                                        icon={Activity}
                                        trend="Active"
                                        trendUp={true}
                                    />
                                    <PremiumStatBox
                                        title="VPN Status"
                                        value={isVpnLoading ? 'Loading...' : (vpnData?.vpn_mode === 'NONE' ? 'Not Required' : (vpnData?.vpn_mode === 'ORG_MANAGED' ? 'Org Provided' : 'Cypher Managed'))}
                                        icon={Shield}
                                        trend={vpnData ? "Ready" : "Pending"}
                                        trendUp={!!vpnData}
                                    />
                                    <PremiumStatBox
                                        title="Device Compliance"
                                        value={vpnData?.compliance?.compliant ? "Pass" : "Pending Check"}
                                        icon={MonitorSmartphone}
                                        trend={vpnData?.compliance?.compliant ? "Secure" : "Action Required"}
                                        trendUp={vpnData?.compliance?.compliant}
                                    />
                                    <PremiumStatBox
                                        title="Active Session"
                                        value={activeSessionId ? "Connected" : "Disconnected"}
                                        icon={Wifi}
                                        trend={activeSessionId ? "Logging Data" : "Offline"}
                                        trendUp={!!activeSessionId}
                                    />
                                </div>
                            )}

                            {isVpnLoading ? (
                                <div className="py-8 flex justify-center"><LoadingSpinner /></div>
                            ) : vpnError ? (
                                <div className="card p-5 text-center border border-red-900/40">
                                <Lock className="h-8 w-8 text-red-500 mx-auto mb-3" />
                                <h3 className="text-sm font-semibold text-white mb-2">Access Restricted</h3>
                                <p className="text-sm text-gray-400 mb-6 max-w-md mx-auto">
                                    {vpnError.response?.data?.detail?.userMessage || vpnError.response?.data?.detail || 'An error occurred while checking your VPN eligibility.'}
                                </p>
                                {vpnError.response?.data?.detail?.code === 'MFA_REQUIRED' ? (
                                    <button onClick={() => navigate('/profile')} className="btn-primary">
                                        Enable MFA in Profile
                                    </button>
                                ) : vpnError.response?.data?.detail?.code === 'NDA_REQUIRED' ? (
                                    <button onClick={() => navigate('/applications')} className="btn-primary">
                                        View Applications to sign NDA
                                    </button>
                                ) : (
                                    <button onClick={() => refetchVpn()} className="btn-secondary">
                                        Retry
                                    </button>
                                )}
                            </div>
                        ) : vpnData?.vpn_mode === 'NONE' ? (
                            <div className="card p-5 text-center border border-white/10">
                                <Shield className="h-10 w-10 text-indigo-400 mx-auto mb-3" />
                                <h3 className="text-sm font-semibold text-white mb-2">No VPN Required</h3>
                                <p className="text-sm text-gray-400">This program targets public infrastructure. No VPN access is needed.</p>
                            </div>
                        ) : vpnData?.vpn_mode === 'ORG_MANAGED' ? (
                            <OrgManagedPanel credentials={vpnData.credentials || []} programId={selectedProgram} programName={programDisplayName} />
                        ) : !vpnData || (vpnData.vpn_mode === 'CYPHER_MANAGED' && !vpnData.vpn_username) ? (
                            /* ── Phase 1: Generate credentials ── */
                            <div className="card p-5 text-center border border-yellow-900/40">
                                <AlertCircle className="h-8 w-8 text-yellow-500 mx-auto mb-3" />
                                <h3 className="text-sm font-semibold text-white mb-2">Credentials Not Generated</h3>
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
                                    <div className="p-5">
                                        <div className="flex items-center gap-4 mb-5">
                                            <div className="h-10 w-10 bg-indigo-900/40 rounded-xl flex items-center justify-center border border-indigo-500/30">
                                                <Shield className="h-5 w-5 text-indigo-400" />
                                            </div>
                                            <div>
                                                <h2 className="text-sm font-semibold text-white">{programDisplayName}</h2>
                                                <p className="text-xs text-gray-500">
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
                                                    <Row label="VPN Host" value={vpnData.vpn_host} color="emerald" />
                                                    <Row label="Port" value={vpnData.vpn_port} color="emerald" />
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

                                                {/* Download / Copy WireGuard config */}
                                                <div className="flex gap-2 mt-2">
                                                    {vpnData.vpn_config ? (
                                                        /* Config available — create a Blob download named after the researcher's unique peer name */
                                                        <>
                                                            <button
                                                                onClick={() => {
                                                                    const blob = new Blob([vpnData.vpn_config], { type: 'text/plain' });
                                                                    const url = URL.createObjectURL(blob);
                                                                    const a = document.createElement('a');
                                                                    a.href = url;
                                                                    // Use vpn_username as filename — unique per researcher,
                                                                    // valid WireGuard tunnel name, won't get Windows "(1)" suffix on re-download
                                                                    a.download = `${vpnData.vpn_username}.conf`;
                                                                    a.click();
                                                                    URL.revokeObjectURL(url);
                                                                }}
                                                                className="flex-1 btn-secondary justify-center py-2.5 flex items-center"
                                                            >
                                                                <Download className="h-4 w-4 mr-2" /> Download cypher.conf
                                                            </button>
                                                            <button
                                                                onClick={() => copyToClipboard(vpnData.vpn_config, '.conf')}
                                                                className="btn-secondary px-4 py-2.5 flex items-center gap-2"
                                                                title="Copy .conf contents to clipboard"
                                                            >
                                                                {copied ? <CheckCircle className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                                                                Copy
                                                            </button>
                                                        </>
                                                    ) : (
                                                        /* Config temporarily unavailable */
                                                        <div className="flex-1 flex items-center gap-3 rounded-lg border border-yellow-700/40 bg-yellow-900/20 px-4 py-3">
                                                            <AlertCircle className="h-4 w-4 text-yellow-400 shrink-0" />
                                                            <span className="text-xs text-yellow-300 flex-1">
                                                                .conf temporarily unavailable — VPN server may be restarting.
                                                            </span>
                                                            <button
                                                                onClick={() => refetchVpn()}
                                                                className="text-xs text-indigo-400 hover:text-indigo-300 underline shrink-0"
                                                            >
                                                                Retry
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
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
                                <div className="card p-5 border border-slate-800">
                                    <div className="flex items-center gap-3 mb-4">
                                        <MonitorSmartphone className="h-5 w-5 text-sky-400" />
                                        <h2 className="text-sm font-semibold text-white">Device Compliance</h2>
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
                                    <div className="card p-5 border border-slate-800">
                                        <div className="flex items-center gap-3 mb-4">
                                            <Activity className="h-5 w-5 text-violet-400" />
                                            <h2 className="text-sm font-semibold text-white">Session Logging</h2>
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

                                {/* ── Regenerate Credentials ─────────────────────────────────── */}
                                <div className="flex items-center justify-between p-4 bg-gray-900/30 rounded-xl border border-gray-800/50">
                                    <div>
                                        <p className="text-sm font-medium text-gray-300">Regenerate Credentials</p>
                                        <p className="text-xs text-gray-500 mt-0.5">Re-provision your VPN access node. This will reset your IP assignment and TOTP secret.</p>
                                    </div>
                                    <button
                                        onClick={() => generateMutation.mutate()}
                                        disabled={generateMutation.isPending || !isVerified}
                                        className="btn-secondary flex items-center gap-2 text-sm shrink-0 ml-4"
                                        title="Re-provision your VPN credentials"
                                    >
                                        <RotateCcw className="h-4 w-4" />
                                        {generateMutation.isPending ? 'Regenerating…' : 'Regenerate'}
                                    </button>
                                </div>
                            </div>
                        )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

function GlobeAltFallback() {
    return <Shield className="h-10 w-10 text-indigo-400 mx-auto mb-3" />;
}

function OrgManagedPanel({ credentials, programId, programName }) {
    const [selected, setSelected] = useState(null);
    const [code, setCode] = useState('');
    const [revealed, setRevealed] = useState(null);
    const revealMutation = useMutation({
        mutationFn: ({ id, mfaCode }) => hybridVpnApi.viewCredential(id, mfaCode, programId),
        onSuccess: (res) => {
            setRevealed(res.data.payload);
            setCode('');
            toast.success('Credentials revealed successfully.');
        },
        onError: (err) => toast.error(err.response?.data?.detail?.userMessage || err.response?.data?.detail || 'Reveal failed'),
    });

    const normalizeCredentialTitle = (title = '') => title.replace(/\bCLINT\b/gi, 'CLIENT');

    const extractServerMessage = async (err, fallback) => {
        const responseData = err?.response?.data;
        if (responseData instanceof Blob) {
            const text = await responseData.text();
            try {
                const parsed = JSON.parse(text);
                return parsed?.detail?.userMessage || parsed?.detail || text || fallback;
            } catch {
                return text || fallback;
            }
        }
        return err?.response?.data?.detail?.userMessage || err?.response?.data?.detail || err?.userMessage || fallback;
    };

    const download = async (id) => {
        try {
            const res = await hybridVpnApi.downloadCredential(id, programId);
            const disposition = res?.headers?.['content-disposition'] || '';
            const filenameMatch = disposition.match(/filename\*=UTF-8''([^;]+)|filename="?([^"]+)"?/i);
            const fileName = decodeURIComponent(filenameMatch?.[1] || filenameMatch?.[2] || 'vpn.conf');
            const blob = res.data instanceof Blob ? res.data : new Blob([res.data], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast.success(`Downloaded ${fileName} successfully.`);
        } catch (err) {
            toast.error(await extractServerMessage(err, 'Download failed'));
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        toast.success('Copied to clipboard');
    };

    return (
        <div className="space-y-6">
            <PremiumCard>
                <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
                    <div className="h-12 w-12 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                        <Shield className="h-6 w-6 text-indigo-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white">Organization-Managed VPN</h2>
                        <p className="text-sm text-gray-400 mt-1">
                            The organization has provided custom VPN credentials for <strong className="text-gray-200">{programName || 'this program'}</strong>. 
                            Review the credentials below and connect using the provided instructions.
                        </p>
                    </div>
                </div>

                {credentials.length === 0 ? (
                    <div className="py-8 text-center bg-white/[0.02] rounded-xl border border-white/5">
                        <Key className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                        <h3 className="text-base font-semibold text-white mb-1">No Credentials Provided Yet</h3>
                        <p className="text-sm text-gray-400 max-w-md mx-auto">
                            The organization has selected Org-Managed VPN but hasn't uploaded your credentials yet. Please check back later or contact support.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        {credentials.map(c => (
                            <div key={c.credential_id} className="relative overflow-hidden p-6 bg-gradient-to-br from-gray-900 to-black border border-white/10 rounded-2xl group hover:border-indigo-500/30 transition-colors">
                                <div className="absolute top-0 right-0 p-4">
                                    <span className="text-[10px] uppercase tracking-widest font-semibold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
                                        Ready to Use
                                    </span>
                                </div>
                                
                                <div className="flex items-start gap-4 mb-6">
                                    <div className="h-10 w-10 rounded-lg bg-gray-800 flex items-center justify-center border border-gray-700">
                                        <Lock className="h-5 w-5 text-gray-300" />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-white text-lg">{normalizeCredentialTitle(c.title)}</p>
                                        <div className="flex items-center gap-2 mt-1.5">
                                            <span className="text-xs text-gray-400 bg-gray-800 px-2 py-0.5 rounded">{c.vpn_type}</span>
                                            {c.one_time_view && (
                                                <span className="text-xs text-amber-400 bg-amber-900/30 border border-amber-700/50 px-2 py-0.5 rounded flex items-center gap-1">
                                                    <AlertCircle className="h-3 w-3" /> One-time Reveal
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                                    <button 
                                        className="btn-primary flex-1 justify-center py-2.5 shadow-lg shadow-indigo-500/20" 
                                        onClick={() => { setSelected(c); setRevealed(null); setCode(''); }}
                                    >
                                        <ShieldCheck className="h-4 w-4 mr-2" />
                                        Reveal Access Details
                                    </button>
                                    <button 
                                        className="btn-secondary py-2.5 px-5 group-hover:border-gray-500 transition-colors" 
                                        onClick={() => download(c.credential_id)}
                                        title="Download Config File directly"
                                    >
                                        <Download className="h-4 w-4 mr-2" />
                                        Download
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </PremiumCard>

            {selected && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-gray-900 border border-white/10 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-5 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
                            <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded bg-indigo-500/20 flex items-center justify-center">
                                    <Key className="h-4 w-4 text-indigo-400" />
                                </div>
                                <h3 className="font-semibold text-white">{normalizeCredentialTitle(selected.title)}</h3>
                            </div>
                            <button 
                                className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors" 
                                onClick={() => setSelected(null)}
                            >
                                Close
                            </button>
                        </div>
                        
                        <div className="p-6">
                            {!revealed ? (
                                <div className="space-y-5">
                                    <div className="text-center">
                                        <ShieldAlert className="h-12 w-12 text-indigo-400 mx-auto mb-3 opacity-80" />
                                        <h4 className="text-white font-medium mb-2">Security Verification Required</h4>
                                        <p className="text-sm text-gray-400 mb-6">
                                            To access these sensitive credentials, please enter the 6-digit code from your authenticator app.
                                            {selected.one_time_view && " This is a one-time reveal. Once viewed, the data may not be accessible again."}
                                        </p>
                                    </div>
                                    <div className="bg-black/30 p-4 rounded-xl border border-white/5">
                                        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Authenticator Code</label>
                                        <div className="flex gap-3">
                                            <input 
                                                className="input flex-1 font-mono tracking-[0.5em] text-center text-lg h-12" 
                                                maxLength={6} 
                                                inputMode="numeric" 
                                                placeholder="000000" 
                                                value={code} 
                                                onChange={e => setCode(e.target.value.replace(/\D/g, ''))} 
                                            />
                                        </div>
                                    </div>
                                    <div className="pt-2 flex justify-end gap-3">
                                        <button className="btn-secondary" onClick={() => setSelected(null)}>Cancel</button>
                                        <button 
                                            className="btn-primary" 
                                            disabled={code.length < 6 || revealMutation.isPending} 
                                            onClick={() => revealMutation.mutate({ id: selected.credential_id, mfaCode: code })}
                                        >
                                            {revealMutation.isPending ? 'Verifying...' : 'Verify & Reveal'}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-5">
                                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3 flex items-start gap-3">
                                        <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-sm font-medium text-emerald-300">Credentials Revealed Successfully</p>
                                            <p className="text-xs text-emerald-400/70 mt-0.5">Please store these details securely. Do not share them.</p>
                                        </div>
                                    </div>
                                    
                                    <div className="relative group">
                                        <div className="absolute top-3 right-3 flex gap-2">
                                            <button 
                                                className="p-1.5 bg-gray-800 text-gray-300 hover:text-white rounded-md border border-gray-700 hover:border-gray-500 transition-colors shadow-sm"
                                                onClick={() => copyToClipboard(JSON.stringify(revealed, null, 2))}
                                                title="Copy to clipboard"
                                            >
                                                <Copy className="h-4 w-4" />
                                            </button>
                                            {selected.vpn_type === 'WIREGUARD' && (
                                                <button 
                                                    className="p-1.5 bg-indigo-900/50 text-indigo-300 hover:text-white rounded-md border border-indigo-700/50 hover:border-indigo-500 transition-colors shadow-sm"
                                                    onClick={() => download(selected.credential_id)}
                                                    title="Download as Config File"
                                                >
                                                    <Download className="h-4 w-4" />
                                                </button>
                                            )}
                                        </div>
                                        <pre className="bg-[#0a0a0c] border border-gray-800 rounded-xl p-5 pt-12 text-sm text-emerald-300 whitespace-pre-wrap overflow-auto max-h-[400px] font-mono shadow-inner custom-scrollbar">
                                            {JSON.stringify(revealed, null, 2)}
                                        </pre>
                                    </div>
                                    
                                    <div className="pt-2">
                                        <button className="w-full btn-secondary py-2.5" onClick={() => setSelected(null)}>Done</button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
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

// ── Code block helper ─────────────────────────────────────────────────────────
function CodeBlock({ children }) {
    const [copied, setCopied] = useState(false);
    const copy = () => {
        navigator.clipboard.writeText(children);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };
    return (
        <div className="relative group">
            <pre className="bg-black/60 border border-gray-800 rounded-lg p-3 text-xs text-green-400 font-mono overflow-x-auto whitespace-pre-wrap">
                {children}
            </pre>
            <button
                onClick={copy}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded bg-gray-800 hover:bg-gray-700"
            >
                {copied ? <CheckCircle className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3 text-gray-400" />}
            </button>
        </div>
    );
}

// ── Connection Setup Guide ────────────────────────────────────────────────────
function ConnectionGuide() {
    const [openTab, setOpenTab] = useState('windows');
    const [openStep, setOpenStep] = useState(1);

    const tabs = [
        { id: 'windows', label: 'Windows', icon: Monitor },
        { id: 'wsl', label: 'WSL / Linux', icon: Terminal },
    ];

    const windowsSteps = [
        {
            n: 1,
            title: 'Install WireGuard',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Download and install the official WireGuard client for Windows:</p>
                    <a
                        href="https://www.wireguard.com/install/"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 btn btn-secondary text-sm"
                    >
                        <Download className="h-4 w-4" /> wireguard.com/install
                    </a>
                    <p className="text-xs text-gray-500 mt-1">Run the installer and open the WireGuard app.</p>
                </div>
            ),
        },
        {
            n: 2,
            title: 'Generate your key pair',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Open <strong className="text-white">PowerShell</strong> or <strong className="text-white">Command Prompt</strong> and run:</p>
                    <CodeBlock>{`# Open WireGuard app → click "Add Tunnel" → "Add empty tunnel"
# WireGuard will auto-generate a key pair for you
# Copy the public key shown — you won't need it manually`}</CodeBlock>
                    <p className="text-xs text-gray-500">WireGuard on Windows generates keys automatically when you create a tunnel.</p>
                </div>
            ),
        },
        {
            n: 3,
            title: 'Import the .conf file',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">After downloading your <code className="text-indigo-300">.conf</code> file from above:</p>
                    <ol className="text-sm text-gray-400 space-y-1 list-decimal list-inside">
                        <li>Open the <strong className="text-white">WireGuard</strong> app</li>
                        <li>Click <strong className="text-white">"Import tunnel(s) from file"</strong></li>
                        <li>Select your downloaded <code className="text-indigo-300">&lt;your-vpn-username&gt;.conf</code> file</li>
                        <li>The tunnel will appear in the list</li>
                    </ol>
                    <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-3 mt-2">
                        <p className="text-xs text-blue-300">✓ The .conf file includes your complete configuration with a pre-generated private key — just import and activate.</p>
                    </div>
                </div>
            ),
        },
        {
            n: 4,
            title: 'Connect',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">In the WireGuard app:</p>
                    <ol className="text-sm text-gray-400 space-y-1 list-decimal list-inside">
                        <li>Select the <strong className="text-white">cypher</strong> tunnel</li>
                        <li>Click <strong className="text-white">"Activate"</strong></li>
                        <li>Status changes to <strong className="text-emerald-400">Active</strong></li>
                    </ol>
                    <p className="text-sm text-gray-400 mt-2">Then come back here and click <strong className="text-white">"Log Connection Start"</strong>.</p>
                </div>
            ),
        },
        {
            n: 5,
            title: 'Verify connection',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Open PowerShell and test:</p>
                    <CodeBlock>{`# Ping the VPN gateway (GCP VM internal address)
ping 10.100.0.1

# Check your VPN-assigned IP
ipconfig | findstr 10.100

# Regular internet bypasses the VPN (split-tunnel)
ping 8.8.8.8`}</CodeBlock>
                    <p className="text-xs text-gray-500 mt-1">A reply from 10.100.0.1 confirms you are connected to the Cypher VPN node.</p>
                </div>
            ),
        },
    ];

    const wslSteps = [
        {
            n: 1,
            title: 'Install WireGuard tools',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Open your WSL terminal and run:</p>
                    <CodeBlock>{`sudo apt update
sudo apt install wireguard-tools -y`}</CodeBlock>
                </div>
            ),
        },
        {
            n: 2,
            title: 'Generate your key pair',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Generate a private and public key:</p>
                    <CodeBlock>{`wg genkey | tee privatekey | wg pubkey > publickey

# View your private key (keep secret)
cat privatekey

# View your public key (share with platform)
cat publickey`}</CodeBlock>
                </div>
            ),
        },
        {
            n: 3,
            title: 'Edit the .conf file',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Copy the downloaded config to WireGuard directory:</p>
                    <CodeBlock>{`sudo cp ~/Downloads/cypher_*.conf /etc/wireguard/cypher.conf`}</CodeBlock>
                    <p className="text-sm text-gray-400 mt-2">Replace the private key placeholder:</p>
                    <CodeBlock>{`sudo nano /etc/wireguard/cypher.conf

# Replace this line:
# PrivateKey = <YOUR_PRIVATE_KEY>
# With your actual private key from step 2:
# PrivateKey = <output of: cat privatekey>`}</CodeBlock>
                    <div className="bg-yellow-900/20 border border-yellow-700/30 rounded-lg p-3">
                        <p className="text-xs text-yellow-300">⚠ Make sure the first line is <code>[Interface]</code> with no dash or extra characters before it.</p>
                    </div>
                </div>
            ),
        },
        {
            n: 4,
            title: 'Connect',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Start the VPN tunnel:</p>
                    <CodeBlock>{`sudo wg-quick up cypher`}</CodeBlock>
                    <p className="text-sm text-gray-400 mt-2">Verify it connected:</p>
                    <CodeBlock>{`sudo wg show
# Look for: latest handshake: X seconds ago`}</CodeBlock>
                    <p className="text-sm text-gray-400 mt-2">Then come back here and click <strong className="text-white">"Log Connection Start"</strong>.</p>
                </div>
            ),
        },
        {
            n: 5,
            title: 'Verify connection',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Test the tunnel:</p>
                    <CodeBlock>{`# Should reach the VPN server (0% packet loss)
ping -c 3 10.100.0.1

# Regular internet bypasses VPN (split-tunnel)
ping -c 3 8.8.8.8`}</CodeBlock>
                </div>
            ),
        },
        {
            n: 6,
            title: 'Disconnect when done',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Always log your session on this page first, then:</p>
                    <CodeBlock>{`sudo wg-quick down cypher`}</CodeBlock>
                </div>
            ),
        },
    ];

    const steps = openTab === 'windows' ? windowsSteps : wslSteps;

    return (
        <div className="card border border-slate-800 mt-6">
            <div className="p-5 border-b border-gray-800">
                <div className="flex items-center gap-3 mb-1">
                    <BookOpen className="h-5 w-5 text-indigo-400" />
                    <h2 className="text-sm font-semibold text-white">Connection Setup Guide</h2>
                </div>
                <p className="text-sm text-gray-400">Step-by-step instructions to install WireGuard and connect to the VPN.</p>
            </div>

            {/* OS Tabs */}
            <div className="flex border-b border-gray-800">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => { setOpenTab(tab.id); setOpenStep(1); }}
                        className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors ${
                            openTab === tab.id
                                ? 'text-indigo-400 border-b-2 border-indigo-500 bg-indigo-500/5'
                                : 'text-gray-400 hover:text-gray-300'
                        }`}
                    >
                        <tab.icon className="h-4 w-4" />
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Steps */}
            <div className="p-5 space-y-3">
                {steps.map(step => (
                    <div key={step.n} className="border border-gray-800 rounded-lg overflow-hidden">
                        <button
                            onClick={() => setOpenStep(openStep === step.n ? null : step.n)}
                            className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-900/40 transition-colors"
                        >
                            <div className="flex items-center gap-3">
                                <span className="w-6 h-6 rounded-full bg-indigo-900/50 border border-indigo-700/50 text-indigo-400 text-xs font-bold flex items-center justify-center flex-shrink-0">
                                    {step.n}
                                </span>
                                <span className="text-sm font-medium text-white">{step.title}</span>
                            </div>
                            {openStep === step.n
                                ? <ChevronUp className="h-4 w-4 text-gray-500" />
                                : <ChevronDown className="h-4 w-4 text-gray-500" />
                            }
                        </button>
                        {openStep === step.n && (
                            <div className="px-4 pb-4 pt-1 border-t border-gray-800/50">
                                {step.content}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
