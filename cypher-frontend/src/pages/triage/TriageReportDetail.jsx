import { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reportsApi, triageApi } from '../../api';
import { StatusBadge, SeverityBadge, LoadingSpinner } from '../../components/common.jsx';
import { PremiumShimmer } from '../../components/PremiumUI';
import {
    ShieldAlert, ShieldCheck, FileText, CheckCircle, XCircle,
    AlertCircle, Wifi, WifiOff, Activity, TriangleAlert, Bot, Loader2,
    ArrowLeft, MessageSquare, Send, User, Clock, Copy, Terminal,
    ChevronDown, ChevronUp, ExternalLink, Cpu, BrainCircuit, Wrench,
    GitCompare, AlertTriangle, Zap, FileDown, RefreshCw, DollarSign, LayoutDashboard, Target, Bug as BugIcon, Shield, CheckSquare
} from 'lucide-react';
import { TabRail } from '../../components/triage/TabRail';
import { BountyDrawer } from '../../components/triage/BountyDrawer';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';

// ─── Constants ─────────────────────────────────────────────────────────────
const TERMINAL_STATUSES = ['ACCEPTED', 'REJECTED', 'RESOLVED', 'DISPUTED', 'DUPLICATE'];

const AI_STATUS_STYLE = {
    PENDING_ADMIN_APPROVAL: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    APPROVED:               'bg-blue-500/20 text-blue-400 border-blue-500/30',
    RUNNING:                'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
    COMPLETED:              'bg-gray-500/20 text-gray-400 border-gray-500/30',
    FAILED:                 'bg-red-500/20 text-red-400 border-red-500/30',
    REJECTED:               'bg-red-500/20 text-red-400 border-red-500/30',
};

const AI_RESULT_STYLE = {
    VERIFIED: 'text-emerald-400',
    FAILED:   'text-red-400',
    ERROR:    'text-orange-400',
};

const COMPLETED_BUG_STATUSES = ['CONFIRMED', 'WONT_FIX', 'DUPLICATE', 'FIXED'];

function bugReviewProgress(bugs = []) {
    const reviewed = bugs.filter(b => COMPLETED_BUG_STATUSES.includes(b.status)).length;
    return {
        reviewed,
        total: bugs.length,
        remaining: Math.max(bugs.length - reviewed, 0),
        complete: bugs.length > 0 && reviewed === bugs.length,
    };
}

// ─── Sub-Components ────────────────────────────────────────────────────────

function ResearcherProfilePanel({ profile }) {
    if (!profile) return null;
    const repColor = profile.reputation_score >= 80 ? 'text-emerald-400' : profile.reputation_score >= 40 ? 'text-amber-400' : 'text-red-400';
    const repBg = profile.reputation_score >= 80 ? 'bg-emerald-500/10 border-emerald-500/20' : profile.reputation_score >= 40 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-red-500/10 border-red-500/20';

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-5">
            <h3 className="text-xs text-gray-500 flex items-center gap-2">
                <User className="h-4 w-4 text-indigo-400" /> Researcher Profile
            </h3>
            <div className="flex items-center gap-4">
                <div className="relative">
                    <div className="w-14 h-14 rounded-[18px] bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 text-xl font-semibold shrink-0">
                        {profile.full_name?.[0]?.toUpperCase() || '?'}
                    </div>
                    {profile.is_online && (
                        <div className="absolute -bottom-1 -right-1 flex h-4 w-4">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-[#111214]"></span>
                        </div>
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <div className="text-white font-semibold text-sm uppercase tracking-tight truncate">{profile.full_name}</div>
                        {profile.is_online && (
                            <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-wider rounded border border-emerald-500/20">Online</span>
                        )}
                    </div>
                    <div className="text-indigo-400/60 text-xs font-semibold uppercase tracking-widest font-mono">@{profile.username}</div>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest px-2 py-0.5 bg-white/5 rounded-md border border-white/5">{profile.experience_level}</span>
                        <span className={`flex items-center gap-1 text-xs font-semibold uppercase px-2 py-0.5 rounded-md border ${profile.mfa_enabled ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-red-400 bg-red-500/10 border-red-500/20'}`}>
                            <ShieldCheck className="h-2.5 w-2.5" /> MFA {profile.mfa_enabled ? 'ON' : 'OFF'}
                        </span>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
                <div className={`p-3 rounded-2xl border text-center ${repBg}`}>
                    <div className={`text-xl font-semibold tabular-nums ${repColor}`}>{profile.reputation_score}</div>
                    <div className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mt-1">Reputation</div>
                </div>
                <div className="p-3 rounded-2xl border border-white/5 bg-white/[0.02] text-center">
                    <div className="text-xl font-semibold text-white tabular-nums">{profile.past_submissions || 0}</div>
                    <div className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mt-1">Submissions</div>
                </div>
                <div className="p-3 rounded-2xl border border-white/5 bg-white/[0.02] text-center">
                    <div className="text-xl font-semibold text-white tabular-nums">{profile.acceptance_rate || 0}%</div>
                    <div className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mt-1">Accept Rate</div>
                </div>
            </div>
        </div>
    );
}

function BugDetailsPanel({ bugs, activeBug, setActiveBug, report }) {
    const currentBug = bugs[activeBug];
    if (!currentBug) return null;

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h3 className="text-xs text-gray-500 flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-indigo-400" /> Bug Details
                </h3>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/5">
                <div className="flex items-center gap-4">
                    <div className="h-12 w-12 bg-red-500/10 rounded-2xl flex items-center justify-center border border-red-500/20 shrink-0">
                        <ShieldAlert className="h-5 w-5 text-red-400" />
                    </div>
                    <div>
                        <div className="text-sm font-semibold text-white">{currentBug.bug_title || currentBug.bug_type}</div>
                        <div className="text-xs font-semibold font-mono text-indigo-400/50 uppercase tracking-widest">{currentBug.bug_type}</div>
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest mb-1">Researcher Claim</div>
                    <SeverityBadge severity={currentBug.reported_severity || 'NONE'} />
                </div>
            </div>

            {/* SECTION 1: OVERVIEW */}
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <span className="h-4 w-1 bg-indigo-500 rounded-full"></span>
                    <h4 className="text-xs font-semibold text-white uppercase tracking-widest">Section 1: Overview</h4>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                        <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Domain / IP</div>
                        <div className="text-xs font-semibold text-indigo-400 mt-1 font-mono truncate">{currentBug.asset_domain || 'N/A'}</div>
                    </div>
                    <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                        <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Endpoint</div>
                        <div className="text-xs font-semibold text-zinc-300 mt-1 font-mono truncate">{currentBug.endpoint_url || 'N/A'}</div>
                    </div>
                    <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                        <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Parameter</div>
                        <div className="text-xs font-semibold text-zinc-300 mt-1 font-mono truncate">{currentBug.vulnerable_parameter || 'N/A'}</div>
                    </div>
                    <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                        <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Asset ID</div>
                        <div className="text-xs font-semibold text-zinc-300 mt-1 truncate">{currentBug.asset_identifier || 'N/A'}</div>
                    </div>
                </div>

                {currentBug.bug_summary && (
                    <div className="space-y-2">
                        <div className="text-xs font-semibold text-indigo-400/50 uppercase tracking-widest">Executive Summary</div>
                        <div className="bg-indigo-500/5 p-4 rounded-2xl border border-indigo-500/10 text-xs text-gray-300 leading-relaxed italic">
                            "{currentBug.bug_summary}"
                        </div>
                    </div>
                )}
            </div>

            {/* SECTION 2: DETAILS */}
            <div className="space-y-6 pt-6 border-t border-white/5">
                <div className="flex items-center gap-2">
                    <span className="h-4 w-1 bg-violet-500 rounded-full"></span>
                    <h4 className="text-xs font-semibold text-white uppercase tracking-widest">Section 2: Technical Findings</h4>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <div className="text-xs font-semibold text-indigo-400/50 uppercase tracking-widest flex items-center gap-2"><Terminal className="h-3 w-3" /> Technical Description</div>
                        <div className="bg-black/40 p-4 rounded-2xl border border-white/5 font-mono text-xs text-gray-400 whitespace-pre-wrap max-h-60 overflow-y-auto leading-relaxed">
                            {currentBug.bug_description}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <div className="text-xs font-semibold text-indigo-400/50 uppercase tracking-widest flex items-center gap-2"><Copy className="h-3 w-3" /> Steps to Reproduce</div>
                        <div className="bg-black/40 p-4 rounded-2xl border border-white/5 font-mono text-xs text-gray-400 whitespace-pre-wrap max-h-60 overflow-y-auto leading-relaxed">
                            {currentBug.reproduction_steps}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <div className="text-xs font-semibold text-indigo-400/50 uppercase tracking-widest flex items-center gap-2"><Activity className="h-3 w-3" /> Business Impact</div>
                        <div className="bg-black/40 p-4 rounded-2xl border border-white/5 text-xs text-gray-400 whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                            {currentBug.impact || 'No impact described.'}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <div className="text-xs font-semibold text-indigo-400/50 uppercase tracking-widest flex items-center gap-2"><ShieldCheck className="h-3 w-3" /> Fix Recommendation</div>
                        <div className="bg-emerald-500/[0.03] p-4 rounded-2xl border border-emerald-500/10 text-xs text-emerald-100/80 whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                            {currentBug.recommendation || 'No recommendation provided.'}
                        </div>
                    </div>
                </div>

                {currentBug.poc_details && (
                    <div className="space-y-2">
                        <div className="text-xs font-semibold text-indigo-400/50 uppercase tracking-widest flex items-center gap-2"><Terminal className="h-3 w-3" /> Proof of Concept (Payloads/Requests)</div>
                        <div className="bg-black/60 p-5 rounded-2xl border border-white/10 font-mono text-xs text-indigo-300 whitespace-pre-wrap leading-relaxed">
                            {currentBug.poc_details}
                        </div>
                    </div>
                )}
            </div>

            {report.attachments?.length > 0 && (
                <div className="space-y-2">
                    <div className="text-xs font-semibold text-indigo-400/50 uppercase tracking-widest">Evidence Cache</div>
                    <div className="flex gap-2 flex-wrap">
                        {report.attachments.map((att) => (
                            <a key={att.attachment_id} href={`/static/${att.file_url}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-indigo-600/10 rounded-xl border border-white/5 text-xs text-zinc-400 hover:text-indigo-400 font-semibold uppercase tracking-widest transition-all">
                                <FileText className="h-3 w-3" /> <span className="truncate max-w-[120px]">{att.file_url.split('/').pop()}</span>
                            </a>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

// Parse ai_summary into ML section and NIM section
function parseAiSummary(summary) {
    if (!summary) return { mlSection: '', nimSection: '' };
    
    // Support multiple possible tags (current and legacy)
    const nimTags = ['[NVIDIA NIM]', '[NIM deepseek-r1]', '[NIM llama-3.3-70b]', '[Llama-3.3-70B]'];
    let nimIdx = -1;
    let foundTag = '';

    for (const tag of nimTags) {
        nimIdx = summary.indexOf(tag);
        if (nimIdx !== -1) {
            foundTag = tag;
            break;
        }
    }

    if (nimIdx === -1) return { mlSection: summary, nimSection: '' };

    let mlPart = summary.slice(0, nimIdx).trim();
    let nimPart = summary.slice(nimIdx).trim();

    // Clean up ML part (remove repetitive boilerplates)
    mlPart = mlPart
        .replace(/Re-analyzed:\s*/g, '• ')
        .replace(/AI Analysis:\s*/g, '\n• ')
        .replace(/similar bug\(s\)/g, 'similar reports');

    return {
        mlSection: mlPart,
        nimSection: nimPart,
    };
}

function RemediationPanel({ bugId }) {
    const [open, setOpen] = useState(false);
    const { data, isFetching, isError, refetch } = useQuery({
        queryKey: ['remediation', bugId],
        queryFn: () => triageApi.getRemediation(bugId).then(r => r.data.remediation),
        enabled: open,
        staleTime: Infinity,
        retry: 1,
    });

    return (
        <div className="border border-white/5 rounded-2xl overflow-hidden">
            <button
                onClick={() => setOpen(o => !o)}
                className="w-full flex items-center justify-between px-5 py-3.5 bg-white/[0.02] hover:bg-indigo-500/5 transition-colors"
            >
                <span className="text-xs font-semibold text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                    <Wrench className="h-3.5 w-3.5" /> AI Remediation Guide
                </span>
                {open ? <ChevronUp className="h-3.5 w-3.5 text-zinc-500" /> : <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />}
            </button>
            {open && (
                <div className="px-5 pb-5 pt-3 bg-black/30 border-t border-white/5">
                    {isFetching ? (
                        <div className="space-y-2">
                            <PremiumShimmer className="h-4 rounded-lg" />
                            <PremiumShimmer className="h-4 rounded-lg w-4/5" />
                            <PremiumShimmer className="h-4 rounded-lg w-3/5" />
                        </div>
                    ) : isError ? (
                        <div className="flex items-center justify-between py-2">
                            <span className="text-xs text-red-400 font-semibold">AI unavailable — rate limit or service error</span>
                            <button onClick={() => refetch()} className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 underline">Retry</button>
                        </div>
                    ) : data ? (
                        <pre className="text-xs text-gray-300 whitespace-pre-wrap leading-relaxed font-mono">{data}</pre>
                    ) : (
                        <div className="text-xs text-zinc-600 font-semibold uppercase text-center py-2">No remediation data available</div>
                    )}
                </div>
            )}
        </div>
    );
}

function AiAnalysisPanel({ currentBug, triageInfo, similarBugs, isSimilarLoading, aiVerification, report }) {
    const queryClient = useQueryClient();
    const [mlJobStatus, setMlJobStatus] = useState(null);
    const [nimJobStatus, setNimJobStatus] = useState(null);
    const [dupJobStatus, setDupJobStatus] = useState(null);

    const reAnalyzeMutation = useMutation({
        mutationFn: () => triageApi.reAnalyze(report.report_id),
        onSuccess: () => {
            toast.success('Full AI Analysis re-triggered');
            setMlJobStatus('QUEUED');
            setNimJobStatus('QUEUED');
            setDupJobStatus('QUEUED');
        },
        onError: (err) => {
            toast.error(err.response?.data?.detail || 'Failed to re-trigger AI');
        }
    });

    const reAnalyzeMlMutation = useMutation({
        mutationFn: () => triageApi.reAnalyze(report.report_id, 'ml'),
        onSuccess: () => {
            toast.success('ML re-prediction started');
            setMlJobStatus('QUEUED');
        },
        onError: (err) => {
            toast.error(err.response?.data?.detail || 'Failed to trigger ML engine');
        }
    });

    const reAnalyzeNimMutation = useMutation({
        mutationFn: () => triageApi.reAnalyze(report.report_id, 'nim'),
        onSuccess: () => {
            toast.success('NIM analysis generation started');
            setNimJobStatus('QUEUED');
        },
        onError: (err) => {
            toast.error(err.response?.data?.detail || 'Failed to trigger NIM engine');
        }
    });

    const reAnalyzeDuplicatesMutation = useMutation({
        mutationFn: () => triageApi.reAnalyze(report.report_id, 'duplicates'),
        onSuccess: () => {
            toast.success('Duplicate recheck started');
            setDupJobStatus('QUEUED');
        },
        onError: (err) => {
            toast.error(err.response?.data?.detail || 'Failed to trigger duplicate check');
        }
    });

    // Poll status for ML
    useEffect(() => {
        let active = true;
        let intervalId = null;

        const checkStatus = async () => {
            try {
                const res = await triageApi.getAiJobStatus(report.report_id, 'ml');
                if (!active) return;
                const status = res.data.status;
                setMlJobStatus(status);
                if (status === 'DONE' || status === 'FAILED' || status === 'UNKNOWN') {
                    clearInterval(intervalId);
                    queryClient.invalidateQueries(['triage-report', report.report_id]);
                }
            } catch (err) {
                console.error(err);
            }
        };

        if (mlJobStatus === 'QUEUED' || mlJobStatus === 'PROCESSING') {
            intervalId = setInterval(checkStatus, 1500);
        }

        return () => {
            active = false;
            if (intervalId) clearInterval(intervalId);
        };
    }, [mlJobStatus, report.report_id, queryClient]);

    // Poll status for NIM
    useEffect(() => {
        let active = true;
        let intervalId = null;

        const checkStatus = async () => {
            try {
                const res = await triageApi.getAiJobStatus(report.report_id, 'nim');
                if (!active) return;
                const status = res.data.status;
                setNimJobStatus(status);
                if (status === 'DONE' || status === 'FAILED' || status === 'UNKNOWN') {
                    clearInterval(intervalId);
                    queryClient.invalidateQueries(['triage-report', report.report_id]);
                }
            } catch (err) {
                console.error(err);
            }
        };

        if (nimJobStatus === 'QUEUED' || nimJobStatus === 'PROCESSING') {
            intervalId = setInterval(checkStatus, 2000);
        }

        return () => {
            active = false;
            if (intervalId) clearInterval(intervalId);
        };
    }, [nimJobStatus, report.report_id, queryClient]);

    // Poll status for Duplicates
    useEffect(() => {
        let active = true;
        let intervalId = null;

        const checkStatus = async () => {
            try {
                const res = await triageApi.getAiJobStatus(report.report_id, 'duplicates');
                if (!active) return;
                const status = res.data.status;
                setDupJobStatus(status);
                if (status === 'DONE' || status === 'FAILED' || status === 'UNKNOWN') {
                    clearInterval(intervalId);
                    queryClient.invalidateQueries(['triage-report', report.report_id]);
                }
            } catch (err) {
                console.error(err);
            }
        };

        if (dupJobStatus === 'QUEUED' || dupJobStatus === 'PROCESSING') {
            intervalId = setInterval(checkStatus, 1500);
        }

        return () => {
            active = false;
            if (intervalId) clearInterval(intervalId);
        };
    }, [dupJobStatus, report.report_id, queryClient]);

    const confidence = triageInfo?.ai_similarity != null ? (triageInfo.ai_similarity * 100).toFixed(1) : null;
    const similarForBug = similarBugs?.find(sb => sb.bug_id === currentBug?.bug_id)?.similar_bugs || [];
    const { mlSection, nimSection } = parseAiSummary(triageInfo?.ai_summary);

    const mlSeverity = triageInfo?.ai_severity;
    
    // Extract BERT severity from the mlSection string, fallback to stored mlSeverity
    const bertSeverityMatch = mlSection.match(/BERT-Base NLP:\s*(CRITICAL|HIGH|MEDIUM|LOW|NONE)/i);
    const bertSeverity = bertSeverityMatch ? bertSeverityMatch[1].toUpperCase() : (mlSeverity ? mlSeverity.toUpperCase() : null);

    // Extract NIM severity from the nimSection string, fallback to stored mlSeverity
    const nimSeverityMatch = nimSection.match(/Severity:\s*(CRITICAL|HIGH|MEDIUM|LOW|NONE)/i);
    const nimSeverity = nimSeverityMatch ? nimSeverityMatch[1].toUpperCase() : (mlSeverity ? mlSeverity.toUpperCase() : null);
    
    const nimCvssMatch = nimSection.match(/CVSS:\s*([\d.]+)/i);
    const nimCvss = nimCvssMatch ? nimCvssMatch[1] : null;
    const nimVectorMatch = nimSection.match(/Vector:\s*([^.]+)\./i);
    const nimVector = nimVectorMatch ? nimVectorMatch[1].trim() : null;
    const nimImpactMatch = nimSection.match(/Impact:\s*([^.R]+)/i);
    const nimImpact = nimImpactMatch ? nimImpactMatch[1].trim() : null;
    const nimReasoningMatch = nimSection.match(/Reasoning:\s*(.*)/is);
    const nimReasoning = nimReasoningMatch ? nimReasoningMatch[1].trim() : nimSection;

    const bothHaveSeverity = bertSeverity && nimSeverity;
    const sevAgree = bothHaveSeverity && bertSeverity === nimSeverity;
    const sevConflict = bothHaveSeverity && bertSeverity !== nimSeverity;

    // HTTP verification status pill
    const verifyPill = aiVerification ? (() => {
        const r = aiVerification.result;
        const s = aiVerification.status;
        if (s === 'RUNNING') return { label: 'RUNNING ⏳', cls: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30' };
        if (s === 'COMPLETED' && r === 'VERIFIED') return { label: 'HTTP VERIFIED ✓', cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' };
        if (s === 'COMPLETED' && r === 'FAILED') return { label: 'HTTP FAILED ✗', cls: 'bg-red-500/20 text-red-400 border-red-500/30' };
        if (s === 'PENDING_ADMIN_APPROVAL') return { label: 'PENDING APPROVAL ⏳', cls: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' };
        return { label: s.replace(/_/g, ' '), cls: 'bg-gray-500/20 text-gray-400 border-gray-500/30' };
    })() : null;

    const isMlRunning = mlJobStatus === 'QUEUED' || mlJobStatus === 'PROCESSING' || reAnalyzeMlMutation.isPending;
    const isNimRunning = nimJobStatus === 'QUEUED' || nimJobStatus === 'PROCESSING' || reAnalyzeNimMutation.isPending;
    const isDupRunning = dupJobStatus === 'QUEUED' || dupJobStatus === 'PROCESSING' || reAnalyzeDuplicatesMutation.isPending;

    return (
        <div className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h3 className="text-xs text-gray-500 flex items-center gap-2">
                    <BrainCircuit className="h-4 w-4 text-indigo-400" /> Multi-Engine AI Consensus
                </h3>
                <div className="flex items-center gap-3">
                    {!TERMINAL_STATUSES.includes(report.status) && (
                        <button 
                            onClick={() => reAnalyzeMutation.mutate()}
                            disabled={reAnalyzeMutation.isPending || isMlRunning || isNimRunning || isDupRunning}
                            className="flex items-center gap-1.5 px-3 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-full text-[10px] font-semibold text-indigo-400 uppercase tracking-wider transition-all disabled:opacity-50"
                        >
                            {reAnalyzeMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Activity className="h-3 w-3" />}
                            Retrigger All
                        </button>
                    )}
                    {sevConflict && (
                        <span className="flex items-center gap-1.5 px-3 py-1 bg-red-500/10 border border-red-500/30 rounded-full text-xs font-semibold text-red-400 uppercase animate-pulse">
                            <AlertTriangle className="h-3 w-3" /> Technical Conflict detected
                        </span>
                    )}
                </div>
            </div>

            {/* AI Quality Score */}
            {report && report.quality_score_overall !== null && report.quality_score_overall !== undefined && (
                <div className="p-4 bg-indigo-500/[0.03] border border-indigo-500/20 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Zap className="h-4 w-4 text-indigo-400" />
                            <h4 className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">Report Quality Score</h4>
                        </div>
                        <span className="text-xl font-semibold text-white">{report.quality_score_overall}<span className="text-xs text-gray-500">/100</span></span>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                        {[
                            { label: 'Reproducibility', score: report.quality_score_reproducibility || 0 },
                            { label: 'Evidence', score: report.quality_score_evidence || 0 },
                            { label: 'Clarity', score: report.quality_score_clarity || 0 }
                        ].map((metric) => (
                            <div key={metric.label} className="space-y-1.5">
                                <div className="flex justify-between items-end">
                                    <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500">{metric.label}</span>
                                    <span className="text-xs font-bold text-white">{metric.score}%</span>
                                </div>
                                <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${metric.score}%` }}
                                        transition={{ duration: 1, ease: 'easeOut' }}
                                        className={`h-full rounded-full ${metric.score >= 80 ? 'bg-emerald-400' : metric.score >= 50 ? 'bg-amber-400' : 'bg-red-400'}`}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Section A — Threat Header Bar */}
            <div className="relative group overflow-hidden p-4 bg-indigo-500/[0.03] border border-white/5 rounded-2xl">
                <div className="relative z-10 flex flex-wrap items-center gap-3">
                    <div className="flex flex-col gap-1">
                        <span className="text-xs font-semibold text-indigo-400/50 uppercase tracking-widest">Final Authority</span>
                        {mlSeverity && <SeverityBadge severity={mlSeverity} />}
                    </div>
                    
                    <div className="h-8 w-px bg-white/10 mx-2" />

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white uppercase tracking-tight">{currentBug.bug_type || 'Unknown Type'}</span>
                            {nimCvss && (
                                <span className="px-2 py-0.5 bg-indigo-500/20 border border-indigo-500/40 rounded text-xs font-semibold text-indigo-200">
                                    CVSS {nimCvss}
                                </span>
                            )}
                        </div>
                        {currentBug.asset_domain && <p className="text-xs font-mono text-zinc-500 mt-0.5 truncate">{currentBug.asset_domain}</p>}
                    </div>

                    <div className="flex items-center gap-2">
                        {currentBug.cwe_type && <span className="px-2 py-0.5 bg-white/5 border border-white/5 rounded text-xs font-semibold text-zinc-400 font-mono">{currentBug.cwe_type}</span>}
                        {currentBug.endpoint_url && (
                            <a href={currentBug.endpoint_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg text-xs font-semibold text-cyan-400 transition-all">
                                Target <ExternalLink className="h-3 w-3" />
                            </a>
                        )}
                    </div>
                </div>
            </div>

            {/* Section C — Duplicate Intelligence */}
            <div className="space-y-3 p-4 bg-white/[0.01] border border-white/5 rounded-2xl relative overflow-hidden">
                {isDupRunning && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px] rounded-2xl flex flex-col items-center justify-center space-y-2 z-10">
                        <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
                        <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest animate-pulse">Scanning DB for similar bugs...</span>
                    </div>
                )}
                <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                        <GitCompare className="h-3.5 w-3.5 text-zinc-500" /> Duplicate Intelligence
                    </div>
                    {!TERMINAL_STATUSES.includes(report.status) && (
                        <button
                            onClick={() => reAnalyzeDuplicatesMutation.mutate()}
                            disabled={isDupRunning || reAnalyzeMutation.isPending}
                            className="flex items-center gap-1 px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[10px] font-semibold text-zinc-300 uppercase tracking-wider transition-all disabled:opacity-50"
                        >
                            {isDupRunning ? (
                                <Loader2 className="h-3 w-3 animate-spin text-zinc-400" />
                            ) : (
                                <RefreshCw className="h-3 w-3 text-zinc-400" />
                            )}
                            Recheck
                        </button>
                    )}
                </div>
                {isSimilarLoading ? (
                    <div className="space-y-2">
                        <PremiumShimmer className="h-10 rounded-xl" />
                        <PremiumShimmer className="h-10 rounded-xl w-4/5" />
                    </div>
                ) : similarForBug.length > 0 ? (
                    <div className="space-y-2">
                        {similarForBug.map((sim, idx) => {
                            const score = sim.score * 100;
                            const scoreColor = score >= 90 ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-amber-500/20 text-amber-400 border-amber-500/30';
                            const barColor = score >= 90 ? 'bg-red-500' : 'bg-amber-500';
                            return (
                                <div key={idx} className="flex items-center gap-3 p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                                    <div className="flex-1 min-w-0">
                                        <div className="text-xs font-semibold text-zinc-400 font-mono mb-1">BUG_{sim.similar_bug_id.substring(0, 8).toUpperCase()}</div>
                                        <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                                            <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(score, 100)}%` }} />
                                        </div>
                                    </div>
                                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg border shrink-0 ${scoreColor}`}>
                                        {score.toFixed(0)}% Match
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex items-center gap-2 px-4 py-3 bg-emerald-500/[0.04] border border-emerald-500/10 rounded-xl">
                        <CheckCircle className="h-3.5 w-3.5 text-emerald-500/50" />
                        <span className="text-xs font-semibold text-zinc-600 uppercase">No known duplicates detected</span>
                    </div>
                )}
            </div>

            {/* Section B — Dual-Engine Analysis */}
            {sevConflict && (
                <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <span className="text-xs font-semibold text-amber-300 uppercase tracking-widest">Severity Conflict — Manual review required</span>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* ML Engine column */}
                <div className={`p-4 rounded-2xl border space-y-4 relative overflow-hidden ${sevAgree ? 'border-emerald-500/30 bg-emerald-500/[0.03]' : sevConflict ? 'border-amber-500/30 bg-amber-500/[0.03]' : 'border-white/5 bg-white/[0.02]'}`}>
                    {isMlRunning && (
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px] rounded-2xl flex flex-col items-center justify-center space-y-2 z-10">
                            <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
                            <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest animate-pulse">Running BERT NLP Model...</span>
                        </div>
                    )}
                    <div className="flex items-center gap-2">
                        <Cpu className="h-3.5 w-3.5 text-indigo-400" />
                        <span className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">BERT-Base NLP</span>
                    {!TERMINAL_STATUSES.includes(report.status) && (
                        <button
                            onClick={() => reAnalyzeMlMutation.mutate()}
                            disabled={isMlRunning || reAnalyzeMutation.isPending}
                            className="flex items-center gap-1 px-2.5 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-lg text-[10px] font-semibold text-indigo-400 uppercase tracking-wider transition-all disabled:opacity-50 ml-auto"
                        >
                            {isMlRunning ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                                <RefreshCw className="h-3 w-3" />
                            )}
                            Repredict
                        </button>
                    )}
                    </div>
                    <div className="space-y-2">
                        <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Predicted Severity</div>
                        {bertSeverity ? (
                            <SeverityBadge severity={bertSeverity} />
                        ) : isMlRunning ? (
                            <div className="text-xs font-semibold text-indigo-400 animate-pulse uppercase tracking-wider">Evaluating...</div>
                        ) : (
                            <div className="text-xs font-semibold text-zinc-500 italic uppercase">Not Evaluated</div>
                        )}
                    </div>
                    {confidence != null && (
                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Duplicate Similarity</div>
                                <span className="text-sm font-semibold text-white tabular-nums">{confidence}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all ${parseFloat(confidence) >= 80 ? 'bg-red-500' : parseFloat(confidence) >= 50 ? 'bg-amber-500' : 'bg-indigo-500'}`}
                                    style={{ width: `${Math.min(parseFloat(confidence), 100)}%` }}
                                />
                            </div>
                        </div>
                    )}
                    {mlSection && (
                        <div className="text-xs text-zinc-400 leading-relaxed border-t border-white/5 pt-3 whitespace-pre-line">
                            {mlSection}
                        </div>
                    )}
                </div>

                {/* NIM column */}
                <div className={`p-4 rounded-2xl border space-y-4 relative overflow-hidden ${sevAgree ? 'border-emerald-500/30 bg-emerald-500/[0.03]' : sevConflict ? 'border-amber-500/30 bg-amber-500/[0.03]' : 'border-white/5 bg-white/[0.02]'}`}>
                    {isNimRunning && (
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px] rounded-2xl flex flex-col items-center justify-center space-y-2 z-10">
                            <Loader2 className="h-5 w-5 animate-spin text-violet-400" />
                            <span className="text-[10px] font-bold text-violet-300 uppercase tracking-widest animate-pulse">Generating deep reasoning...</span>
                        </div>
                    )}
                    <div className="flex items-center gap-2">
                        <BrainCircuit className="h-3.5 w-3.5 text-violet-400" />
                        <span className="text-xs font-semibold text-violet-400 uppercase tracking-widest">Llama-3.3-70B</span>
                    {!TERMINAL_STATUSES.includes(report.status) && (
                        <button
                            onClick={() => reAnalyzeNimMutation.mutate()}
                            disabled={isNimRunning || reAnalyzeMutation.isPending}
                            className="flex items-center gap-1 px-2.5 py-1 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 rounded-lg text-[10px] font-semibold text-violet-400 uppercase tracking-wider transition-all disabled:opacity-50 ml-auto"
                        >
                            {isNimRunning ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                                <RefreshCw className="h-3 w-3" />
                            )}
                            Regenerate
                        </button>
                    )}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                            <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Severity</div>
                            {nimSeverity ? (
                                <SeverityBadge severity={nimSeverity} />
                            ) : isNimRunning ? (
                                <div className="text-xs font-semibold text-violet-400 animate-pulse uppercase tracking-wider">Pending...</div>
                            ) : (
                                <div className="text-xs font-semibold text-zinc-500 italic uppercase">Not Generated</div>
                            )}
                        </div>
                        <div className="space-y-1">
                            <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">CVSS</div>
                            <div className="text-sm font-semibold text-indigo-300 font-mono">{nimCvss || 'N/A'}</div>
                        </div>
                    </div>

                    <div className="space-y-3 pt-1">
                        {nimVector && (
                            <div className="space-y-1">
                                <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Attack Vector</div>
                                <div className="text-xs text-violet-300 font-mono bg-violet-500/10 px-2 py-1 rounded-md border border-violet-500/20">{nimVector}</div>
                            </div>
                        )}
                        {nimImpact && (
                            <div className="space-y-1">
                                <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Impact Analysis</div>
                                <div className="text-xs text-red-300 bg-red-500/5 px-2 py-1.5 rounded-md border border-red-500/10 leading-snug">{nimImpact}</div>
                            </div>
                        )}
                    </div>

                    {nimReasoning && nimSection && (
                        <div className="space-y-1 pt-2 border-t border-white/5">
                            <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest mb-1">Reasoning</div>
                            <div className="text-xs text-zinc-400 leading-relaxed italic">
                                "{nimReasoning.length > 300 ? nimReasoning.substring(0, 300) + '...' : nimReasoning}"
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Section D — Remediation (collapsible) */}
            {currentBug?.bug_id && <RemediationPanel bugId={currentBug.bug_id} />}

            {/* Section E — HTTP Verification badge */}
            {verifyPill && (
                <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <span className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">HTTP Probe Result</span>
                    <span className={`text-xs font-semibold px-3 py-1.5 rounded-xl border ${verifyPill.cls}`}>{verifyPill.label}</span>
                </div>
            )}
        </div>
    );
}

function VpnActivityPanel({ vpnActivity, isVpnLoading }) {
    if (isVpnLoading) return <div className="bg-[#111214] border border-white/5 rounded-[24px] p-5 flex justify-center"><LoadingSpinner size="sm" /></div>;

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-5">
            <h3 className="text-xs text-gray-500 flex items-center gap-2">
                <Activity className="h-4 w-4 text-cyan-400" /> VPN Activity (Submission Window)
            </h3>
            {vpnActivity?.sessions?.length > 0 ? (
                <div className="space-y-3">
                    {vpnActivity.sessions.map((s) => (
                        <div key={s.session_id} className={`p-4 rounded-2xl border space-y-3 text-xs ${s.anomaly_flags?.length > 0 ? 'border-red-500/30 bg-red-500/[0.05]' : 'border-white/5 bg-white/[0.02]'}`}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 font-semibold text-white">
                                    {s.disconnected_at ? <WifiOff className="h-3.5 w-3.5 text-zinc-500" /> : <Wifi className="h-3.5 w-3.5 text-emerald-400" />}
                                    <span className="font-mono text-cyan-300">{s.assigned_vpn_ip}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-md border ${s.mfa_verified ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-red-400 bg-red-500/10 border-red-500/20'}`}>MFA {s.mfa_verified ? '✓' : '✗'}</span>
                                    {s.anomaly_flags?.length > 0 && <span className="text-xs font-semibold text-red-400 px-2 py-0.5 bg-red-500/10 border border-red-500/20 rounded-md">Anomaly Detected</span>}
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-zinc-500 uppercase tracking-widest">
                                <div>Connected <br/><span className="text-zinc-300 normal-case">{new Date(s.connected_at).toLocaleTimeString()}</span></div>
                                <div>Traffic <br/><span className="text-zinc-300 normal-case">{(s.bytes_transferred / 1024).toFixed(1)} KB</span></div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex items-start gap-3 p-4 rounded-2xl border border-yellow-500/30 bg-yellow-500/10">
                    <TriangleAlert className="h-4 w-4 text-yellow-400 mt-0.5 shrink-0" />
                    <div>
                        <div className="text-sm font-semibold text-yellow-300 uppercase tracking-tight">No Active VPN Sessions</div>
                        <div className="text-xs text-yellow-200/50 font-bold mt-1">Direct submission via public interface.</div>
                    </div>
                </div>
            )}
        </div>
    );
}

function MessageThreadPanel({ messages, input, setInput, onSend, isSending, endRef, isOnline }) {
    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-xs text-gray-500 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-indigo-400" /> Researcher Communication
                </h3>
                {isOnline && (
                    <div className="flex items-center gap-2 px-2 py-1 bg-emerald-500/10 rounded-full border border-emerald-500/20">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Active Now</span>
                    </div>
                )}
            </div>
            <div className="flex flex-col gap-3 max-h-80 overflow-y-auto pr-1">
                {messages.length === 0 ? (
                    <div className="text-center py-12 text-zinc-700 font-semibold text-xs uppercase">No messages yet.</div>
                ) : (
                    messages.map((m) => (
                        <div key={m.message_id} className={`flex flex-col gap-1 ${m.is_from_triage ? 'items-end' : 'items-start'}`}>
                            <div className="flex items-center gap-2 text-xs text-zinc-600 font-semibold uppercase tracking-widest">
                                <span>{m.is_from_triage ? `You · ${m.sender_name}` : `Researcher · ${m.sender_name}`}</span>
                                <span className="font-mono text-zinc-700 normal-case">{new Date(m.created_at).toLocaleTimeString()}</span>
                            </div>
                            <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${m.is_from_triage ? 'bg-indigo-600/20 border border-indigo-500/30 text-indigo-100 rounded-tr-sm' : 'bg-white/5 border border-white/8 text-gray-300 rounded-tl-sm'}`}>
                                {m.content}
                            </div>
                        </div>
                    ))
                )}
                <div ref={endRef} />
            </div>
            <div className="flex gap-2 pt-2 border-t border-white/5">
                <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onSend()} placeholder="Message researcher..." className="flex-1 bg-black/40 border border-white/5 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-700 outline-none focus:border-indigo-500/50 transition-colors" />
                <button onClick={onSend} disabled={isSending || !input.trim()} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold disabled:opacity-40 transition-all">
                    {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
            </div>
        </div>
    );
}

// ─── Main Page ─────────────────────────────────────────────────────────────

function BugValidationPanel({
    bug,
    bugIndex,
    selectedSeverity,
    setSelectedSeverity,
    cvssScore,
    setCvssScore,
    bugComment,
    setBugComment,
    onReviewBug,
    isSubmitting,
    triageInfo,
    hasWrite,
}) {
    if (!bug) return null;
    const isDone = COMPLETED_BUG_STATUSES.includes(bug.status);

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h3 className="text-xs text-gray-500">Bug Validation</h3>
                    <div className="text-sm font-semibold text-white mt-2">Bug #{bugIndex + 1}</div>
                </div>
                <StatusBadge status={bug.status} />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5">
                    <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">Claimed</div>
                    <div className="mt-2"><SeverityBadge severity={bug.reported_severity || 'NONE'} /></div>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5">
                    <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest">AI Score</div>
                    <div className="mt-2 text-xs font-semibold text-indigo-300">{triageInfo?.ai_cvss || 'N/A'}</div>
                </div>
            </div>

            {!hasWrite && (
                <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-3 font-semibold leading-relaxed">
                    You do not have write permissions to validate bugs.
                </div>
            )}

            <div className="space-y-4">
                <select value={selectedSeverity} disabled={!hasWrite} onChange={(e) => setSelectedSeverity(e.target.value)} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-sm font-semibold text-white outline-none cursor-pointer disabled:opacity-50">
                    <option value="NONE">NONE</option><option value="LOW">LOW</option><option value="MEDIUM">MEDIUM</option><option value="HIGH">HIGH</option><option value="CRITICAL">CRITICAL</option>
                </select>
                <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold uppercase tracking-widest"><span className="text-zinc-600">Final CVSS</span><span className="text-white font-mono">{parseFloat(cvssScore || 0).toFixed(1)}</span></div>
                    <input type="range" min="0" max="10" step="0.1" value={cvssScore} disabled={!hasWrite} onChange={(e) => setCvssScore(e.target.value)} className="w-full accent-indigo-500 h-1.5 bg-white/5 rounded-full appearance-none cursor-pointer disabled:opacity-50" />
                </div>
                <textarea value={bugComment} onChange={(e) => setBugComment(e.target.value)} disabled={!hasWrite} placeholder="Bug-specific validation notes..." rows={4} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-sm text-gray-300 placeholder:text-zinc-800 resize-none outline-none focus:border-indigo-500/50 transition-colors disabled:opacity-50" />
            </div>

            <div className="grid grid-cols-2 gap-2">
                <button onClick={() => onReviewBug('ACCEPTED')} disabled={isSubmitting || !hasWrite} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20 text-xs font-semibold uppercase disabled:opacity-40"><CheckCircle className="h-3.5 w-3.5" /> Valid</button>
                <button onClick={() => onReviewBug('REJECTED')} disabled={isSubmitting || !hasWrite} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20 text-xs font-semibold uppercase disabled:opacity-40"><XCircle className="h-3.5 w-3.5" /> Invalid</button>
                <button onClick={() => onReviewBug('DUPLICATE')} disabled={isSubmitting || !hasWrite} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-orange-500/10 text-orange-400 border border-orange-500/30 hover:bg-orange-500/20 text-xs font-semibold uppercase disabled:opacity-40"><GitCompare className="h-3.5 w-3.5" /> Duplicate</button>
                <button onClick={() => onReviewBug('NEEDS_INFO')} disabled={isSubmitting || !hasWrite} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 text-xs font-semibold uppercase disabled:opacity-40"><AlertTriangle className="h-3.5 w-3.5" /> Need Info</button>
            </div>

            {isDone && <div className="text-xs font-semibold text-emerald-400 uppercase tracking-widest text-center">This bug is validated. You can still revise it before final report submission.</div>}
        </div>
    );
}

function ReportFinalizePanel({ report, progress, reviewComment, setReviewComment, onDecision, isSubmitting, hasFinalize }) {
    const finalized = TERMINAL_STATUSES.includes(report.status);
    const confirmedCount = report.bugs.filter(b => b.status === 'CONFIRMED').length;
    const duplicateCount = report.bugs.filter(b => b.status === 'DUPLICATE').length;
    const canAccept = progress.complete && confirmedCount > 0;
    const canReject = progress.complete && confirmedCount === 0;
    const canDuplicate = progress.complete && duplicateCount === report.bugs.length;

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
                <h3 className="text-xs text-gray-500">Report Finalization</h3>
                <span className={`text-xs font-semibold uppercase tracking-widest ${progress.complete ? 'text-emerald-400' : 'text-amber-400'}`}>{progress.reviewed}/{progress.total} Bugs</span>
            </div>
            <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                <div className={`h-full rounded-full ${progress.complete ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${progress.total ? (progress.reviewed / progress.total) * 100 : 0}%` }} />
            </div>
            {!progress.complete && <div className="text-xs text-amber-300/80 font-bold leading-relaxed">Validate every bug in this report before sending a final report decision.</div>}
            {!hasFinalize && (
                <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-3 font-semibold leading-relaxed">
                    You do not have permission to submit the final report. Only Team Leaders or Admins can perform this action.
                </div>
            )}
            {finalized ? (
                <div className="text-center py-4 bg-white/[0.02] border border-white/5 rounded-2xl text-xs font-semibold text-zinc-500 uppercase">Final status: {report.status}</div>
            ) : (
                <>
                    <textarea value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} disabled={!hasFinalize} placeholder="Final report notes..." rows={3} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-sm text-gray-300 placeholder:text-zinc-800 resize-none outline-none focus:border-indigo-500/50 transition-colors disabled:opacity-50" />
                    <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => onDecision('ACCEPTED')} disabled={isSubmitting || !canAccept || !hasFinalize} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20 text-xs font-semibold uppercase disabled:opacity-30">Accept Report</button>
                        <button onClick={() => onDecision('REJECTED')} disabled={isSubmitting || !canReject || !hasFinalize} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20 text-xs font-semibold uppercase disabled:opacity-30">Reject Report</button>
                        <button onClick={() => onDecision('NEEDS_INFO')} disabled={isSubmitting || !hasFinalize} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 text-xs font-semibold uppercase disabled:opacity-30">Need Info</button>
                        <button onClick={() => onDecision('DUPLICATE')} disabled={isSubmitting || !canDuplicate || !hasFinalize} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-orange-500/10 text-orange-400 border border-orange-500/30 hover:bg-orange-500/20 text-xs font-semibold uppercase disabled:opacity-30">All Duplicate</button>
                    </div>
                </>
            )}
        </div>
    );
}

export default function TriageReportDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const { user } = useAuthStore();
    const userStaff = user?.staff;
    const userRole = userStaff?.role;
    const userPermission = userStaff?.permission_level;
    const userType = user?.user_type;

    const isAdmin = userType === 'ADMIN';
    const isLeader = userRole === 'LEADER';
    const hasWrite = isAdmin || isLeader || userPermission === 'WRITE' || userPermission === 'FULL_CONTROL';
    const hasFinalize = isAdmin || isLeader || userPermission === 'FULL_CONTROL';

    const [activeBug, setActiveBug] = useState(0);
    const [reviewComment, setReviewComment] = useState('');
    const [bugComment, setBugComment] = useState('');
    const [selectedSeverity, setSelectedSeverity] = useState('NONE');
    const [cvssScore, setCvssScore] = useState(0);
    const [messageInput, setMessageInput] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    // NEW LAYOUT STATE
    const location = useLocation();
    const [viewMode, setViewMode] = useState('overview'); // 'overview' | 'bug'
    const [overviewTab, setOverviewTab] = useState('validation'); // 'validation' | 'finalizer' | 'comms'
    
    const [activeTab, setActiveTab] = useState(() => {
        const hash = location.hash.replace('#', '');
        return ['intel', 'ai', 'security', 'comms', 'decision'].includes(hash) ? hash : 'intel';
    });
    const [isBountyDrawerOpen, setIsBountyDrawerOpen] = useState(false);
    const [selectedBugForBounty, setSelectedBugForBounty] = useState(null);

    // Sync hash with active tab
    useEffect(() => {
        window.history.replaceState(null, '', `#${activeTab}`);
    }, [activeTab]);
    
    const messagesEndRef = useRef(null);

    // -- Queries
    const { data: report, isLoading, isError } = useQuery({
        queryKey: ['report', id],
        queryFn: () => reportsApi.get(id).then(r => r.data),
        refetchInterval: 30000, // Refresh every 30s to update online status
    });

    const { data: messages = [] } = useQuery({
        queryKey: ['triageMessages', id],
        queryFn: () => triageApi.getMessages(id).then(r => r.data),
    });

    useEffect(() => {
        const token = useAuthStore.getState().token;
        if (!token) return;
        const url = `${import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'}/reports/${id}/comments/stream?token=${token}`;
        const es = new EventSource(url);
        es.onmessage = (event) => {
            try {
                const newMsg = JSON.parse(event.data);
                queryClient.setQueryData(['triageMessages', id], (old) => {
                    if (!old) return [newMsg];
                    if (old.find(m => m.message_id === newMsg.message_id)) return old;
                    return [...old, newMsg];
                });
            } catch (err) {}
        };
        return () => es.close();
    }, [id, queryClient]);

    const { data: vpnActivity, isLoading: isVpnLoading } = useQuery({
        queryKey: ['reportVpnActivity', id],
        queryFn: () => triageApi.getVpnActivity(id).then(r => r.data).catch(() => null),
    });

    const { data: similarBugs, isLoading: isSimilarLoading } = useQuery({
        queryKey: ['similarBugs', id],
        queryFn: () => triageApi.getSimilar(id).then(r => r.data).catch(() => []),
    });

    const currentBugId = report?.bugs?.[activeBug]?.bug_id;
    const { data: aiVerification } = useQuery({
        queryKey: ['aiVerification', currentBugId],
        queryFn: () => triageApi.getAiVerificationForBug(currentBugId).then(r => r.data).catch(() => null),
        enabled: !!currentBugId,
        refetchInterval: (query) => query.state.data?.status === 'RUNNING' ? 10000 : false,
    });

    // AI job status — polls while QUEUED or PROCESSING, stops when DONE/FAILED
    const { data: aiJobStatus } = useQuery({
        queryKey: ['aiJobStatus', id],
        queryFn: () => triageApi.getAiJobStatus(id).then(r => r.data),
        staleTime: 0,
        refetchInterval: (query) => {
            const s = query.state.data?.status;
            return (s === 'QUEUED' || s === 'PROCESSING') ? 5000 : false;
        },
    });

    // -- Lifecycle
    useEffect(() => {
        const bug = report?.bugs?.[activeBug];
        if (bug) {
            setSelectedSeverity(bug.final_severity || bug.reported_severity || 'NONE');
            setCvssScore(bug.final_cvss_score ?? report?.triage?.[bug.bug_id]?.ai_cvss ?? 0);
            setBugComment(report?.triage?.[bug.bug_id]?.triage_comment || '');
        }
    }, [activeBug, report]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // -- Mutations
    const msgMutation = useMutation({
        mutationFn: (content) => triageApi.sendMessage(id, { content }),
        onSuccess: () => { setMessageInput(''); queryClient.invalidateQueries({ queryKey:['triageMessages', id] }); },
    });

    const calculateQualityMutation = useMutation({
        mutationFn: () => reportsApi.calculateQuality(id),
        onSuccess: () => {
            toast.success('Quality score recalculated');
            queryClient.invalidateQueries({ queryKey: ['report', id] });
            queryClient.invalidateQueries({ queryKey: ['triageQueue'] });
        },
        onError: (err) => toast.error(err?.response?.data?.detail || 'Failed to recalculate quality'),
    });

    const handleExportPdf = async () => {
        try {
            const res = await reportsApi.exportPdf(id);
            const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
            const a = document.createElement('a');
            a.href = url;
            a.download = `report-${id}.pdf`;
            a.click();
            URL.revokeObjectURL(url);
        } catch {
            toast.error('PDF export failed');
        }
    };

    const handleDecision = async (action) => {
        try {
            setIsSubmitting(true);
            await triageApi.review(id, { action, comment: reviewComment });
            toast.success(`Report ${action.toLowerCase().replace('_',' ')}`);
            queryClient.invalidateQueries({ queryKey: ['report', id] });
            setReviewComment('');
        } catch (err) { toast.error(err?.response?.data?.detail || 'Failed to update report'); } finally { setIsSubmitting(false); }
    };

    const handleBugReview = async (action) => {
        const bug = report?.bugs?.[activeBug];
        if (!bug) return;
        try {
            setIsSubmitting(true);
            await triageApi.reviewBug(id, bug.bug_id, {
                action,
                final_severity: selectedSeverity,
                final_cvss_score: parseFloat(cvssScore),
                comment: bugComment,
            });
            toast.success(`Bug ${action.toLowerCase().replace('_',' ')}`);
            queryClient.invalidateQueries({ queryKey: ['report', id] });
            queryClient.invalidateQueries({ queryKey: ['triageQueue'] });
        } catch (err) { toast.error(err?.response?.data?.detail || 'Failed to validate bug'); } finally { setIsSubmitting(false); }
    };

    if (isLoading) return <div className="py-32 flex flex-col items-center gap-4"><LoadingSpinner size="lg" /><span className="text-xs font-semibold text-indigo-400 uppercase">Synchronizing with secure vault...</span></div>;
    if (isError || !report) return <div className="py-32 flex flex-col items-center gap-6"><AlertCircle className="h-12 w-12 text-red-500" /><h2 className="text-xl font-semibold text-white uppercase">Access Denied or Report Not Found</h2><button onClick={() => navigate('/triage/queue')} className="btn-secondary px-8 font-semibold uppercase text-xs">Return to Queue</button></div>;
    if (!report.bugs?.length) return <div className="py-32 flex flex-col items-center gap-6"><AlertCircle className="h-12 w-12 text-amber-500" /><h2 className="text-xl font-semibold text-white uppercase">No Bug Data Found</h2><button onClick={() => navigate('/triage/queue')} className="btn-secondary px-8 font-semibold uppercase text-xs">Return to Queue</button></div>;

    const currentBug = report.bugs[activeBug];
    const triageInfo = report.triage?.[currentBug?.bug_id];
    const progress = bugReviewProgress(report.bugs);

    // --- Constants for Overview Tabs ---
    const OVERVIEW_TABS = [
        { id: 'validation', label: 'Bug Validation', icon: CheckSquare, color: 'text-indigo-400', activeBg: 'bg-indigo-500/10 border-indigo-500/30' },
        { id: 'finalizer', label: 'Report Finalizer', icon: Target, color: 'text-amber-400', activeBg: 'bg-amber-500/10 border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.1)]' },
        { id: 'comms', label: 'Comms & Chat', icon: MessageSquare, color: 'text-emerald-400', activeBg: 'bg-emerald-500/10 border-emerald-500/30' }
    ];

    return (
        <div className="flex flex-col gap-6 pb-20">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#111214] border border-white/5 rounded-[24px] px-6 py-4">
                <div className="flex items-center gap-4">
                    {viewMode === 'bug' ? (
                        <button onClick={() => setViewMode('overview')} className="h-9 w-auto px-4 flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-indigo-600/20 border border-white/5 text-zinc-400 hover:text-indigo-400 transition-all text-xs font-semibold uppercase tracking-widest"><ArrowLeft className="h-4 w-4" /> Back to Overview</button>
                    ) : (
                        <button onClick={() => navigate('/triage/queue')} className="h-9 w-9 flex items-center justify-center rounded-xl bg-white/5 hover:bg-indigo-600/20 border border-white/5 text-zinc-400 hover:text-indigo-400 transition-all"><ArrowLeft className="h-4 w-4" /></button>
                    )}
                    <div>
                        <h1 className="text-white font-semibold text-base uppercase tracking-tight">{report.title}</h1>
                        <div className="flex items-center gap-3 mt-1 text-xs font-semibold text-zinc-600 uppercase tracking-widest">
                            <span className="font-mono bg-black/40 px-2 py-0.5 rounded text-indigo-400 border border-indigo-500/20">REP-{report.report_id.substring(0,8)}</span>
                            <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-indigo-400/40" /> {new Date(report.submitted_at).toLocaleString()}</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    <StatusBadge status={report.status} />
                    {report.is_paid && <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 text-emerald-400 text-xs font-medium rounded-xl border border-emerald-500/20"><CheckCircle className="h-3 w-3" /> Bounty Paid</span>}
                    <button
                        onClick={handleExportPdf}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-medium rounded-xl border border-white/10 transition-all"
                    >
                        <FileDown className="h-3.5 w-3.5" /> Export PDF
                    </button>
                    <button
                        onClick={() => calculateQualityMutation.mutate()}
                        disabled={calculateQualityMutation.isPending}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-medium rounded-xl border border-white/10 disabled:opacity-50 transition-all"
                    >
                        {calculateQualityMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Zap className="h-3 w-3" />}
                        Recalculate Quality
                    </button>
                    {/* AI analysis job status */}
                    {aiJobStatus && aiJobStatus.status !== 'UNKNOWN' && (() => {
                        const s = aiJobStatus.status;
                        const cfg = {
                            QUEUED:     { cls: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',    label: 'AI Queued ⏳' },
                            PROCESSING: { cls: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30', label: 'AI Analyzing…' },
                            DONE:       { cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30', label: 'AI Done ✓' },
                            FAILED:     { cls: 'bg-red-500/20 text-red-400 border-red-500/30',       label: 'AI Failed ✗' },
                        }[s] || null;
                        return cfg ? (
                            <span className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-widest rounded-xl border ${cfg.cls}`}>
                                {s === 'PROCESSING' && <Loader2 className="h-3 w-3 animate-spin" />}
                                {cfg.label}
                            </span>
                        ) : null;
                    })()}
                </div>
            </div>

            {/* =========================================================
                VIEW MODE: OVERVIEW 
                ========================================================= */}
            {viewMode === 'overview' && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
                    {/* Overall Summary Stats */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div className="bg-[#111214] border border-white/5 rounded-2xl p-4 flex flex-col justify-center">
                            <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Quality Score</div>
                            <div className="text-2xl font-bold text-indigo-400">{report.quality_score_overall || 'N/A'}<span className="text-sm text-zinc-600">/10</span></div>
                        </div>
                        <div className="bg-[#111214] border border-white/5 rounded-2xl p-4 flex flex-col justify-center">
                            <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Total Bugs</div>
                            <div className="text-2xl font-bold text-white">{report.bugs?.length || 0}</div>
                        </div>
                        <div className="bg-[#111214] border border-white/5 rounded-2xl p-4 flex flex-col justify-center">
                            <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Submitted</div>
                            <div className="text-sm font-bold text-zinc-300 mt-1">{new Date(report.submitted_at).toLocaleDateString()}</div>
                        </div>
                        <div className="bg-[#111214] border border-white/5 rounded-2xl p-4 flex flex-col justify-center">
                            <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Validated</div>
                            <div className="text-2xl font-bold text-emerald-400">{progress.reviewed}</div>
                        </div>
                        <div className="bg-[#111214] border border-white/5 rounded-2xl p-4 flex flex-col justify-center">
                            <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Pending</div>
                            <div className="text-2xl font-bold text-amber-400">{progress.total - progress.reviewed}</div>
                        </div>
                    </div>

                    {/* Overview Tab Rail */}
                    <div className="sticky top-4 z-40 bg-[#111214]/80 backdrop-blur-md border border-white/10 rounded-[24px] p-2 flex items-center gap-2 overflow-x-auto shadow-2xl">
                        {OVERVIEW_TABS.map(tab => {
                            const isActive = overviewTab === tab.id;
                            const Icon = tab.icon;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setOverviewTab(tab.id)}
                                    className={`relative px-4 py-2.5 rounded-[16px] flex items-center gap-2.5 text-sm font-semibold uppercase tracking-wider transition-all duration-300 border ${isActive ? `${tab.activeBg} ${tab.color}` : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-white/5'}`}
                                >
                                    <Icon className={`h-4 w-4 ${isActive ? tab.color : 'opacity-70'}`} />
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Overview Content Area */}
                    <div className="min-h-[500px]">
                        {overviewTab === 'validation' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                {report.bugs.map((b, idx) => (
                                    <div key={b.bug_id} onClick={() => { setActiveBug(idx); setViewMode('bug'); }} className="bg-[#111214] border border-white/5 rounded-[24px] p-6 cursor-pointer hover:bg-white/[0.02] hover:border-indigo-500/30 transition-all group shadow-lg">
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="h-10 w-10 bg-indigo-500/10 rounded-xl flex items-center justify-center border border-indigo-500/20 group-hover:scale-110 group-hover:bg-indigo-500/20 transition-all">
                                                <BugIcon className="h-5 w-5 text-indigo-400" />
                                            </div>
                                            <StatusBadge status={b.status} />
                                        </div>
                                        <h4 className="text-lg font-semibold text-white mb-2">{b.bug_type}</h4>
                                        <div className="flex gap-4 mt-4 text-xs">
                                            <div>
                                                <span className="text-zinc-500 uppercase font-semibold block mb-1">Claimed</span>
                                                <SeverityBadge severity={b.reported_severity || 'NONE'} />
                                            </div>
                                            <div>
                                                <span className="text-zinc-500 uppercase font-semibold block mb-1">AI Suggests</span>
                                                <span className="font-semibold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded">{report.triage?.[b.bug_id]?.ai_severity || 'N/A'}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {overviewTab === 'finalizer' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="lg:col-span-8 space-y-6">
                                    <div className="bg-[#111214] border border-amber-500/10 rounded-[24px] overflow-hidden shadow-lg">
                                        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-amber-500/[0.02]">
                                            <h3 className="text-amber-400 font-semibold uppercase tracking-wider text-sm flex items-center gap-2">
                                                <Target className="h-4 w-4" /> Report Finalizer List
                                            </h3>
                                        </div>
                                        <div className="p-6 space-y-4">
                                            {report.bugs.map((b, idx) => (
                                                <div key={b.bug_id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-2xl hover:bg-white/[0.04] transition-colors">
                                                    <div>
                                                        <h4 className="text-sm font-semibold text-white mb-3">Bug #{idx + 1}: {b.bug_type}</h4>
                                                        <div className="flex items-center gap-4 text-xs">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-zinc-500 font-semibold uppercase">Status:</span>
                                                                <StatusBadge status={b.status} />
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-zinc-500 font-semibold uppercase">Final Severity:</span>
                                                                <span className="font-semibold text-zinc-300 border border-white/10 px-2 py-0.5 rounded bg-black/40">{b.final_severity || 'Not set'}</span>
                                                            </div>
                                                            {b.final_bounty_amount > 0 && (
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-zinc-500 font-semibold uppercase">Payout:</span>
                                                                    <span className="font-mono font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">${b.final_bounty_amount}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <button onClick={() => { setSelectedBugForBounty(idx); setIsBountyDrawerOpen(true); }} className="mt-4 sm:mt-0 px-5 py-2.5 bg-white/5 hover:bg-indigo-600/20 text-zinc-300 hover:text-indigo-300 border border-white/10 hover:border-indigo-500/30 rounded-xl text-xs font-semibold uppercase transition-all flex items-center gap-2">
                                                        Edit Bug <Target className="h-3 w-3" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <div className="lg:col-span-4 space-y-6">
                                    <div className="sticky top-24">
                                        <ReportFinalizePanel report={report} progress={progress} reviewComment={reviewComment} setReviewComment={setReviewComment} onDecision={handleDecision} isSubmitting={isSubmitting} hasFinalize={hasFinalize} />
                                    </div>
                                </div>
                            </div>
                        )}

                        {overviewTab === 'comms' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="lg:col-span-8 h-[600px]">
                                    <MessageThreadPanel messages={messages} input={messageInput} setInput={setMessageInput} onSend={() => msgMutation.mutate(messageInput)} isSending={msgMutation.isPending} endRef={messagesEndRef} isOnline={report.researcher_profile?.is_online} />
                                </div>
                                <div className="lg:col-span-4 space-y-6">
                                    <div className="sticky top-24">
                                        <ResearcherProfilePanel profile={report.researcher_profile} />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* =========================================================
                VIEW MODE: BUG VALIDATION DRILL-DOWN
                ========================================================= */}
            {viewMode === 'bug' && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
                    {/* Global Bug Selector */}
                    {report.bugs && report.bugs.length > 1 && (
                        <div className="bg-[#111214]/60 backdrop-blur border border-white/5 rounded-[24px] p-4 flex items-center gap-4 overflow-x-auto shadow-xl sticky top-4 z-50">
                            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest shrink-0 flex items-center gap-2">
                                <BugIcon className="h-4 w-4" /> Selected Bug:
                            </span>
                            <div className="flex gap-2">
                                {report.bugs.map((b, idx) => (
                                    <button 
                                        key={b.bug_id || idx} 
                                        onClick={() => setActiveBug(idx)} 
                                        className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-widest transition-all border flex items-center gap-2 shrink-0 ${activeBug === idx ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300 shadow-[0_0_15px_rgba(99,102,241,0.15)]' : 'bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10 hover:text-white'}`}
                                    >
                                        <span>Bug #{idx + 1}: {b.bug_type}</span>
                                        <StatusBadge status={b.status} />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Bug Drill-down Tab Rail */}
                    <div className={`sticky ${report.bugs?.length > 1 ? 'top-[88px]' : 'top-4'} z-40`}>
                        <TabRail activeTab={activeTab} setActiveTab={setActiveTab} />
                    </div>

                    {/* Bug Drill-down Content Area */}
                    <div className="min-h-[500px]">
                        {/* 📋 INTEL TAB */}
                        {activeTab === 'intel' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="lg:col-span-8 space-y-6">
                                    <BugDetailsPanel bugs={report.bugs} activeBug={activeBug} setActiveBug={setActiveBug} report={report} />
                                </div>
                                <div className="lg:col-span-4 space-y-6">
                                    <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-4 sticky top-36">
                                        <h3 className="text-xs text-indigo-400 font-semibold uppercase tracking-widest flex items-center gap-2">
                                            <FileText className="h-4 w-4" /> Report Metadata
                                        </h3>
                                        <div className="space-y-3 mt-4">
                                            <div className="flex justify-between items-center py-2 border-b border-white/5">
                                                <span className="text-xs text-zinc-500 uppercase font-semibold">Program</span>
                                                <span className="text-sm font-semibold text-white truncate max-w-[150px]">{report.program_title || 'Private Program'}</span>
                                            </div>
                                            <div className="flex justify-between items-center py-2 border-b border-white/5">
                                                <span className="text-xs text-zinc-500 uppercase font-semibold">Total Bugs</span>
                                                <span className="text-sm font-semibold text-white">{report.bugs?.length || 0}</span>
                                            </div>
                                            <div className="flex justify-between items-center py-2 border-b border-white/5">
                                                <span className="text-xs text-zinc-500 uppercase font-semibold">Quality Score</span>
                                                <span className="text-sm font-semibold text-indigo-400">{report.quality_score_overall || 'N/A'}/10</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 🤖 AI ENGINE TAB */}
                        {activeTab === 'ai' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="lg:col-span-12 space-y-6">
                                    <AiAnalysisPanel currentBug={currentBug} triageInfo={triageInfo} similarBugs={similarBugs} isSimilarLoading={isSimilarLoading} aiVerification={aiVerification} report={report} />
                                </div>
                            </div>
                        )}

                        {/* 🔒 SECURITY TAB */}
                        {activeTab === 'security' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="lg:col-span-8 space-y-6">
                                    <VpnActivityPanel vpnActivity={vpnActivity} isVpnLoading={isVpnLoading} />
                                </div>
                                <div className="lg:col-span-4 space-y-6">
                                    <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 text-center text-xs font-semibold text-zinc-500 uppercase">
                                        No active security flags detected for this bug.
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 💬 COMMS TAB */}
                        {activeTab === 'comms' && (
                            <div className="w-full h-[600px] animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="h-full flex items-center justify-center bg-[#111214] border border-white/5 rounded-[24px]">
                                    <div className="text-center space-y-4">
                                        <MessageSquare className="h-12 w-12 text-zinc-600 mx-auto" />
                                        <h3 className="text-lg font-semibold text-white">Comms Moved</h3>
                                        <p className="text-xs font-semibold text-zinc-500 uppercase tracking-widest max-w-sm">
                                            The communication thread is now located at the Report Overview level. Please return to the overview to chat.
                                        </p>
                                        <button onClick={() => setViewMode('overview')} className="mt-4 px-6 py-2.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-xl text-xs font-bold uppercase tracking-wider transition-all">
                                            Go to Overview
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ⚖️ DECISION TAB */}
                        {activeTab === 'decision' && (
                            <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="bg-[#111214] border border-amber-500/10 rounded-[24px] overflow-hidden">
                                    <div className="p-6 border-b border-white/5 flex items-center justify-between bg-amber-500/[0.02]">
                                        <h3 className="text-amber-400 font-semibold uppercase tracking-wider text-sm flex items-center gap-2">
                                            <Target className="h-4 w-4" /> Single Bug Validation
                                        </h3>
                                    </div>
                                    <div className="p-6">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-6 bg-white/[0.02] border border-white/5 rounded-2xl shadow-inner">
                                            <div>
                                                <h4 className="text-xl font-bold text-white mb-3">{currentBug.bug_type}</h4>
                                                <div className="flex flex-wrap gap-6 items-center">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs text-zinc-500 uppercase font-semibold">Claimed:</span>
                                                        <SeverityBadge severity={currentBug.reported_severity || 'NONE'} />
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs text-zinc-500 uppercase font-semibold">AI Suggested:</span>
                                                        <span className="text-xs font-semibold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded uppercase">{triageInfo?.ai_severity || 'N/A'}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs text-zinc-500 uppercase font-semibold">Status:</span>
                                                        <StatusBadge status={currentBug.status} />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="mt-6 sm:mt-0 flex flex-col items-end">
                                                {currentBug.final_bounty_amount > 0 && (
                                                    <div className="text-sm font-semibold text-emerald-400 mb-3 font-mono bg-emerald-500/10 px-4 py-1.5 rounded-xl border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
                                                        Final Payout: ${currentBug.final_bounty_amount}
                                                    </div>
                                                )}
                                                <button 
                                                    onClick={() => {
                                                        setSelectedBugForBounty(activeBug);
                                                        setIsBountyDrawerOpen(true);
                                                    }}
                                                    className="px-8 py-3.5 bg-amber-500 text-black hover:bg-amber-400 rounded-xl text-sm font-bold uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(245,158,11,0.2)] hover:shadow-[0_0_25px_rgba(245,158,11,0.4)] flex items-center gap-2 hover:scale-105"
                                                >
                                                    <Target className="h-5 w-5" /> Review This Bug
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Modals & Drawers */}
            <BountyDrawer 
                isOpen={isBountyDrawerOpen}
                onClose={() => setIsBountyDrawerOpen(false)}
                bug={report.bugs[selectedBugForBounty]}
                bugIndex={selectedBugForBounty}
                rewardConfig={report.program_reward_config}
                triageInfo={report.triage?.[report.bugs[selectedBugForBounty]?.bug_id]}
                onReviewBug={(action, payload) => {
                    const bug = report.bugs[selectedBugForBounty];
                    if (!bug) return;
                    setIsSubmitting(true);
                    triageApi.reviewBug(id, bug.bug_id, { action, ...payload })
                        .then(() => {
                            toast.success(`Bug ${action.toLowerCase().replace('_',' ')}`);
                            queryClient.invalidateQueries({ queryKey: ['report', id] });
                            queryClient.invalidateQueries({ queryKey: ['triageQueue'] });
                        })
                        .catch((err) => toast.error(err?.response?.data?.detail || 'Failed to validate bug'))
                        .finally(() => setIsSubmitting(false));
                }}
                isSubmitting={isSubmitting}
                hasWrite={hasWrite}
            />
        </div>
    );
}
