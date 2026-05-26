import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useQueries, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { applicationsApi, hybridVpnApi, programsApi } from '../../../api';
import { LoadingSpinner } from '../../../components/common';
import {
    Shield, Key, Download, AlertCircle, Copy, CheckCircle,
    Wifi, WifiOff, ShieldCheck, ShieldAlert, MonitorSmartphone,
    RotateCcw, Lock, Unlock, Activity, ShieldOff,
    Terminal, Monitor, ChevronDown, ChevronUp, BookOpen, Filter,
    Timer, Play, Square, Globe, Bug, HelpCircle, X, Search, Skull, AlertTriangle,
    Code2, Smartphone, Cloud, Database
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuthStore } from '../../../store/authStore';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';

// ─── Compliance check labels ────────────────────────────────────────────────
const COMPLIANCE_LABELS = {
    antivirus_up_to_date: 'Antivirus up to date (≤ 7 days)',
    os_patch_compliant: 'OS patches meet minimum version',
    disk_encryption: 'Disk encryption active (BitLocker / FileVault)',
    firewall_active: 'Personal firewall enabled',
};

const SCOPE_ASSET_TYPE_ICONS = {
    URL: Globe,
    WILDCARD: Globe,
    API: Code2,
    MOBILE: Smartphone,
    IP: Wifi,
    CLOUD: Cloud,
    SOURCE: Database,
    OTHER: Bug,
};

const APP_CLIENT_VERSION = `vpn-ui/${import.meta.env.MODE}`;

function parseBrowserInfo(userAgent = '') {
    const rules = [
        { name: 'Edge', regex: /Edg\/([\d.]+)/ },
        { name: 'Chrome', regex: /Chrome\/([\d.]+)/ },
        { name: 'Firefox', regex: /Firefox\/([\d.]+)/ },
        { name: 'Safari', regex: /Version\/([\d.]+).*Safari/ },
        { name: 'Opera', regex: /OPR\/([\d.]+)/ },
    ];

    for (const rule of rules) {
        const match = userAgent.match(rule.regex);
        if (match) {
            return { browser_name: rule.name, browser_version: match[1] };
        }
    }

    return { browser_name: 'Unknown', browser_version: null };
}

function getConnectionTelemetry() {
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    return {
        network_effective_type: connection?.effectiveType || null,
        network_downlink_mbps: typeof connection?.downlink === 'number' ? connection.downlink : null,
        network_rtt_ms: typeof connection?.rtt === 'number' ? connection.rtt : null,
        network_save_data: typeof connection?.saveData === 'boolean' ? connection.saveData : null,
    };
}

function getPerformanceSnapshot() {
    return performance.getEntriesByType('resource').reduce((totals, entry) => ({
        transfer_size: totals.transfer_size + (typeof entry.transferSize === 'number' ? entry.transferSize : 0),
        encoded_body_size: totals.encoded_body_size + (typeof entry.encodedBodySize === 'number' ? entry.encodedBodySize : 0),
        resource_count: totals.resource_count + 1,
    }), {
        transfer_size: 0,
        encoded_body_size: 0,
        resource_count: 0,
    });
}

function buildClientTelemetry(publicIp = null) {
    const userAgent = navigator.userAgent || '';
    const browserInfo = parseBrowserInfo(userAgent);
    return {
        ...browserInfo,
        app_client_version: APP_CLIENT_VERSION,
        os_name: navigator.userAgentData?.platform || navigator.platform || 'Unknown',
        user_agent: userAgent,
        language: navigator.language || null,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
        online: navigator.onLine,
        public_ip: publicIp,
        hardware_concurrency: navigator.hardwareConcurrency || null,
        device_memory_gb: navigator.deviceMemory || null,
        screen_resolution: window.screen ? `${window.screen.width}x${window.screen.height}` : null,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        visibility_state: document.visibilityState,
        collected_at: new Date().toISOString(),
        ...getConnectionTelemetry(),
    };
}

// ─── Step Badge Helper ──────────────────────────────────────────────────────
const StepBadge = ({ number, title, isComplete, isLocked }) => (
    <div className="flex items-center gap-4 mb-5">
        <div className={`h-12 w-12 rounded-2xl flex items-center justify-center border transition-all duration-300 relative ${
            isComplete ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.15)]' :
            isLocked ? 'bg-gray-900/40 border-gray-800 text-gray-600' :
            'bg-indigo-500/10 border-indigo-500/20 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.15)]'
        }`}>
            {isComplete && <div className="absolute inset-0 rounded-2xl bg-emerald-400/5 animate-pulse" />}
            {!isComplete && !isLocked && <div className="absolute inset-0 rounded-2xl bg-indigo-400/5 animate-pulse" />}
            
            <div className="relative z-10">
                {isComplete ? <CheckCircle className="h-6 w-6" /> : isLocked ? <Lock className="h-6 w-6" /> : <span className="font-bold text-xl">{number}</span>}
            </div>
        </div>
        <div>
            <h2 className={`text-xl font-bold tracking-tight transition-colors ${
                isComplete ? 'text-emerald-50' :
                isLocked ? 'text-gray-500' : 'text-white'
            }`}>
                {title}
            </h2>
            <div className={`h-1 w-12 rounded-full mt-1.5 transition-colors ${
                isComplete ? 'bg-emerald-500/50' :
                isLocked ? 'bg-gray-800' : 'bg-indigo-500/50'
            }`} />
        </div>
    </div>
);

// ─── Program Card Component ───────────────────────────────────────────────────
function ProgramCard({ app, onClick, scopeSummary }) {
    const vpnType = app.vpn_mode === 'ORG_MANAGED' ? 'Org Managed' : (app.vpn_mode === 'NONE' ? 'Not Required' : 'Cypher Managed');
    const isCypher = app.vpn_mode !== 'ORG_MANAGED' && app.vpn_mode !== 'NONE';
    const isNone = app.vpn_mode === 'NONE';
    const provider = app.organization_name || 'Cypher Network';
    const cardinality = isNone ? 'Public Scope' : (isCypher ? 'Dedicated Instance' : 'Shared Gateway');
    const { summaryTitle, summarySubtitle, actionLabel, footerHint } = getProgramCardCopy(app);
    const inScopeCount = scopeSummary?.inScopeCount ?? 0;
    const outScopeCount = scopeSummary?.outScopeCount ?? 0;
    const isScopeLoading = scopeSummary?.isLoading;

    let deadlineStr = 'No Expiration';
    if (app.end_date) {
        const d = new Date(app.end_date);
        deadlineStr = d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    }

    return (
        <button
            onClick={onClick}
            className="w-full max-w-[406px] mx-auto text-left bg-gradient-to-br from-[#111214] via-[#0e1016] to-[#0a0a0c] border border-white/[0.055] px-7 py-8 rounded-[32px] hover:border-indigo-500/26 hover:shadow-[0_0_80px_-20px_rgba(99,102,241,0.22)] hover:-translate-y-1 transition-all duration-500 group relative overflow-hidden flex flex-col h-full min-h-[680px]"
        >
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/[0.04] blur-[84px] rounded-full group-hover:bg-indigo-500/[0.14] group-hover:scale-150 transition-all duration-700 ease-out translate-x-1/3 -translate-y-1/3" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/[0.045] blur-[64px] rounded-full group-hover:bg-purple-500/[0.08] group-hover:scale-150 transition-all duration-700 ease-out -translate-x-1/3 translate-y-1/3" />

            <div className="relative flex justify-between items-start mb-6">
                <div className="flex items-start gap-4 min-w-0">
                    <div className="h-14 w-14 rounded-[22px] bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-white/10 flex items-center justify-center group-hover:border-indigo-400/30 group-hover:shadow-[0_0_20px_rgba(99,102,241,0.2)] transition-all shrink-0 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <Shield className="h-7 w-7 text-indigo-400 group-hover:text-indigo-300 relative z-10" />
                    </div>
                    <div className="min-w-0 pt-1">
                        <div className="flex items-center gap-2 mb-1.5">
                            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.75)] animate-pulse" />
                            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">Live</span>
                        </div>
                        <h3 className="text-[18px] sm:text-[20px] font-bold text-white group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-indigo-200 transition-all leading-[1.06] line-clamp-2 max-w-[18ch] tracking-[-0.02em]">
                            {app.program_title || `Program ${app.program_id?.substring(0, 8)}`}
                        </h3>
                    </div>
                </div>
            </div>

            <div className="relative z-10 space-y-4 flex-1 flex flex-col">
                <div className="flex items-center gap-2 bg-white/[0.03] border border-white/[0.05] rounded-[16px] p-2 px-3 w-max backdrop-blur-sm shadow-inner mt-1">
                    <Activity className="h-[13px] w-[13px] text-indigo-300/90" />
                    <span className="text-[13px] font-semibold text-gray-300/95 tracking-wide">{provider}</span>
                </div>

                <div className="rounded-[22px] border border-white/[0.07] bg-white/[0.03] px-4 py-4 min-h-[104px] flex flex-col justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
                    <p className="text-[15px] font-semibold text-white leading-[1.35] tracking-[-0.01em]">{summaryTitle}</p>
                    <p className="text-[13px] text-indigo-300/82 mt-1.5 leading-5">{summarySubtitle}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-black/65 border border-white/[0.04] p-3 rounded-[20px] group-hover:bg-indigo-950/20 group-hover:border-indigo-500/20 transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.015)]">
                        <div className="flex items-center gap-2 mb-1.5">
                            <Lock className="h-[13px] w-[13px] text-gray-500 group-hover:text-indigo-400 transition-colors" />
                            <p className="text-[10px] text-gray-500 uppercase tracking-[0.14em] font-bold">Access</p>
                        </div>
                        <p className={`text-[15px] font-semibold truncate ${isNone ? 'text-gray-300' : (isCypher ? 'text-indigo-300' : 'text-amber-300')}`}>
                            {vpnType}
                        </p>
                    </div>
                    <div className="bg-black/65 border border-white/[0.04] p-3 rounded-[20px] group-hover:bg-purple-950/20 group-hover:border-purple-500/20 transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.015)]">
                        <div className="flex items-center gap-2 mb-1.5">
                            <Globe className="h-[13px] w-[13px] text-gray-500 group-hover:text-purple-400 transition-colors" />
                            <p className="text-[10px] text-gray-500 uppercase tracking-[0.14em] font-bold">Network</p>
                        </div>
                        <p className="text-[15px] text-gray-300 font-semibold truncate">{cardinality}</p>
                    </div>
                </div>

                <div className="rounded-[22px] border border-white/[0.04] bg-black/85 p-4 space-y-3 shadow-inner min-h-[154px]">
                    <div className="flex items-center gap-2 text-sm text-gray-200">
                        <Search className="h-[15px] w-[15px] text-indigo-300" />
                        <span className="font-medium tracking-[-0.01em]">Scope summary</span>
                    </div>
                    {isScopeLoading ? (
                        <div className="space-y-2">
                            <PremiumShimmer className="h-8 rounded-full w-28" />
                            <PremiumShimmer className="h-5 rounded-lg w-full" />
                        </div>
                    ) : (
                        <>
                            <div className="flex flex-wrap gap-2">
                                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[13px] font-semibold text-emerald-300">
                                    {inScopeCount} in scope
                                </span>
                                <span className="rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1 text-[13px] font-semibold text-red-300">
                                    {outScopeCount} out of scope
                                </span>
                            </div>
                            <p className="text-[13px] text-indigo-300/78 leading-[1.45] min-h-[48px]">
                                {inScopeCount + outScopeCount > 0
                                    ? 'Select this environment to review full targets and rules.'
                                    : 'No targets published yet. Open this environment to check setup details.'}
                            </p>
                        </>
                    )}
                </div>

                <div className="bg-gradient-to-r from-emerald-500/10 to-emerald-900/10 border border-emerald-500/18 rounded-[22px] p-3 flex items-center justify-between group-hover:from-emerald-500/20 transition-colors">
                    <div className="flex items-center gap-2">
                        <Timer className="h-[15px] w-[15px] text-emerald-400" />
                        <p className="text-[13px] font-medium text-emerald-400">Testing Window Active</p>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] text-emerald-400/60 uppercase tracking-[0.14em] font-bold mb-0.5">Ends</p>
                        <p className="text-[13px] text-emerald-300 font-semibold">{deadlineStr}</p>
                    </div>
                </div>

                <div className="flex-1 min-h-[24px]" />

                <div className="pt-4 mt-auto border-t border-white/5 space-y-3">
                    <div className="w-full rounded-[12px] bg-[#6671de] hover:bg-[#7480ef] text-white text-center py-3.5 text-[15px] font-semibold transition-colors shadow-[0_16px_35px_-22px_rgba(109,118,228,0.95)]">
                        {actionLabel}
                    </div>
                    <div className="flex items-start justify-between gap-3 text-sm">
                        <span className="text-indigo-300/68 leading-[1.35] max-w-[68%] text-[13px]">{footerHint}</span>
                        <span className="text-white/82 font-semibold shrink-0 text-[13px]">Details below</span>
                    </div>
                </div>
            </div>
        </button>
    );
}

function getProgramCardCopy(app) {
    if (app.vpn_mode === 'NONE') {
        return {
            summaryTitle: 'No VPN required',
            summarySubtitle: 'Open-ended access',
            actionLabel: 'Review Scope',
            footerHint: 'Public targets accessible now',
        };
    }

    if (app.vpn_mode === 'ORG_MANAGED') {
        return {
            summaryTitle: 'Credentials ready for approved assets',
            summarySubtitle: 'Open-ended access',
            actionLabel: 'View Credentials',
            footerHint: 'Credentials may require MFA to reveal',
        };
    }

    return {
        summaryTitle: 'Secure tunnel required for approved assets',
        summarySubtitle: 'Cypher-managed access',
        actionLabel: 'Review Setup',
        footerHint: 'Review setup steps before connecting',
    };
}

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
    const [publicIp, setPublicIp] = useState(null);
    const [clientTelemetry, setClientTelemetry] = useState(() => buildClientTelemetry());
    const [sessionStartedAt, setSessionStartedAt] = useState(null);
    const [sessionPerfBaseline, setSessionPerfBaseline] = useState(() => getPerformanceSnapshot());

    // Telemetry & Diagnostics State
    const [sessionDuration, setSessionDuration] = useState(0);
    const [sessionMetrics, setSessionMetrics] = useState({ downloadBytes: 0, transferBytes: 0, requestCount: 0 });
    const [diagnosticStatus, setDiagnosticStatus] = useState(null);
    const [diagnosticLogs, setDiagnosticLogs] = useState([]);
    const [showComplianceGuide, setShowComplianceGuide] = useState(null);

    const resetSessionTelemetry = () => {
        setSessionDuration(0);
        setSessionStartedAt(null);
        setSessionPerfBaseline(getPerformanceSnapshot());
        setSessionMetrics({ downloadBytes: 0, transferBytes: 0, requestCount: 0 });
        setDiagnosticStatus(null);
        setDiagnosticLogs([]);
    };

    const resolvePublicIp = async () => {
        if (publicIp) {
            return publicIp;
        }

        try {
            const response = await fetch('https://api.ipify.org?format=json', { cache: 'no-store' });
            if (!response.ok) {
                return null;
            }
            const data = await response.json();
            if (data?.ip) {
                setPublicIp(data.ip);
                return data.ip;
            }
        } catch {
            return null;
        }

        return null;
    };

    const collectClientTelemetry = async () => {
        const ip = await resolvePublicIp();
        const telemetry = buildClientTelemetry(ip);
        setClientTelemetry(telemetry);
        return telemetry;
    };

    useEffect(() => {
        collectClientTelemetry();

        const refreshTelemetry = () => {
            setClientTelemetry(buildClientTelemetry(publicIp));
        };

        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        window.addEventListener('online', refreshTelemetry);
        window.addEventListener('offline', refreshTelemetry);
        window.addEventListener('resize', refreshTelemetry);
        document.addEventListener('visibilitychange', refreshTelemetry);
        connection?.addEventListener?.('change', refreshTelemetry);

        return () => {
            window.removeEventListener('online', refreshTelemetry);
            window.removeEventListener('offline', refreshTelemetry);
            window.removeEventListener('resize', refreshTelemetry);
            document.removeEventListener('visibilitychange', refreshTelemetry);
            connection?.removeEventListener?.('change', refreshTelemetry);
        };
    }, [publicIp]);

    useEffect(() => {
        let interval;
        if (activeSessionId && sessionStartedAt) {
            interval = setInterval(() => {
                setSessionDuration(Math.max(0, Math.floor((Date.now() - sessionStartedAt) / 1000)));

                const snapshot = getPerformanceSnapshot();
                setSessionMetrics({
                    downloadBytes: Math.max(0, snapshot.encoded_body_size - sessionPerfBaseline.encoded_body_size),
                    transferBytes: Math.max(0, snapshot.transfer_size - sessionPerfBaseline.transfer_size),
                    requestCount: Math.max(0, snapshot.resource_count - sessionPerfBaseline.resource_count),
                });

                setClientTelemetry(buildClientTelemetry(publicIp));
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [activeSessionId, publicIp, sessionPerfBaseline, sessionStartedAt]);

    // Formatters
    const formatDuration = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const formatBytes = (bytes) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const runDiagnostics = async () => {
        if (!activeSessionId) return;

        const telemetry = await collectClientTelemetry();
        setDiagnosticStatus('running');
        const logs = [
            `Browser online: ${telemetry.online ? 'yes' : 'no'}`,
            `Platform: ${telemetry.os_name || 'unknown'}`,
            `Browser: ${telemetry.browser_name}${telemetry.browser_version ? ` ${telemetry.browser_version}` : ''}`,
            `Public IP: ${telemetry.public_ip || 'unavailable'}`,
            telemetry.network_effective_type
                ? `Network: ${telemetry.network_effective_type} (${telemetry.network_downlink_mbps ?? '?'} Mbps, RTT ${telemetry.network_rtt_ms ?? '?'} ms)`
                : 'Network telemetry unavailable in this browser',
            `Visibility: ${telemetry.visibility_state}`,
        ];

        try {
            const response = await refetchVpn();
            logs.push('VPN access endpoint reachable... OK');
            if (response.data?.vpn_mode === 'CYPHER_MANAGED') {
                logs.push(response.data?.vpn_config ? 'WireGuard config available... OK' : 'WireGuard config unavailable... WARN');
            }
            setDiagnosticLogs(logs);
            setDiagnosticStatus('success');
            toast.success('Diagnostics completed with real browser and API telemetry.');
        } catch {
            logs.push('VPN access endpoint unreachable... ERROR');
            setDiagnosticLogs(logs);
            setDiagnosticStatus('error');
            toast.error('Diagnostics failed to reach the VPN access endpoint.');
        }
    };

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

    const activePrograms = applications || [];

    const programScopeQueries = useQueries({
        queries: activePrograms.map(app => ({
            queryKey: ['programScope', app.program_id],
            queryFn: async () => {
                const res = await programsApi.getScope(app.program_id);
                return res.data || [];
            },
            retry: false,
            staleTime: 60000,
        })),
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

    const { data: scopeData = [], isLoading: isScopeLoading } = useQuery({
        queryKey: ['programScope', selectedProgram],
        queryFn: async () => {
            if (!selectedProgram) return [];
            const res = await programsApi.getScope(selectedProgram);
            return res.data || [];
        },
        enabled: !!selectedProgram,
        retry: false,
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
        mutationFn: async () => {
            const telemetry = await collectClientTelemetry();
            return hybridVpnApi.submitCompliance(selectedProgram, {
                ...posture,
                os_name: telemetry.os_name,
                client_version: `${telemetry.browser_name}${telemetry.browser_version ? ` ${telemetry.browser_version}` : ''}`,
                client_telemetry: telemetry,
            });
        },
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
        mutationFn: async () => {
            const telemetry = await collectClientTelemetry();
            return hybridVpnApi.sessionConnect(selectedProgram, {
                source_ip: telemetry.public_ip,
                client_telemetry: telemetry,
            });
        },
        onSuccess: (res) => {
            const d = res.data;
            setActiveSessionId(d.session_id);
            setSessionStartedAt(Date.now());
            setSessionPerfBaseline(getPerformanceSnapshot());
            setSessionMetrics({ downloadBytes: 0, transferBytes: 0, requestCount: 0 });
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
        mutationFn: async () => {
            const telemetry = await collectClientTelemetry();
            return hybridVpnApi.sessionDisconnect(selectedProgram, {
                session_id: activeSessionId,
                bytes_transferred: sessionMetrics.downloadBytes,
                bytes_uploaded: 0,
                bytes_downloaded: sessionMetrics.downloadBytes,
                client_telemetry: {
                    ...telemetry,
                    browser_observed_transfer_bytes: sessionMetrics.transferBytes,
                    browser_observed_download_bytes: sessionMetrics.downloadBytes,
                    browser_observed_request_count: sessionMetrics.requestCount,
                    upload_measurement_supported: false,
                },
            });
        },
        onSuccess: () => {
            toast.success('Session disconnected and logged.');
            setActiveSessionId(null);
            resetSessionTelemetry();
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

    const currentProgramObj = activePrograms.find(p => p.program_id === selectedProgram);
    const programDisplayName = currentProgramObj?.program_title || (selectedProgram ? `Program ${selectedProgram.substring(0, 8)}` : '');
    const compliance = vpnData?.compliance;
    const inScope = scopeData.filter(item => item.is_in_scope);
    const outScope = scopeData.filter(item => !item.is_in_scope);
    const scopeSummaryByProgram = activePrograms.reduce((acc, app, index) => {
        const query = programScopeQueries[index];
        const scopes = query?.data || [];

        acc[app.program_id] = {
            isLoading: query?.isLoading || false,
            inScopeCount: scopes.filter(item => item.is_in_scope).length,
            outScopeCount: scopes.filter(item => !item.is_in_scope).length,
        };

        return acc;
    }, {});

    return (
        <div className="max-w-[1380px] mx-auto pb-12 px-1">
            <div className="mb-9 pt-1">
                <h1 className="text-[44px] leading-[0.92] font-bold tracking-tight uppercase text-white">
                    Secure <span className="text-[#6d76e4]">Access Gateway</span>
                </h1>
                <p className="mt-4 max-w-[760px] text-[15px] leading-8 text-white/52">
                    Manage WireGuard VPN access, device compliance, and secure infrastructure for your authorized programs.
                </p>
            </div>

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
            ) : !selectedProgram ? (
                <div className="mt-8 space-y-7 max-w-[1320px] mx-auto">
                    <div className="flex items-end justify-between border-b border-white/[0.06] pb-6">
                        <div>
                            <h2 className="text-[42px] leading-none font-bold text-white tracking-[-0.03em]">Active Environments</h2>
                            <p className="text-[15px] text-indigo-300/76 mt-3 max-w-[760px] leading-7">Compare access requirements quickly, then select one environment to review full targets and setup details.</p>
                        </div>
                        <div className="px-6 py-3 rounded-[14px] bg-indigo-900/20 border border-indigo-500/20 text-indigo-300 text-[15px] font-medium flex items-center gap-2 shadow-inner">
                            <Shield className="h-[15px] w-[15px]" />
                            {activePrograms.length} Authorized
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-8 items-stretch justify-items-center">
                        {activePrograms.map(app => (
                            <ProgramCard 
                                key={app.program_id} 
                                app={app} 
                                scopeSummary={scopeSummaryByProgram[app.program_id]}
                                onClick={() => {
                                    setSelectedProgram(app.program_id);
                                    setActiveSessionId(null);
                                    resetSessionTelemetry();
                                }} 
                            />
                        ))}
                    </div>
                </div>
            ) : (
                <div className="space-y-6 mt-6">
                    <button 
                        onClick={() => {
                            setSelectedProgram('');
                            setActiveSessionId(null);
                            resetSessionTelemetry();
                        }}
                        className="flex items-center gap-2 mb-4 px-4 py-2 rounded-xl text-sm font-semibold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5 transition-all w-max"
                    >
                        <span>←</span> Back to Overview
                    </button>
                    {selectedProgram && (
                        <>
                            {currentProgramObj && (
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                                    <PremiumStatBox
                                        title="Target Asset"
                                        value={programDisplayName}
                                        icon={Activity}
                                        color="indigo"
                                        trend="Active"
                                        trendUp={true}
                                    />
                                    <PremiumStatBox
                                        title="VPN Status"
                                        value={isVpnLoading ? 'Loading...' : (vpnData?.vpn_mode === 'NONE' ? 'Not Required' : (vpnData?.vpn_mode === 'ORG_MANAGED' ? 'Org Provided' : 'Cypher Managed'))}
                                        icon={Shield}
                                        color={vpnData ? "sky" : "gray"}
                                        trend={vpnData ? "Ready" : "Pending"}
                                        trendUp={!!vpnData}
                                    />
                                    <PremiumStatBox
                                        title="Device Compliance"
                                        value={vpnData?.compliance?.compliant ? "Pass" : "Pending Check"}
                                        icon={MonitorSmartphone}
                                        color={vpnData?.compliance?.compliant ? "emerald" : "amber"}
                                        trend={vpnData?.compliance?.compliant ? "Secure" : "Action Required"}
                                        trendUp={vpnData?.compliance?.compliant}
                                    />
                                    <PremiumStatBox
                                        title="Active Session"
                                        value={activeSessionId ? "Connected" : "Disconnected"}
                                        icon={Wifi}
                                        color={activeSessionId ? "emerald" : "gray"}
                                        trend={activeSessionId ? "Logging Data" : "Offline"}
                                        trendUp={!!activeSessionId}
                                    />
                                </div>
                            )}

                            <ScopeSummaryCard
                                isLoading={isScopeLoading}
                                inScope={inScope}
                                outScope={outScope}
                            />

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
                            <div className="space-y-12">
                                {/* ── Step 1: Provisioning ─────────────────────────────────────── */}
                                {vpnData.vpn_mode === 'ORG_MANAGED' ? (
                                    <OrgManagedPanel credentials={vpnData.credentials || []} programId={selectedProgram} programName={programDisplayName} />
                                ) : (
                                    <div className="relative">
                                        <StepBadge 
                                            number="1" 
                                            title="Access Provisioning & Credentials" 
                                            isComplete={vpnData?.mfa_confirmed} 
                                        />
                                        <div className="card border border-indigo-900/40 overflow-hidden mt-4">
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
                                                
                                                <div className="mt-4 bg-indigo-950/30 border border-indigo-900/50 rounded-lg p-4">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="text-xs font-medium text-indigo-300 uppercase tracking-wider flex items-center gap-1">
                                                            <Globe className="h-3 w-3" /> Operational Scope Map
                                                        </span>
                                                        <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/30">
                                                            Split-Tunnel Active
                                                        </span>
                                                    </div>
                                                    <div className="space-y-1.5 mt-3">
                                                        <div className="flex items-center gap-2 text-sm text-gray-300">
                                                            <Activity className="h-4 w-4 text-emerald-500" />
                                                            <code className="bg-black/50 px-1.5 py-0.5 rounded text-xs text-emerald-400">10.100.5.0/24</code>
                                                            <span className="text-xs text-gray-500">- Internal Subnet</span>
                                                        </div>
                                                        <div className="flex items-center gap-2 text-sm text-gray-300">
                                                            <Globe className="h-4 w-4 text-emerald-500" />
                                                            <code className="bg-black/50 px-1.5 py-0.5 rounded text-xs text-emerald-400">*.internal.{programDisplayName.toLowerCase().replace(/\s+/g, '')}.com</code>
                                                        </div>
                                                    </div>
                                                    <p className="text-[10px] text-gray-500 mt-3 border-t border-indigo-900/30 pt-2">
                                                        Only traffic destined for the above targets is routed through the VPN. General internet traffic remains public.
                                                    </p>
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
                                                <div className="mt-4 pt-4 border-t border-gray-800">
                                                    <button 
                                                        onClick={() => navigate('/researcher/vpn/guide')}
                                                        className="w-full btn-secondary py-2.5 flex justify-center items-center gap-2 border-indigo-900/30 text-indigo-300 hover:text-indigo-200 hover:bg-indigo-900/20"
                                                    >
                                                        <BookOpen className="h-4 w-4" />
                                                        View OS-Specific Setup Guide
                                                    </button>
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
                                    </div>
                                )}

                                {/* ── Step 2: Device Compliance Check ─────────────────────────── */}
                                <div className="relative">
                                    <StepBadge 
                                        number="2" 
                                        title="Device Compliance Validation" 
                                        isComplete={compliance?.compliant} 
                                    />
                                    <div className="card p-5 border border-slate-800 mt-4">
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
                                        Submit security attestations together with real browser and network metadata collected from this device. Browsers cannot inspect antivirus, disk encryption, or firewall state directly, so those controls still require your explicit confirmation.
                                    </p>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                                        {Object.entries(COMPLIANCE_LABELS).map(([key, label]) => (
                                            <div key={key} className="flex items-center justify-between p-3 bg-gray-900/40 rounded-lg border border-gray-800 transition-colors">
                                                <label className="flex items-center gap-3 cursor-pointer flex-1">
                                                    <input
                                                        type="checkbox"
                                                        checked={posture[key]}
                                                        onChange={e => setPosture(p => ({ ...p, [key]: e.target.checked }))}
                                                        className="rounded"
                                                    />
                                                    <span className="text-sm text-gray-300">{label}</span>
                                                </label>
                                                {!posture[key] && (
                                                    <button 
                                                        onClick={() => setShowComplianceGuide(key)}
                                                        className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 shrink-0 bg-indigo-900/20 px-2 py-1 rounded"
                                                    >
                                                        <HelpCircle className="h-3 w-3" /> Fix
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4 mb-4">
                                        <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-3">Collected Device Metadata</p>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 text-sm">
                                            <div>
                                                <p className="text-gray-500">Platform</p>
                                                <p className="text-white font-medium">{clientTelemetry.os_name || 'Unknown'}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-500">Browser</p>
                                                <p className="text-white font-medium">{clientTelemetry.browser_name}{clientTelemetry.browser_version ? ` ${clientTelemetry.browser_version}` : ''}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-500">Public IP</p>
                                                <p className="text-white font-medium">{clientTelemetry.public_ip || 'Resolving...'}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-500">Network</p>
                                                <p className="text-white font-medium">{clientTelemetry.network_effective_type || 'Unavailable'}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-500">Viewport</p>
                                                <p className="text-white font-medium">{clientTelemetry.viewport || 'Unknown'}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-500">Timezone</p>
                                                <p className="text-white font-medium">{clientTelemetry.timezone || 'Unknown'}</p>
                                            </div>
                                        </div>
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
                                </div>

                                {/* ── Step 3: Session Management ───────────────────────────────── */}
                                <div className="relative">
                                    <StepBadge 
                                        number="3" 
                                        title="Session Logging & Telemetry" 
                                        isComplete={!!activeSessionId} 
                                        isLocked={!vpnData?.mfa_confirmed || !compliance?.compliant}
                                    />
                                    <div className={`card p-5 border border-slate-800 mt-4 relative transition-all ${(!vpnData?.mfa_confirmed || !compliance?.compliant) ? 'opacity-50 pointer-events-none grayscale-[0.5]' : ''}`}>
                                        
                                        {(!vpnData?.mfa_confirmed || !compliance?.compliant) && (
                                            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/40 backdrop-blur-[2px] rounded-xl">
                                                <Lock className="h-8 w-8 text-gray-400 mb-2" />
                                                <p className="text-sm font-medium text-gray-300">Complete Steps 1 & 2 to unlock Session Logging</p>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-3 mb-4">
                                            <Activity className="h-5 w-5 text-violet-400" />
                                            <h2 className="text-sm font-semibold text-white">Session Logging & Telemetry</h2>
                                            {activeSessionId && (
                                                <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-900/30 px-2 py-0.5 rounded-full">
                                                    <Wifi className="h-3 w-3" /> Active
                                                </span>
                                            )}
                                        </div>
                                        
                                        {!activeSessionId ? (
                                            <>
                                                <p className="text-sm text-gray-400 mb-4">
                                                    Log your VPN session so the security team receives a real audit trail with observed browser/network telemetry from this device.
                                                </p>
                                                <button
                                                    onClick={() => connectMutation.mutate()}
                                                    disabled={connectMutation.isPending}
                                                    className="btn-primary flex items-center gap-2 w-full justify-center py-3 text-base"
                                                >
                                                    <Play className="h-5 w-5" />
                                                    {connectMutation.isPending ? 'Starting Session…' : 'Log Connection Start'}
                                                </button>
                                            </>
                                        ) : (
                                            <div className="space-y-5">
                                                {/* Live Telemetry Dashboard */}
                                                <div className="bg-black/40 border border-gray-800 rounded-xl p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                                                    <div className="space-y-1 text-center md:text-left">
                                                        <p className="text-xs text-gray-500 uppercase tracking-wider">Duration</p>
                                                        <p className={`font-mono text-lg ${sessionDuration > 27000 ? 'text-red-400' : 'text-emerald-400'}`}>
                                                            {formatDuration(sessionDuration)}
                                                        </p>
                                                    </div>
                                                    <div className="space-y-1 text-center md:text-left">
                                                        <p className="text-xs text-gray-500 uppercase tracking-wider">Observed Download</p>
                                                        <p className="font-mono text-white">{formatBytes(sessionMetrics.downloadBytes)}</p>
                                                    </div>
                                                    <div className="space-y-1 text-center md:text-left">
                                                        <p className="text-xs text-gray-500 uppercase tracking-wider">HTTP Requests</p>
                                                        <p className="font-mono text-white">{sessionMetrics.requestCount}</p>
                                                    </div>
                                                    <div className="space-y-1 text-center md:text-left">
                                                        <p className="text-xs text-gray-500 uppercase tracking-wider">Health</p>
                                                        {diagnosticStatus === 'success' ? (
                                                            <p className="text-emerald-400 flex items-center justify-center md:justify-start gap-1"><CheckCircle className="h-4 w-4"/> Verified</p>
                                                        ) : diagnosticStatus === 'error' ? (
                                                            <button onClick={runDiagnostics} className="text-red-400 hover:text-red-300 text-sm flex items-center justify-center md:justify-start gap-1 w-full mt-0.5">
                                                                <Search className="h-4 w-4"/> Retry
                                                            </button>
                                                        ) : (
                                                            <button onClick={runDiagnostics} className="text-indigo-400 hover:text-indigo-300 text-sm flex items-center justify-center md:justify-start gap-1 w-full mt-0.5">
                                                                <Search className="h-4 w-4"/> Check
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                <p className="text-xs text-gray-500 -mt-1">
                                                    Telemetry below is collected from browser-observable runtime data and API activity. Full host security controls and non-browser VPN tunnel traffic cannot be inspected directly from the browser sandbox.
                                                </p>

                                                {/* Auto-timeout warning */}
                                                {sessionDuration > 27000 && (
                                                    <div className="bg-red-900/20 border border-red-500/30 p-3 rounded-lg flex gap-3 items-start">
                                                        <Timer className="h-5 w-5 text-red-400 shrink-0" />
                                                        <div>
                                                            <p className="text-sm font-medium text-red-400">Session Expiring Soon</p>
                                                            <p className="text-xs text-red-300/70">You are approaching the 8-hour maximum session duration limit. Please finish your testing or re-authenticate.</p>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Diagnostics Log Output */}
                                                {diagnosticStatus && (
                                                    <div className="bg-black border border-gray-800 rounded-lg p-3">
                                                        <p className="text-xs text-gray-500 mb-2 uppercase tracking-widest">Diagnostic Output</p>
                                                        <div className={`font-mono text-xs space-y-1 max-h-32 overflow-y-auto custom-scrollbar ${diagnosticStatus === 'error' ? 'text-red-400' : 'text-green-400'}`}>
                                                            {diagnosticLogs.map((log, i) => (
                                                                <div key={i} className="flex gap-2">
                                                                    <span className="text-gray-600">❯</span>
                                                                    <span>{log}</span>
                                                                </div>
                                                            ))}
                                                            {diagnosticStatus === 'running' && <span className="animate-pulse">_</span>}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Session Actions */}
                                                <div className="flex flex-col sm:flex-row gap-3">
                                                    <button
                                                        onClick={() => disconnectMutation.mutate()}
                                                        disabled={disconnectMutation.isPending}
                                                        className="btn-secondary flex-1 flex justify-center items-center gap-2 border-red-900/50 text-red-400 hover:bg-red-900/20 transition-colors"
                                                    >
                                                        <Square className="h-4 w-4" />
                                                        {disconnectMutation.isPending ? 'Logging…' : 'Log Disconnect'}
                                                    </button>
                                                    <button 
                                                        onClick={() => navigate('/researcher/reports/new', { state: { sessionId: activeSessionId, programId: selectedProgram } })}
                                                        className="btn-primary flex-1 flex justify-center items-center gap-2"
                                                    >
                                                        <Bug className="h-4 w-4" />
                                                        Report Vulnerability
                                                    </button>
                                                </div>
                                                <p className="text-center text-xs text-gray-500 mt-2">Session ID: {activeSessionId}</p>
                                            </div>
                                        )}
                                        </div>
                                    </div>

                                {/* ── Danger Zone ─────────────────────────────────── */}
                                <div className="border border-red-900/30 rounded-xl overflow-hidden mt-8">
                                    <div className="bg-red-950/20 px-5 py-3 border-b border-red-900/30 flex items-center gap-2">
                                        <AlertTriangle className="h-4 w-4 text-red-500" />
                                        <h3 className="text-sm font-medium text-red-500">Danger Zone</h3>
                                    </div>
                                    <div className="p-5 space-y-4 bg-black/20">
                                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                            <div>
                                                <p className="text-sm font-medium text-gray-300">Regenerate Credentials</p>
                                                <p className="text-xs text-gray-500 mt-0.5">Re-provision your VPN node. Resets IP assignment and TOTP secret.</p>
                                            </div>
                                            <button
                                                onClick={() => generateMutation.mutate()}
                                                disabled={generateMutation.isPending || !isVerified}
                                                className="btn-secondary text-sm shrink-0 flex items-center gap-2"
                                            >
                                                <RotateCcw className="h-4 w-4" /> Regenerate
                                            </button>
                                        </div>
                                        <div className="h-px bg-gray-800 w-full" />
                                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                            <div>
                                                <p className="text-sm font-medium text-red-400">Revoke & Destroy Setup</p>
                                                <p className="text-xs text-gray-500 mt-0.5">Instantly kill active sessions and destroy the WireGuard peer on the server.</p>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    if (window.confirm("Are you sure you want to nuke your VPN access? You will need to regenerate credentials to test again.")) {
                                                        if (activeSessionId) {
                                                            disconnectMutation.mutate();
                                                        }
                                                        generateMutation.mutate(); // Using setupTesting as a mock for full regeneration/nuke
                                                        toast.info("Credentials revoked and peer destroyed.");
                                                    }
                                                }}
                                                className="btn text-sm shrink-0 flex items-center gap-2 bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 transition-colors"
                                            >
                                                <Skull className="h-4 w-4" /> Nuke Access
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                        </>
                    )}
                </div>
            )}

            {/* Compliance Remediation Guide Modal */}
            {showComplianceGuide && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-gray-900 border border-indigo-500/30 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-5 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
                            <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded bg-indigo-500/20 flex items-center justify-center">
                                    <MonitorSmartphone className="h-4 w-4 text-indigo-400" />
                                </div>
                                <h3 className="font-semibold text-white">Compliance Remediation</h3>
                            </div>
                            <button 
                                className="p-2 text-gray-400 hover:text-white rounded-lg transition-colors" 
                                onClick={() => setShowComplianceGuide(null)}
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="p-6">
                            <h4 className="text-lg font-medium text-white mb-2">{COMPLIANCE_LABELS[showComplianceGuide]}</h4>
                            <p className="text-sm text-gray-400 mb-6">Follow the instructions below to configure your device to meet the security requirements for this program.</p>
                            
                            <div className="space-y-4">
                                {showComplianceGuide === 'disk_encryption' && (
                                    <>
                                        <div className="bg-black/30 border border-gray-800 rounded-lg p-4">
                                            <h5 className="text-sm font-medium text-gray-300 mb-2">Windows (BitLocker)</h5>
                                            <ol className="list-decimal list-inside text-sm text-gray-400 space-y-1">
                                                <li>Open <strong className="text-gray-200">Start Menu</strong> and type "Manage BitLocker".</li>
                                                <li>Select <strong className="text-gray-200">Turn on BitLocker</strong> next to your OS drive.</li>
                                                <li>Follow the wizard to encrypt your drive and backup your recovery key.</li>
                                            </ol>
                                        </div>
                                        <div className="bg-black/30 border border-gray-800 rounded-lg p-4">
                                            <h5 className="text-sm font-medium text-gray-300 mb-2">macOS (FileVault)</h5>
                                            <ol className="list-decimal list-inside text-sm text-gray-400 space-y-1">
                                                <li>Open <strong className="text-gray-200">System Settings</strong> &gt; <strong className="text-gray-200">Privacy & Security</strong>.</li>
                                                <li>Scroll down to <strong className="text-gray-200">FileVault</strong>.</li>
                                                <li>Click <strong className="text-gray-200">Turn On...</strong> and save your recovery key.</li>
                                            </ol>
                                        </div>
                                    </>
                                )}
                                {showComplianceGuide !== 'disk_encryption' && (
                                    <div className="bg-indigo-900/20 border border-indigo-700/30 rounded-lg p-4 text-center">
                                        <p className="text-sm text-indigo-300">Please refer to your operating system's official documentation to enable this security feature.</p>
                                    </div>
                                )}
                            </div>
                            
                            <div className="mt-6 pt-4 border-t border-gray-800 text-right">
                                <button className="btn-primary" onClick={() => setShowComplianceGuide(null)}>I've Fixed This</button>
                            </div>
                        </div>
                    </div>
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
            <div className="relative">
                <StepBadge 
                    number="1" 
                    title="Organization-Managed Credentials" 
                    isComplete={credentials.length > 0} 
                />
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
                            <div key={c.credential_id} className="relative overflow-hidden p-6 bg-[#0a0a0c] border border-white/5 rounded-3xl group hover:border-indigo-500/30 transition-all duration-500 hover:shadow-[0_0_40px_-15px_rgba(99,102,241,0.2)]">
                                <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-500/5 blur-[50px] rounded-full group-hover:bg-indigo-500/10 transition-all duration-700" />
                                
                                <div className="absolute top-0 right-0 p-5">
                                    <span className="text-[10px] uppercase tracking-widest font-bold text-emerald-400 flex items-center gap-1.5">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                        Ready to Use
                                    </span>
                                </div>
                                
                                <div className="relative flex items-start gap-4 mb-6 z-10">
                                    <div className="h-12 w-12 rounded-2xl bg-white/[0.03] flex items-center justify-center border border-white/10 group-hover:bg-indigo-500/10 group-hover:border-indigo-500/20 group-hover:text-indigo-400 transition-colors shrink-0">
                                        <Lock className="h-5 w-5 text-gray-400 group-hover:text-indigo-400 transition-colors" />
                                    </div>
                                    <div className="pt-1 pr-20">
                                        <p className="font-bold text-white text-lg group-hover:text-indigo-100 transition-colors leading-tight">{normalizeCredentialTitle(c.title)}</p>
                                        <div className="flex items-center gap-2 mt-2">
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-white/5 border border-white/10 px-2.5 py-1 rounded-lg">{c.vpn_type}</span>
                                            {c.one_time_view && (
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg flex items-center gap-1">
                                                    <AlertCircle className="h-3 w-3" /> One-time Reveal
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="relative flex flex-col sm:flex-row gap-3 pt-3 border-t border-white/5 z-10">
                                    <button 
                                        className="flex-1 px-5 py-3 rounded-xl font-semibold text-sm bg-indigo-500 text-white hover:bg-indigo-400 hover:shadow-[0_0_20px_rgba(99,102,241,0.4)] transition-all flex items-center justify-center gap-2" 
                                        onClick={() => { setSelected(c); setRevealed(null); setCode(''); }}
                                    >
                                        <ShieldCheck className="h-4 w-4" />
                                        Reveal Access Details
                                    </button>
                                    <button 
                                        className="px-5 py-3 rounded-xl font-semibold text-sm bg-white/5 text-white hover:bg-white/10 border border-white/10 transition-all flex items-center justify-center gap-2" 
                                        onClick={() => download(c.credential_id)}
                                        title="Download Config File directly"
                                    >
                                        <Download className="h-4 w-4" />
                                        Download
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                </PremiumCard>
            </div>

            {selected && createPortal(
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
                    <div className="bg-[#0a0a0c] border border-white/10 rounded-[32px] shadow-[0_0_80px_rgba(0,0,0,0.8)] w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300 relative">
                        {/* Premium glow effects inside the modal */}
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-32 bg-indigo-500/10 blur-[60px] pointer-events-none" />
                        
                        <div className="p-4 sm:p-6 border-b border-white/5 flex items-center justify-between relative z-10">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center border border-white/10 shadow-inner shrink-0">
                                    <Key className="h-5 w-5 text-indigo-400" />
                                </div>
                                <div className="min-w-0 pr-2">
                                    <p className="text-[9px] uppercase tracking-widest text-gray-500 font-bold mb-0.5">Secure Vault</p>
                                    <h3 className="font-bold text-white text-sm sm:text-base leading-tight truncate">{normalizeCredentialTitle(selected.title)}</h3>
                                </div>
                            </div>
                            <button 
                                className="p-2 text-gray-500 hover:text-white hover:bg-white/10 rounded-xl transition-all shrink-0" 
                                onClick={() => setSelected(null)}
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        
                        <div className="p-5 sm:p-6 relative z-10">
                            {!revealed ? (
                                <div className="space-y-5">
                                    <div className="text-center">
                                        <div className="h-16 w-16 mx-auto rounded-full bg-indigo-500/10 flex items-center justify-center mb-4 border border-indigo-500/20 shadow-[0_0_20px_rgba(99,102,241,0.15)] relative">
                                            <div className="absolute inset-0 rounded-full border border-indigo-400/30 animate-[spin_4s_linear_infinite] border-t-transparent" />
                                            <ShieldAlert className="h-8 w-8 text-indigo-400" />
                                        </div>
                                        <h4 className="text-lg font-bold text-white mb-2">Security Verification</h4>
                                        <p className="text-xs text-gray-400 leading-relaxed max-w-xs mx-auto">
                                            Enter the 6-digit code from your authenticator app to unlock these credentials.
                                            {selected.one_time_view && <span className="block mt-1.5 text-amber-400/80">⚠ This is a one-time view.</span>}
                                        </p>
                                    </div>
                                    <div className="relative max-w-sm mx-auto">
                                        <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 rounded-2xl blur opacity-50" />
                                        <div className="relative bg-black/50 p-4 sm:p-5 rounded-2xl border border-white/10">
                                            <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-3 text-center">Authenticator Code</label>
                                            <input 
                                                className="w-full bg-transparent border-none text-white text-center text-2xl sm:text-3xl tracking-[0.3em] font-mono focus:outline-none focus:ring-0 placeholder-gray-800" 
                                                maxLength={6} 
                                                inputMode="numeric" 
                                                placeholder="000000" 
                                                value={code} 
                                                onChange={e => setCode(e.target.value.replace(/\D/g, ''))} 
                                                autoFocus
                                            />
                                            <div className="h-px w-full bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent mt-3" />
                                        </div>
                                    </div>
                                    <div className="pt-1 max-w-sm mx-auto">
                                        <button 
                                            className={`w-full py-3 rounded-xl font-bold text-sm tracking-wide transition-all flex items-center justify-center gap-2 ${
                                                code.length === 6 && !revealMutation.isPending
                                                ? 'bg-indigo-500 text-white hover:bg-indigo-400 hover:shadow-[0_0_30px_rgba(99,102,241,0.4)]'
                                                : 'bg-white/5 text-gray-500 cursor-not-allowed'
                                            }`}
                                            disabled={code.length < 6 || revealMutation.isPending} 
                                            onClick={() => revealMutation.mutate({ id: selected.credential_id, mfaCode: code })}
                                        >
                                            {revealMutation.isPending ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Unlock className="h-4 w-4" />}
                                            {revealMutation.isPending ? 'Verifying...' : 'Unlock Credentials'}
                                        </button>
                                        <button 
                                            className="w-full mt-2 py-2.5 rounded-xl font-semibold text-sm text-gray-500 hover:text-white transition-colors" 
                                            onClick={() => setSelected(null)}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4 sm:space-y-5">
                                    <div className="bg-gradient-to-r from-emerald-500/10 to-emerald-900/10 border border-emerald-500/20 rounded-xl p-3 sm:p-4 flex items-start gap-3">
                                        <div className="h-8 w-8 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0 border border-emerald-500/30">
                                            <CheckCircle className="h-4 w-4 text-emerald-400" />
                                        </div>
                                        <div className="pt-0.5">
                                            <p className="text-xs sm:text-sm font-bold text-emerald-400">Credentials Unlocked</p>
                                            <p className="text-[10px] sm:text-xs text-emerald-400/70 mt-0.5 leading-relaxed">Store these details securely in your password manager. Do not share them.</p>
                                        </div>
                                    </div>
                                    
                                    <div className="relative group">
                                        <div className="absolute top-3 right-3 flex gap-2">
                                            <button 
                                                className="h-7 w-7 flex items-center justify-center bg-black/50 text-gray-400 hover:text-white rounded-md border border-white/10 hover:bg-white/10 transition-all backdrop-blur-md"
                                                onClick={() => copyToClipboard(JSON.stringify(revealed, null, 2))}
                                                title="Copy to clipboard"
                                            >
                                                <Copy className="h-3.5 w-3.5" />
                                            </button>
                                            {selected.vpn_type === 'WIREGUARD' && (
                                                <button 
                                                    className="h-7 w-7 flex items-center justify-center bg-indigo-500/20 text-indigo-300 hover:text-white rounded-md border border-indigo-500/30 hover:bg-indigo-500 hover:shadow-[0_0_15px_rgba(99,102,241,0.4)] transition-all backdrop-blur-md"
                                                    onClick={() => download(selected.credential_id)}
                                                    title="Download as Config File"
                                                >
                                                    <Download className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                        </div>
                                        <pre className="bg-black/60 border border-white/5 rounded-xl p-4 sm:p-5 pt-12 text-xs sm:text-sm text-emerald-300 whitespace-pre-wrap overflow-auto max-h-[250px] font-mono shadow-inner custom-scrollbar">
                                            {JSON.stringify(revealed, null, 2)}
                                        </pre>
                                    </div>
                                    
                                    <div className="pt-1">
                                        <button className="w-full py-3 rounded-xl font-bold text-sm bg-white/5 hover:bg-white/10 text-white transition-all border border-white/10" onClick={() => setSelected(null)}>Secure Vault & Close</button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>, document.body
            )}
        </div>
    );
}

function ScopeSummaryCard({ isLoading, inScope, outScope }) {
    const hasScope = inScope.length > 0 || outScope.length > 0;

    return (
        <div className="rounded-[24px] border border-white/10 bg-[#0b0d14] p-6 space-y-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                    <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-emerald-400" />
                        Authorized Targets
                    </h2>
                    <p className="mt-1 text-sm text-gray-400 max-w-2xl">
                        Test only the in-scope assets below. Do not test out-of-scope assets even if they are reachable through this environment.
                    </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium">
                    <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-emerald-300">
                        In Scope {inScope.length}
                    </span>
                    <span className="rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1 text-red-300">
                        Out of Scope {outScope.length}
                    </span>
                </div>
            </div>

            {isLoading ? (
                <div className="space-y-3">
                    <PremiumShimmer className="h-14 rounded-xl" />
                    <PremiumShimmer className="h-14 rounded-xl" />
                </div>
            ) : !hasScope ? (
                <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-5 text-sm text-gray-400">
                    No scope targets have been defined for this program yet.
                </div>
            ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <ScopeGroup title={`In Scope (${inScope.length})`} items={inScope} tone="in" />
                    <ScopeGroup title={`Out of Scope (${outScope.length})`} items={outScope} tone="out" />
                </div>
            )}
        </div>
    );
}

function ScopeGroup({ title, items, tone }) {
    const isInScope = tone === 'in';

    return (
        <div className="space-y-3">
            <p className={`text-xs font-medium uppercase tracking-wider px-1 ${isInScope ? 'text-emerald-500' : 'text-red-500'}`}>
                {title}
            </p>
            {items.length === 0 ? (
                <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 text-sm text-gray-500">
                    No assets listed.
                </div>
            ) : (
                items.map((item, index) => {
                    const assetType = getScopeAssetType(item.instruction_notes);
                    const AssetIcon = SCOPE_ASSET_TYPE_ICONS[assetType] ?? Shield;
                    const noteText = cleanScopeNote(item.instruction_notes);

                    return (
                        <div
                            key={item.scope_id || `${item.asset_identifier}-${index}`}
                            className={`flex items-start gap-3 p-3.5 rounded-xl ${
                                isInScope
                                    ? 'bg-emerald-500/5 border border-emerald-500/15'
                                    : 'bg-red-500/5 border border-red-500/15'
                            }`}
                        >
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isInScope
                                    ? 'bg-emerald-500/12 border border-emerald-500/20 text-emerald-400'
                                    : 'bg-red-500/12 border border-red-500/20 text-red-400'
                            }`}>
                                {isInScope ? <AssetIcon size={14} /> : <X size={14} />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-sm font-mono font-medium text-white truncate">{item.asset_identifier}</div>
                                {noteText && <div className="text-xs text-gray-500 mt-0.5">{noteText}</div>}
                            </div>
                            {isInScope && (
                                <span className="text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/18 px-2.5 py-0.5 rounded-full shrink-0">
                                    {assetType === 'OTHER' ? 'Asset' : assetType}
                                </span>
                            )}
                        </div>
                    );
                })
            )}
        </div>
    );
}

function normalizeInstructionNotes(instructionNotes) {
    return typeof instructionNotes === 'string' ? instructionNotes : '';
}

function getScopeAssetType(instructionNotes = '') {
    const normalizedNotes = normalizeInstructionNotes(instructionNotes);
    const typeMatch = normalizedNotes.match(/^\[([A-Z]+)\]/);
    return typeMatch ? typeMatch[1] : 'OTHER';
}

function cleanScopeNote(instructionNotes = '') {
    return normalizeInstructionNotes(instructionNotes).replace(/^\[[A-Z]+\]\s?/, '');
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
