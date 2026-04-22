import { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reportsApi, triageApi } from '../../api';
import { StatusBadge, SeverityBadge, LoadingSpinner } from '../../components/common.jsx';
import {
    ShieldAlert, ShieldCheck, FileText, CheckCircle, XCircle, Sparkles,
    AlertCircle, Wifi, WifiOff, Activity, TriangleAlert, Bot, Loader2,
    ArrowLeft, MessageSquare, Send, User, Clock, Copy, Terminal
} from 'lucide-react';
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

// ─── Sub-Components ────────────────────────────────────────────────────────

function ResearcherProfilePanel({ profile }) {
    if (!profile) return null;
    const repColor = profile.reputation_score >= 80 ? 'text-emerald-400' : profile.reputation_score >= 40 ? 'text-amber-400' : 'text-red-400';
    const repBg = profile.reputation_score >= 80 ? 'bg-emerald-500/10 border-emerald-500/20' : profile.reputation_score >= 40 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-red-500/10 border-red-500/20';

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-5">
            <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                <User className="h-4 w-4 text-indigo-400" /> Researcher Profile
            </h3>
            <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-[18px] bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 text-xl font-black shrink-0">
                    {profile.full_name?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                    <div className="text-white font-black text-sm uppercase tracking-tight">{profile.full_name}</div>
                    <div className="text-indigo-400/60 text-[10px] font-black uppercase tracking-widest font-mono">@{profile.username}</div>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-2 py-0.5 bg-white/5 rounded-md border border-white/5">{profile.experience_level}</span>
                        <span className={`flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${profile.mfa_enabled ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-red-400 bg-red-500/10 border-red-500/20'}`}>
                            <ShieldCheck className="h-2.5 w-2.5" /> MFA {profile.mfa_enabled ? 'ON' : 'OFF'}
                        </span>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
                <div className={`p-3 rounded-2xl border text-center ${repBg}`}>
                    <div className={`text-xl font-black tabular-nums ${repColor}`}>{profile.reputation_score}</div>
                    <div className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mt-1">Reputation</div>
                </div>
                <div className="p-3 rounded-2xl border border-white/5 bg-white/[0.02] text-center">
                    <div className="text-xl font-black text-white tabular-nums">{profile.past_submissions || 0}</div>
                    <div className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mt-1">Submissions</div>
                </div>
                <div className="p-3 rounded-2xl border border-white/5 bg-white/[0.02] text-center">
                    <div className="text-xl font-black text-white tabular-nums">{profile.acceptance_rate || 0}%</div>
                    <div className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mt-1">Accept Rate</div>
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
                <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-indigo-400" /> Bug Details
                </h3>
                {bugs.length > 1 && (
                    <div className="flex gap-1.5 overflow-x-auto">
                        {bugs.map((b, idx) => (
                            <button key={idx} onClick={() => setActiveBug(idx)} className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border ${activeBug === idx ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-white/5 border-white/5 text-zinc-500'}`}>
                                Bug #{idx + 1}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/5">
                <div className="flex items-center gap-4">
                    <div className="h-12 w-12 bg-red-500/10 rounded-2xl flex items-center justify-center border border-red-500/20 shrink-0">
                        <ShieldAlert className="h-5 w-5 text-red-400" />
                    </div>
                    <div>
                        <div className="text-white font-black text-base uppercase tracking-tight">{currentBug.bug_title || currentBug.bug_type}</div>
                        <div className="text-[10px] font-black font-mono text-indigo-400/50 uppercase tracking-widest">{currentBug.bug_type}</div>
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-1">Researcher Claim</div>
                    <SeverityBadge severity={currentBug.reported_severity || 'NONE'} />
                </div>
            </div>

            {/* SECTION 1: OVERVIEW */}
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <span className="h-4 w-1 bg-indigo-500 rounded-full"></span>
                    <h4 className="text-[9px] font-black text-white uppercase tracking-widest">Section 1: Overview</h4>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                        <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Domain / IP</div>
                        <div className="text-[10px] font-black text-indigo-400 mt-1 font-mono truncate">{currentBug.asset_domain || 'N/A'}</div>
                    </div>
                    <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                        <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Endpoint</div>
                        <div className="text-[10px] font-black text-zinc-300 mt-1 font-mono truncate">{currentBug.endpoint_url || 'N/A'}</div>
                    </div>
                    <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                        <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Parameter</div>
                        <div className="text-[10px] font-black text-zinc-300 mt-1 font-mono truncate">{currentBug.vulnerable_parameter || 'N/A'}</div>
                    </div>
                    <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                        <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Asset ID</div>
                        <div className="text-[10px] font-black text-zinc-300 mt-1 truncate">{currentBug.asset_identifier || 'N/A'}</div>
                    </div>
                </div>

                {currentBug.bug_summary && (
                    <div className="space-y-2">
                        <div className="text-[9px] font-black text-indigo-400/50 uppercase tracking-widest">Executive Summary</div>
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
                    <h4 className="text-[9px] font-black text-white uppercase tracking-widest">Section 2: Technical Findings</h4>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <div className="text-[9px] font-black text-indigo-400/50 uppercase tracking-widest flex items-center gap-2"><Terminal className="h-3 w-3" /> Technical Description</div>
                        <div className="bg-black/40 p-4 rounded-2xl border border-white/5 font-mono text-xs text-gray-400 whitespace-pre-wrap max-h-60 overflow-y-auto leading-relaxed">
                            {currentBug.bug_description}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <div className="text-[9px] font-black text-indigo-400/50 uppercase tracking-widest flex items-center gap-2"><Copy className="h-3 w-3" /> Steps to Reproduce</div>
                        <div className="bg-black/40 p-4 rounded-2xl border border-white/5 font-mono text-xs text-gray-400 whitespace-pre-wrap max-h-60 overflow-y-auto leading-relaxed">
                            {currentBug.reproduction_steps}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <div className="text-[9px] font-black text-indigo-400/50 uppercase tracking-widest flex items-center gap-2"><Activity className="h-3 w-3" /> Business Impact</div>
                        <div className="bg-black/40 p-4 rounded-2xl border border-white/5 text-xs text-gray-400 whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                            {currentBug.impact || 'No impact described.'}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <div className="text-[9px] font-black text-indigo-400/50 uppercase tracking-widest flex items-center gap-2"><ShieldCheck className="h-3 w-3" /> Fix Recommendation</div>
                        <div className="bg-emerald-500/[0.03] p-4 rounded-2xl border border-emerald-500/10 text-xs text-emerald-100/80 whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                            {currentBug.recommendation || 'No recommendation provided.'}
                        </div>
                    </div>
                </div>

                {currentBug.poc_details && (
                    <div className="space-y-2">
                        <div className="text-[9px] font-black text-indigo-400/50 uppercase tracking-widest flex items-center gap-2"><Terminal className="h-3 w-3" /> Proof of Concept (Payloads/Requests)</div>
                        <div className="bg-black/60 p-5 rounded-2xl border border-white/10 font-mono text-xs text-indigo-300 whitespace-pre-wrap leading-relaxed">
                            {currentBug.poc_details}
                        </div>
                    </div>
                )}
            </div>

            {report.attachments?.length > 0 && (
                <div className="space-y-2">
                    <div className="text-[9px] font-black text-indigo-400/50 uppercase tracking-widest">Evidence Cache</div>
                    <div className="flex gap-2 flex-wrap">
                        {report.attachments.map((att) => (
                            <a key={att.attachment_id} href={`/static/${att.file_url}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-indigo-600/10 rounded-xl border border-white/5 text-[10px] text-zinc-400 hover:text-indigo-400 font-black uppercase tracking-widest transition-all">
                                <FileText className="h-3 w-3" /> <span className="truncate max-w-[120px]">{att.file_url.split('/').pop()}</span>
                            </a>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

function AiAnalysisPanel({ currentBug, triageInfo, similarBugs, isSimilarLoading }) {
    const confidence = triageInfo?.ai_similarity != null ? (triageInfo.ai_similarity * 100).toFixed(1) : null;
    const similarForBug = similarBugs?.find(sb => sb.bug_id === currentBug?.bug_id)?.similar_bugs || [];

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-6">
            <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-400" /> AI Analysis
            </h3>

            <div className="grid grid-cols-2 gap-4">
                <div className="p-5 rounded-[20px] bg-gradient-to-br from-indigo-500/10 to-transparent border border-indigo-500/20 space-y-3">
                    <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Predicted Severity</div>
                    {triageInfo?.ai_severity ? <SeverityBadge severity={triageInfo.ai_severity} /> : <div className="text-sm font-black text-zinc-500 uppercase">Evaluating...</div>}
                    <div className="text-[9px] text-zinc-600 font-black uppercase flex items-center gap-1"><Bot className="h-3 w-3 text-indigo-400/40" /> AI Sugestion</div>
                </div>
                <div className="p-5 rounded-[20px] bg-white/[0.02] border border-white/5 space-y-3">
                    <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Confidence Score</div>
                    {confidence != null ? (
                        <>
                            <div className="text-2xl font-black text-white tabular-nums">{confidence}%</div>
                            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${Math.min(parseFloat(confidence), 100)}%` }} />
                            </div>
                        </>
                    ) : <div className="text-sm font-black text-zinc-600 uppercase">N/A</div>}
                </div>
            </div>

            {triageInfo?.ai_summary && (
                <div className="space-y-2">
                    <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest flex items-center gap-2"><ShieldCheck className="h-3 w-3 text-emerald-400" /> Executive Summary</div>
                    <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl text-xs text-gray-400 leading-relaxed">{triageInfo.ai_summary}</div>
                </div>
            )}

            <div className="space-y-3">
                <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Duplicate Detection</div>
                {isSimilarLoading ? <div className="flex justify-center py-4"><LoadingSpinner size="sm" /></div> : similarForBug.length > 0 ? (
                    <div className="space-y-2">
                        {similarForBug.map((sim, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                                <div className="text-xs font-black text-zinc-400 font-mono">BUG_{sim.similar_bug_id.substring(0, 8).toUpperCase()}</div>
                                <span className={`text-[9px] font-black px-2.5 py-1 rounded-lg border ${sim.score >= 0.8 ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'}`}>
                                    {(sim.score * 100).toFixed(0)}% Match
                                </span>
                            </div>
                        ))}
                    </div>
                ) : <div className="text-xs text-zinc-600 font-black py-2 text-center uppercase">No duplicates detected</div>}
            </div>
        </div>
    );
}

function VpnActivityPanel({ vpnActivity, isVpnLoading }) {
    if (isVpnLoading) return <div className="bg-[#111214] border border-white/5 rounded-[24px] p-12 flex justify-center"><LoadingSpinner size="sm" /></div>;

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-5">
            <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                <Activity className="h-4 w-4 text-cyan-400" /> VPN Activity (Submission Window)
            </h3>
            {vpnActivity?.sessions?.length > 0 ? (
                <div className="space-y-3">
                    {vpnActivity.sessions.map((s) => (
                        <div key={s.session_id} className={`p-4 rounded-2xl border space-y-3 text-xs ${s.anomaly_flags?.length > 0 ? 'border-red-500/30 bg-red-500/[0.05]' : 'border-white/5 bg-white/[0.02]'}`}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 font-black text-white">
                                    {s.disconnected_at ? <WifiOff className="h-3.5 w-3.5 text-zinc-500" /> : <Wifi className="h-3.5 w-3.5 text-emerald-400" />}
                                    <span className="font-mono text-cyan-300">{s.assigned_vpn_ip}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-md border ${s.mfa_verified ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-red-400 bg-red-500/10 border-red-500/20'}`}>MFA {s.mfa_verified ? '✓' : '✗'}</span>
                                    {s.anomaly_flags?.length > 0 && <span className="text-[9px] font-black text-red-400 px-2 py-0.5 bg-red-500/10 border border-red-500/20 rounded-md">Anomaly Detected</span>}
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-[9px] font-black text-zinc-500 uppercase tracking-widest">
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
                        <div className="text-sm font-black text-yellow-300 uppercase tracking-tight">No Active VPN Sessions</div>
                        <div className="text-[10px] text-yellow-200/50 font-bold mt-1">Direct submission via public interface.</div>
                    </div>
                </div>
            )}
        </div>
    );
}

function MessageThreadPanel({ messages, input, setInput, onSend, isSending, endRef }) {
    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-4">
            <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2"><MessageSquare className="h-4 w-4 text-indigo-400" /> Researcher Communication</h3>
            <div className="flex flex-col gap-3 max-h-80 overflow-y-auto pr-1">
                {messages.length === 0 ? (
                    <div className="text-center py-12 text-zinc-700 font-black text-[10px] uppercase">No messages yet.</div>
                ) : (
                    messages.map((m) => (
                        <div key={m.message_id} className={`flex flex-col gap-1 ${m.is_from_triage ? 'items-end' : 'items-start'}`}>
                            <div className="flex items-center gap-2 text-[9px] text-zinc-600 font-black uppercase tracking-widest">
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
                <button onClick={onSend} disabled={isSending || !input.trim()} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black disabled:opacity-40 transition-all">
                    {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
            </div>
        </div>
    );
}

// ─── Main Page ─────────────────────────────────────────────────────────────

export default function TriageReportDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const [activeBug, setActiveBug] = useState(0);
    const [reviewComment, setReviewComment] = useState('');
    const [selectedSeverity, setSelectedSeverity] = useState('NONE');
    const [cvssScore, setCvssScore] = useState(0);
    const [messageInput, setMessageInput] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const messagesEndRef = useRef(null);

    // -- Queries
    const { data: report, isLoading, isError } = useQuery({
        queryKey: ['report', id],
        queryFn: () => reportsApi.get(id).then(r => r.data),
    });

    const { data: messages = [] } = useQuery({
        queryKey: ['triageMessages', id],
        queryFn: () => triageApi.getMessages(id).then(r => r.data),
        refetchInterval: 15000,
    });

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

    // -- Lifecycle
    useEffect(() => {
        const bug = report?.bugs?.[activeBug];
        if (bug) {
            setSelectedSeverity(bug.final_severity || bug.reported_severity || 'NONE');
            setCvssScore(bug.final_cvss_score ?? report?.triage?.[bug.bug_id]?.ai_cvss ?? 0);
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

    const handleDecision = async (action) => {
        try {
            setIsSubmitting(true);
            await triageApi.review(id, { action, comment: reviewComment });
            toast.success(`Report ${action.toLowerCase().replace('_',' ')}`);
            queryClient.invalidateQueries({ queryKey: ['report', id] });
            setReviewComment('');
        } catch (err) { toast.error('Failed to update report'); } finally { setIsSubmitting(false); }
    };

    const handleSetSeverity = async () => {
        const bug = report?.bugs?.[activeBug];
        if (!bug) return;
        try {
            setIsSubmitting(true);
            await triageApi.setSeverity(id, { bug_id: bug.bug_id, final_severity: selectedSeverity, final_cvss_score: parseFloat(cvssScore) });
            toast.success('Severity Override Saved');
            queryClient.invalidateQueries({ queryKey: ['report', id] });
        } catch (err) { toast.error('Failed to set severity'); } finally { setIsSubmitting(false); }
    };

    if (isLoading) return <div className="py-32 flex flex-col items-center gap-4"><LoadingSpinner size="lg" /><span className="text-[10px] font-black text-indigo-400 uppercase">Synchronizing with secure vault...</span></div>;
    if (isError || !report) return <div className="py-32 flex flex-col items-center gap-6"><AlertCircle className="h-12 w-12 text-red-500" /><h2 className="text-xl font-black text-white uppercase">Access Denied or Report Not Found</h2><button onClick={() => navigate('/triage/queue')} className="btn-secondary px-8 font-black uppercase text-[10px]">Return to Queue</button></div>;
    if (!report.bugs?.length) return <div className="py-32 flex flex-col items-center gap-6"><AlertCircle className="h-12 w-12 text-amber-500" /><h2 className="text-xl font-black text-white uppercase">No Bug Data Found</h2><button onClick={() => navigate('/triage/queue')} className="btn-secondary px-8 font-black uppercase text-[10px]">Return to Queue</button></div>;

    const currentBug = report.bugs[activeBug];
    const triageInfo = report.triage?.[currentBug?.bug_id];

    return (
        <div className="flex flex-col gap-6 pb-20">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#111214] border border-white/5 rounded-[24px] px-6 py-4">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/triage/queue')} className="h-9 w-9 flex items-center justify-center rounded-xl bg-white/5 hover:bg-indigo-600/20 border border-white/5 text-zinc-400 hover:text-indigo-400 transition-all"><ArrowLeft className="h-4 w-4" /></button>
                    <div>
                        <h1 className="text-white font-black text-base uppercase tracking-tight">{report.title}</h1>
                        <div className="flex items-center gap-3 mt-1 text-[10px] font-black text-zinc-600 uppercase tracking-widest">
                            <span className="font-mono bg-black/40 px-2 py-0.5 rounded text-indigo-400 border border-indigo-500/20">REP-{report.report_id.substring(0,8)}</span>
                            <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-indigo-400/40" /> {new Date(report.submitted_at).toLocaleString()}</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <StatusBadge status={report.status} />
                    {report.is_paid && <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 text-emerald-400 text-[9px] font-black uppercase tracking-widest rounded-xl border border-emerald-500/20"><CheckCircle className="h-3 w-3" /> Bounty Paid</span>}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column (8 units) */}
                <div className="lg:col-span-8 space-y-6">
                    <BugDetailsPanel bugs={report.bugs} activeBug={activeBug} setActiveBug={setActiveBug} report={report} />
                    <AiAnalysisPanel currentBug={currentBug} triageInfo={triageInfo} similarBugs={similarBugs} isSimilarLoading={isSimilarLoading} />
                    <VpnActivityPanel vpnActivity={vpnActivity} isVpnLoading={isVpnLoading} />
                    <MessageThreadPanel messages={messages} input={messageInput} setInput={setMessageInput} onSend={() => msgMutation.mutate(messageInput)} isSending={msgMutation.isPending} endRef={messagesEndRef} />
                </div>

                {/* Right Column (4 units) */}
                <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
                    <ResearcherProfilePanel profile={report.researcher_profile} />
                    
                    {/* Triage Decision */}
                    <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-4">
                        <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest">Decision Terminal</h3>
                        {TERMINAL_STATUSES.includes(report.status) ? (
                            <div className="text-center py-4 bg-white/[0.02] border border-white/5 rounded-2xl text-[9px] font-black text-zinc-500 uppercase">Process finalized at status: {report.status}</div>
                        ) : (
                            <div className="grid grid-cols-2 gap-2">
                                <button onClick={() => handleDecision('ACCEPTED')} disabled={isSubmitting} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20 text-[10px] font-black uppercase">Accept</button>
                                <button onClick={() => handleDecision('REJECTED')} disabled={isSubmitting} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20 text-[10px] font-black uppercase">Reject</button>
                                <button onClick={() => handleDecision('NEEDS_INFO')} disabled={isSubmitting} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 text-[10px] font-black uppercase">Info</button>
                                <button onClick={() => handleDecision('DUPLICATE')} disabled={isSubmitting} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-orange-500/10 text-orange-400 border border-orange-500/30 hover:bg-orange-500/20 text-[10px] font-black uppercase">Dup</button>
                            </div>
                        )}
                        <textarea value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="Internal notes (staff only)..." rows={3} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-sm text-gray-300 placeholder:text-zinc-800 resize-none outline-none focus:border-indigo-500/50 transition-colors" />
                    </div>

                    {/* Severity Panel */}
                    <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-5">
                        <div className="flex items-center justify-between">
                            <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest">Severity Override</h3>
                            {triageInfo?.ai_cvss && <span className="px-2 py-1 bg-indigo-500/10 text-indigo-400 text-[9px] font-black rounded-lg border border-indigo-500/20 flex items-center gap-1"><Sparkles className="h-2.5 w-2.5" /> AI: {triageInfo.ai_cvss}</span>}
                        </div>
                        <div className="space-y-4">
                            <select value={selectedSeverity} onChange={(e) => setSelectedSeverity(e.target.value)} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-sm font-black text-white outline-none cursor-pointer">
                                <option value="NONE">NONE</option><option value="LOW">LOW</option><option value="MEDIUM">MEDIUM</option><option value="HIGH">HIGH</option><option value="CRITICAL">CRITICAL</option>
                            </select>
                            <div className="space-y-2">
                                <div className="flex justify-between text-[9px] font-black uppercase tracking-widest"><span className="text-zinc-600">CVSS v3</span><span className="text-white font-mono">{parseFloat(cvssScore).toFixed(1)}</span></div>
                                <input type="range" min="0" max="10" step="0.1" value={cvssScore} onChange={(e) => setCvssScore(e.target.value)} className="w-full accent-indigo-500 h-1.5 bg-white/5 rounded-full appearance-none cursor-pointer" />
                            </div>
                            <button onClick={handleSetSeverity} disabled={isSubmitting} className="w-full py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase transition-all disabled:opacity-40">Apply Severity</button>
                        </div>
                    </div>

                    {/* AI Verifier Mini */}
                    <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-4 overflow-hidden relative">
                        <div className="absolute -right-4 -top-4 opacity-[0.03]"><Bot size={120} /></div>
                        <h3 className="text-[10px] font-black text-purple-400 uppercase tracking-widest flex items-center gap-2"><Bot className="h-4 w-4" /> AI Verifier</h3>
                        {!currentBug.endpoint_url ? <div className="text-center py-4 text-zinc-700 font-black text-[9px] uppercase">No endpoint provided for verification.</div> : (
                           <div className="space-y-3">
                               <div className="text-[10px] font-mono text-cyan-400/80 break-all bg-black/40 p-2 rounded-lg border border-white/5">{currentBug.endpoint_url}</div>
                               {aiVerification && (
                                   <div className={`flex items-center justify-between p-2 rounded-lg border text-[9px] font-black uppercase ${AI_STATUS_STYLE[aiVerification.status]}`}>
                                       <span>{aiVerification.status.replace(/_/g,' ')}</span>
                                       {aiVerification.result && <span className={AI_RESULT_STYLE[aiVerification.result]}>{aiVerification.result}</span>}
                                   </div>
                               )}
                               <button disabled className="w-full py-3 bg-purple-600/10 text-purple-400 border border-purple-500/20 rounded-xl text-[9px] font-black uppercase opacity-60">Deploy Autopilot (Admin Required)</button>
                           </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
