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

// ─── Terminal status guard ────────────────────────────────────────────────────
const TERMINAL_STATUSES = ['ACCEPTED', 'REJECTED', 'RESOLVED', 'DISPUTED', 'DUPLICATE'];

// ─── AI Verification style maps ──────────────────────────────────────────────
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

// ─── Sub-component: Researcher Profile ───────────────────────────────────────
function ResearcherProfilePanel({ profile }) {
    if (!profile) return null;

    const reputationColor =
        profile.reputation_score >= 80 ? 'text-emerald-400' :
        profile.reputation_score >= 40 ? 'text-amber-400' : 'text-red-400';

    const reputationBg =
        profile.reputation_score >= 80 ? 'bg-emerald-500/10 border-emerald-500/20' :
        profile.reputation_score >= 40 ? 'bg-amber-500/10 border-amber-500/20' :
                                          'bg-red-500/10 border-red-500/20';

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-5">
            <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                <User className="h-4 w-4 text-indigo-400" />
                Researcher Profile
            </h3>

            <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-[18px] bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 text-xl font-black shrink-0">
                    {profile.full_name?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="min-w-0">
                    <div className="text-white font-black text-sm uppercase tracking-tight truncate">{profile.full_name}</div>
                    {profile.alias && (
                        <div className="text-indigo-400/60 text-[10px] font-black uppercase tracking-widest font-mono truncate">@{profile.alias}</div>
                    )}
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-2 py-0.5 bg-white/5 rounded-md border border-white/5">
                            {profile.experience_level}
                        </span>
                        <span className={`flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${profile.mfa_enabled ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-red-400 bg-red-500/10 border-red-500/20'}`}>
                            <ShieldCheck className="h-2.5 w-2.5" />
                            MFA {profile.mfa_enabled ? 'ON' : 'OFF'}
                        </span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
                <div className={`p-3 rounded-2xl border text-center ${reputationBg}`}>
                    <div className={`text-xl font-black tabular-nums ${reputationColor}`}>{profile.reputation_score}</div>
                    <div className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mt-1">Reputation</div>
                </div>
                <div className="p-3 rounded-2xl border border-white/5 bg-white/[0.02] text-center">
                    <div className="text-xl font-black text-white tabular-nums">{profile.past_submissions}</div>
                    <div className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mt-1">Submissions</div>
                </div>
                <div className="p-3 rounded-2xl border border-white/5 bg-white/[0.02] text-center">
                    <div className="text-xl font-black text-white tabular-nums">{profile.acceptance_rate}%</div>
                    <div className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mt-1">Accept Rate</div>
                </div>
            </div>
        </div>
    );
}

// ─── Sub-component: Bug Details ───────────────────────────────────────────────
function BugDetailsPanel({ bugs, activeBug, setActiveBug, currentBug, report }) {
    if (!currentBug) return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-12 flex flex-col items-center justify-center text-center">
            <FileText className="h-10 w-10 text-gray-700 mb-3" />
            <p className="text-sm font-black text-gray-600 uppercase tracking-widest">No bug data attached</p>
        </div>
    );

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-indigo-400" />
                    Bug Details
                </h3>
                {bugs.length > 1 && (
                    <div className="flex gap-1.5 overflow-x-auto">
                        {bugs.map((b, idx) => (
                            <button
                                key={b.bug_id}
                                onClick={() => setActiveBug(idx)}
                                className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest whitespace-nowrap transition-all border ${
                                    activeBug === idx
                                        ? 'bg-indigo-600 border-indigo-500 text-white'
                                        : 'bg-white/5 border-white/5 text-zinc-500 hover:text-white'
                                }`}
                            >
                                Bug #{idx + 1}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Bug header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/5">
                <div className="flex items-center gap-4">
                    <div className="h-12 w-12 bg-red-500/10 rounded-2xl flex items-center justify-center border border-red-500/20 shrink-0">
                        <ShieldAlert className="h-5 w-5 text-red-400" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-white font-black text-base uppercase tracking-tight truncate">{currentBug.bug_type}</div>
                        <div className="text-[10px] font-black font-mono text-indigo-400/50 uppercase tracking-widest truncate">{currentBug.asset_identifier || currentBug.affected_component}</div>
                    </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                    <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Researcher Claim</div>
                    <SeverityBadge severity={currentBug.reported_severity || 'NONE'} />
                </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
                <div className="text-[9px] font-black text-indigo-400/50 uppercase tracking-widest flex items-center gap-2">
                    <Terminal className="h-3 w-3" /> Description
                </div>
                <div className="bg-black/40 p-4 rounded-2xl border border-white/5 font-mono text-xs text-gray-400 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {currentBug.bug_description || 'No description provided.'}
                </div>
            </div>

            {/* Reproduction steps */}
            {currentBug.reproduction_steps && (
                <div className="space-y-2">
                    <div className="text-[9px] font-black text-indigo-400/50 uppercase tracking-widest flex items-center gap-2">
                        <Copy className="h-3 w-3" /> Reproduction Steps
                    </div>
                    <div className="bg-black/40 p-4 rounded-2xl border border-white/5 font-mono text-xs text-gray-400 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                        {currentBug.reproduction_steps}
                    </div>
                </div>
            )}

            {/* Metadata row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                {currentBug.cwe_type && (
                    <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                        <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">CWE Type</div>
                        <div className="text-xs font-black text-indigo-400 mt-1 font-mono">{currentBug.cwe_type}</div>
                    </div>
                )}
                {currentBug.endpoint_url && (
                    <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl col-span-2">
                        <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Endpoint URL</div>
                        <div className="text-xs font-black text-cyan-400 mt-1 font-mono truncate">{currentBug.endpoint_url}</div>
                    </div>
                )}
            </div>

            {/* Attachments */}
            {report.attachments?.length > 0 && (
                <div className="space-y-2">
                    <div className="text-[9px] font-black text-indigo-400/50 uppercase tracking-widest">Evidence Cache</div>
                    <div className="flex gap-2 flex-wrap">
                        {report.attachments.map((att) => (
                            <a
                                key={att.attachment_id}
                                href={`/static/${att.file_url}`}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-indigo-600/10 rounded-xl border border-white/5 text-[10px] text-zinc-400 hover:text-indigo-400 font-black uppercase tracking-widest transition-all"
                            >
                                <FileText className="h-3 w-3 shrink-0" />
                                <span className="truncate max-w-[100px]">{att.file_url.split('/').pop()}</span>
                            </a>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Sub-component: AI Analysis ───────────────────────────────────────────────
function AiAnalysisPanel({ currentBug, report, similarBugs, isSimilarLoading }) {
    const triageInfo = currentBug ? report?.triage?.[currentBug.bug_id] : null;
    const confidence = triageInfo?.ai_similarity != null ? (triageInfo.ai_similarity * 100).toFixed(1) : null;

    const similarForBug = similarBugs?.find(sb => sb.bug_id === currentBug?.bug_id)?.similar_bugs || [];

    const dupColor = (score) =>
        score >= 0.8 ? 'bg-red-500/20 text-red-400 border-red-500/30' :
        score >= 0.6 ? 'bg-orange-500/20 text-orange-400 border-orange-500/30' :
                       'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-6">
            <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-400" />
                AI Analysis
            </h3>

            {/* AI Severity + Confidence */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-[20px] bg-gradient-to-br from-indigo-500/10 to-transparent border border-indigo-500/20 space-y-2">
                    <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">AI Predicted Severity</div>
                    {triageInfo?.ai_severity ? (
                        <SeverityBadge severity={triageInfo.ai_severity} />
                    ) : (
                        <div className="text-sm font-black text-zinc-500 uppercase">Evaluating...</div>
                    )}
                    <div className="text-[9px] text-zinc-600 font-black uppercase tracking-widest flex items-center gap-1">
                        <Bot className="h-3 w-3 text-indigo-400/40" /> AI Suggestion
                    </div>
                </div>

                <div className="p-5 rounded-[20px] bg-white/[0.02] border border-white/5 space-y-3">
                    <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Confidence Score</div>
                    {confidence != null ? (
                        <>
                            <div className="text-2xl font-black text-white tabular-nums">{confidence}%</div>
                            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-indigo-500 rounded-full transition-all"
                                    style={{ width: `${Math.min(parseFloat(confidence), 100)}%` }}
                                />
                            </div>
                        </>
                    ) : (
                        <div className="text-sm font-black text-zinc-600 uppercase">N/A</div>
                    )}
                </div>
            </div>

            {/* AI Summary */}
            {triageInfo?.ai_summary && (
                <div className="space-y-2">
                    <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                        <ShieldCheck className="h-3 w-3 text-emerald-400" /> Executive Summary
                    </div>
                    <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl text-xs text-gray-400 leading-relaxed">
                        {triageInfo.ai_summary}
                    </div>
                </div>
            )}

            {/* Duplicate Detection */}
            <div className="space-y-3">
                <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Duplicate Detection</div>
                {isSimilarLoading ? (
                    <div className="flex justify-center py-4"><LoadingSpinner size="sm" /></div>
                ) : similarForBug.length > 0 ? (
                    <div className="space-y-2">
                        {similarForBug.map((sim, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                                <div className="text-xs font-black text-zinc-400 font-mono">
                                    BUG_{sim.similar_bug_id.substring(0, 10).toUpperCase()}
                                </div>
                                <span className={`text-[9px] font-black px-2.5 py-1 rounded-lg border ${dupColor(sim.score)}`}>
                                    {(sim.score * 100).toFixed(0)}% Match
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-xs text-zinc-600 font-black uppercase tracking-widest py-3 text-center">
                        No duplicates detected
                    </div>
                )}
            </div>
        </div>
    );
}

// ─── Sub-component: VPN Activity ──────────────────────────────────────────────
function VpnActivityPanel({ vpnActivity, isVpnLoading }) {
    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-5">
            <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                <Activity className="h-4 w-4 text-cyan-400" />
                VPN Activity at Submission
            </h3>

            {isVpnLoading ? (
                <div className="flex justify-center py-6"><LoadingSpinner size="sm" /></div>
            ) : !vpnActivity ? (
                <p className="text-xs text-zinc-600 font-black uppercase text-center py-4">Could not load VPN data.</p>
            ) : vpnActivity.sessions?.length === 0 ? (
                <div className="flex items-start gap-3 p-4 rounded-2xl border border-yellow-500/30 bg-yellow-500/10">
                    <TriangleAlert className="h-4 w-4 text-yellow-400 mt-0.5 shrink-0" />
                    <div>
                        <p className="text-sm font-black text-yellow-300 uppercase tracking-tight">No VPN Sessions Found</p>
                        <p className="text-[10px] text-yellow-200/50 font-bold mt-1">
                            No sessions in ±2hr window around {new Date(vpnActivity.reference_time).toLocaleString()}
                        </p>
                    </div>
                </div>
            ) : (
                <div className="space-y-3">
                    {vpnActivity.sessions.map((s) => {
                        const hasAnomalies = s.anomaly_flags?.length > 0;
                        const duration = s.duration_seconds
                            ? `${Math.floor(s.duration_seconds / 60)}m ${s.duration_seconds % 60}s`
                            : s.disconnected_at ? '—' : 'Active';
                        return (
                            <div
                                key={s.session_id}
                                className={`p-4 rounded-2xl border space-y-3 text-xs ${hasAnomalies ? 'border-red-500/30 bg-red-500/[0.05]' : 'border-white/5 bg-white/[0.02]'}`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 font-black text-white">
                                        {s.disconnected_at
                                            ? <WifiOff className="h-3.5 w-3.5 text-zinc-500" />
                                            : <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                                        }
                                        <span className="font-mono text-cyan-300">{s.assigned_vpn_ip}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-md border ${s.mfa_verified ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-red-400 bg-red-500/10 border-red-500/20'}`}>
                                            MFA {s.mfa_verified ? '✓' : '✗'}
                                        </span>
                                        {hasAnomalies && (
                                            <span className="flex items-center gap-1 text-[9px] font-black text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-md">
                                                <ShieldAlert className="h-3 w-3" />
                                                {s.anomaly_flags.length} anomal{s.anomaly_flags.length === 1 ? 'y' : 'ies'}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-2 text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                                    <div>Connected<br /><span className="text-zinc-300 normal-case">{new Date(s.connected_at).toLocaleTimeString()}</span></div>
                                    <div>Duration<br /><span className="text-zinc-300 normal-case">{duration}</span></div>
                                    {s.bytes_transferred > 0 && (
                                        <div>Transferred<br /><span className="text-zinc-300 normal-case">{(s.bytes_transferred / 1024).toFixed(1)} KB</span></div>
                                    )}
                                </div>

                                {hasAnomalies && (
                                    <div className="space-y-1 pt-2 border-t border-red-500/10">
                                        {s.anomaly_flags.map((f, i) => (
                                            <div key={i} className="flex items-center gap-2 text-[10px] text-red-300 font-mono">
                                                <AlertCircle className="h-3 w-3 shrink-0 text-red-400" />
                                                {f.rule} <span className="text-red-500/60">({f.severity})</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

// ─── Sub-component: Message Thread ────────────────────────────────────────────
function MessageThreadPanel({ messages, messageInput, setMessageInput, onSend, isSending, messagesEndRef }) {
    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-4">
            <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-indigo-400" />
                Researcher Communication
            </h3>

            <div className="flex flex-col gap-3 max-h-72 overflow-y-auto pr-1">
                {messages.length === 0 ? (
                    <p className="text-xs text-zinc-600 font-black uppercase text-center py-8">
                        No messages yet — start the conversation with the researcher.
                    </p>
                ) : (
                    messages.map((msg) => (
                        <div
                            key={msg.message_id}
                            className={`flex flex-col gap-1 ${msg.is_from_triage ? 'items-end' : 'items-start'}`}
                        >
                            <div className="flex items-center gap-2 text-[9px] text-zinc-600 font-black uppercase tracking-widest">
                                <span>{msg.is_from_triage ? `You · ${msg.sender_name}` : `Researcher · ${msg.sender_name}`}</span>
                                <span className="font-mono normal-case text-zinc-700">{new Date(msg.created_at).toLocaleTimeString()}</span>
                            </div>
                            <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                                msg.is_from_triage
                                    ? 'bg-indigo-600/20 border border-indigo-500/30 text-indigo-100 rounded-tr-sm'
                                    : 'bg-white/5 border border-white/8 text-gray-300 rounded-tl-sm'
                            }`}>
                                {msg.content}
                            </div>
                        </div>
                    ))
                )}
                <div ref={messagesEndRef} />
            </div>

            <div className="flex gap-2 pt-2 border-t border-white/5">
                <input
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend(); } }}
                    placeholder="Message researcher..."
                    className="flex-1 bg-black/40 border border-white/5 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-700 outline-none focus:border-indigo-500/50 transition-colors"
                />
                <button
                    onClick={onSend}
                    disabled={isSending || !messageInput.trim()}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                    {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
            </div>
        </div>
    );
}

// ─── Sub-component: Triage Actions ────────────────────────────────────────────
function TriageActionsPanel({ report, reviewComment, setReviewComment, isSubmitting, onDecision }) {
    const isTerminal = TERMINAL_STATUSES.includes(report.status);

    const DECISIONS = [
        { action: 'ACCEPTED',   label: 'Accept',     icon: CheckCircle, color: 'emerald' },
        { action: 'REJECTED',   label: 'Reject',     icon: XCircle,     color: 'red'     },
        { action: 'NEEDS_INFO', label: 'Needs Info', icon: AlertCircle, color: 'amber'   },
        { action: 'DUPLICATE',  label: 'Duplicate',  icon: Copy,        color: 'orange'  },
    ];

    const btnClass = {
        emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20',
        red:     'bg-red-500/10     text-red-400     border-red-500/30     hover:bg-red-500/20',
        amber:   'bg-amber-500/10   text-amber-400   border-amber-500/30   hover:bg-amber-500/20',
        orange:  'bg-orange-500/10  text-orange-400  border-orange-500/30  hover:bg-orange-500/20',
    };

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-4">
            <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest">Triage Decision</h3>

            {isTerminal ? (
                <div className="text-center py-3 text-[10px] font-black text-zinc-500 uppercase tracking-widest bg-white/[0.02] border border-white/5 rounded-2xl">
                    Report is {report.status} — no further actions
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-2">
                    {DECISIONS.map(({ action, label, icon: Icon, color }) => (
                        <button
                            key={action}
                            onClick={() => onDecision(action)}
                            disabled={isSubmitting}
                            className={`flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border transition-all disabled:opacity-40 ${btnClass[color]}`}
                        >
                            {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Icon className="h-3.5 w-3.5" />}
                            {label}
                        </button>
                    ))}
                </div>
            )}

            <div className="space-y-2">
                <label className="block text-[9px] font-black text-zinc-600 uppercase tracking-widest">Internal Notes</label>
                <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    rows={3}
                    placeholder="Optional notes visible only to triage team..."
                    className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-sm text-gray-300 placeholder:text-zinc-700 resize-none outline-none focus:border-indigo-500/50 transition-colors"
                />
            </div>
        </div>
    );
}

// ─── Sub-component: Severity Override ─────────────────────────────────────────
function SeverityPanel({ currentBug, report, selectedSeverity, setSelectedSeverity, cvssScore, setCvssScore, onSave, isSubmitting }) {
    const triageInfo = report?.triage?.[currentBug?.bug_id];

    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest">Severity Override</h3>
                {triageInfo?.ai_cvss && (
                    <span className="flex items-center gap-1 text-[9px] font-black text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-1 rounded-lg">
                        <Sparkles className="h-2.5 w-2.5" /> AI: {triageInfo.ai_cvss}
                    </span>
                )}
            </div>

            <div className="space-y-3">
                <div>
                    <label className="block text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-1.5">Final Severity</label>
                    <select
                        value={selectedSeverity}
                        onChange={(e) => setSelectedSeverity(e.target.value)}
                        className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-sm font-black text-white outline-none focus:border-indigo-500/50 transition-colors appearance-none"
                    >
                        <option value="NONE">None</option>
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="CRITICAL">Critical</option>
                    </select>
                </div>

                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">CVSS v3 Score</label>
                        <span className="text-sm font-black text-white tabular-nums">{parseFloat(cvssScore || 0).toFixed(1)}</span>
                    </div>
                    <input
                        type="range" min="0" max="10" step="0.1"
                        value={cvssScore || 0}
                        onChange={(e) => setCvssScore(e.target.value)}
                        className="w-full accent-indigo-500"
                    />
                    <div className="flex justify-between text-[8px] font-black text-zinc-700 mt-1">
                        <span>0.0</span><span>5.0</span><span>10.0</span>
                    </div>
                </div>

                <button
                    onClick={onSave}
                    disabled={isSubmitting}
                    className="w-full py-3 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-40"
                >
                    {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin mx-auto" /> : 'Save Severity'}
                </button>
            </div>
        </div>
    );
}

// ─── Sub-component: AI Verifier ───────────────────────────────────────────────
function AiVerifierPanel({ currentBug, aiVerification, onDeployVerify, onVpnTest, isDeployPending, isVpnTestPending }) {
    return (
        <div className="bg-[#111214] border border-white/5 rounded-[24px] p-6 space-y-4">
            <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                <Bot className="h-4 w-4 text-purple-400" />
                AI Verifier
            </h3>

            {!currentBug?.endpoint_url ? (
                <p className="text-xs text-zinc-600 font-black uppercase text-center py-3">
                    No endpoint URL on this bug — cannot deploy
                </p>
            ) : aiVerification ? (
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Status</span>
                        <span className={`text-[9px] font-black px-2.5 py-1 rounded-lg border ${AI_STATUS_STYLE[aiVerification.status] || 'bg-gray-500/20 text-gray-400 border-gray-500/30'}`}>
                            {aiVerification.status.replace(/_/g, ' ')}
                            {aiVerification.status === 'RUNNING' && <Loader2 className="inline ml-1 h-3 w-3 animate-spin" />}
                        </span>
                    </div>
                    {aiVerification.result && (
                        <div className="flex items-center justify-between">
                            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Result</span>
                            <span className={`text-xs font-black ${AI_RESULT_STYLE[aiVerification.result] || 'text-gray-400'}`}>
                                {aiVerification.result}
                            </span>
                        </div>
                    )}
                    {aiVerification.result_response_snippet && (
                        <div className="bg-black/40 p-3 rounded-xl text-xs font-mono text-gray-400 leading-relaxed max-h-24 overflow-y-auto border border-white/5">
                            {aiVerification.result_response_snippet}
                        </div>
                    )}
                    {aiVerification.error_message && (
                        <p className="text-xs text-red-400 font-black">{aiVerification.error_message}</p>
                    )}
                </div>
            ) : (
                <div className="space-y-2">
                    <div className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Endpoint</div>
                    <div className="text-xs font-mono text-cyan-400 break-all bg-black/40 p-2 rounded-lg border border-white/5">
                        {currentBug.endpoint_url}
                    </div>
                </div>
            )}

            <div className="space-y-2 pt-1">
                <button
                    onClick={onDeployVerify}
                    disabled={isDeployPending || !currentBug?.endpoint_url || !!aiVerification}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-purple-600/10 hover:bg-purple-600/20 text-purple-400 border border-purple-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-40"
                >
                    {isDeployPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bot className="h-3.5 w-3.5" />}
                    Deploy AI Verifier
                </button>
                <button
                    onClick={onVpnTest}
                    disabled={isVpnTestPending || !currentBug?.endpoint_url}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-cyan-600/10 hover:bg-cyan-600/20 text-cyan-400 border border-cyan-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-40"
                >
                    {isVpnTestPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wifi className="h-3.5 w-3.5" />}
                    AI VPN Tunnel Test
                </button>
                <p className="text-[9px] text-zinc-700 font-black text-center uppercase tracking-widest">Requires admin approval</p>
            </div>
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function TriageReportDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const [activeBug, setActiveBug] = useState(0);
    const [reviewComment, setReviewComment] = useState('');
    const [selectedSeverity, setSelectedSeverity] = useState('');
    const [cvssScore, setCvssScore] = useState('');
    const [messageInput, setMessageInput] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const messagesEndRef = useRef(null);

    // ── Queries ────────────────────────────────────────────────────────────────
    const { data: report, isLoading, isError, error } = useQuery({
        queryKey: ['report', id],
        queryFn: () => reportsApi.get(id).then(r => r.data),
        retry: false,
    });

    const { data: vpnActivity, isLoading: isVpnLoading } = useQuery({
        queryKey: ['reportVpnActivity', id],
        queryFn: async () => {
            try { return (await triageApi.getVpnActivity(id)).data; } catch { return null; }
        },
        enabled: !!report,
    });

    const { data: similarBugs, isLoading: isSimilarLoading } = useQuery({
        queryKey: ['similarBugs', id],
        queryFn: async () => {
            try { return (await triageApi.getSimilar(id)).data; } catch { return []; }
        },
        enabled: !!report,
    });

    const currentBugId = report?.bugs?.[activeBug]?.bug_id;

    const { data: aiVerification } = useQuery({
        queryKey: ['aiVerification', currentBugId],
        queryFn: async () => {
            if (!currentBugId) return null;
            try { return (await triageApi.getAiVerificationForBug(currentBugId)).data; } catch { return null; }
        },
        enabled: !!currentBugId,
        refetchInterval: (query) => query.state.data?.status === 'RUNNING' ? 10000 : false,
    });

    const { data: messages = [] } = useQuery({
        queryKey: ['triageMessages', id],
        queryFn: () => triageApi.getMessages(id).then(r => r.data),
        enabled: !!report,
        refetchInterval: 15000,
    });

    // Sync severity controls when active bug changes
    useEffect(() => {
        const bug = report?.bugs?.[activeBug];
        if (bug) {
            setSelectedSeverity(bug.final_severity || bug.reported_severity || 'NONE');
            setCvssScore(bug.final_cvss_score ?? report?.triage?.[bug.bug_id]?.ai_cvss ?? 0);
        }
    }, [activeBug, report]);

    // Scroll messages to bottom on update
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // ── Mutations ──────────────────────────────────────────────────────────────
    const sendMessageMutation = useMutation({
        mutationFn: (content) => triageApi.sendMessage(id, { content }),
        onSuccess: () => {
            setMessageInput('');
            queryClient.invalidateQueries({ queryKey: ['triageMessages', id] });
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to send message'),
    });

    const deployVerifyMutation = useMutation({
        mutationFn: (bugId) => triageApi.deployAiVerify(id, { bug_id: bugId }),
        onSuccess: () => {
            toast.success('AI verification request submitted — pending admin approval');
            queryClient.invalidateQueries({ queryKey: ['aiVerification', currentBugId] });
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to deploy AI verifier'),
    });

    const vpnTestMutation = useMutation({
        mutationFn: (bugId) => triageApi.vpnTest(bugId),
        onSuccess: (res) => toast.info(`VPN Test: ${res.data.result}`),
        onError: (err) => toast.error(err.userMessage || 'VPN Test failed'),
    });

    // ── Handlers ───────────────────────────────────────────────────────────────
    const handleDecision = async (action) => {
        try {
            setIsSubmitting(true);
            await triageApi.review(id, { action, comment: reviewComment });
            toast.success(`Report ${action.replace('_', ' ').toLowerCase()}`);
            queryClient.invalidateQueries({ queryKey: ['report', id] });
            queryClient.invalidateQueries({ queryKey: ['triageQueue'] });
            setReviewComment('');
        } catch (err) {
            toast.error(err.userMessage || 'Failed to update report');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSetSeverity = async () => {
        const bug = report?.bugs?.[activeBug];
        if (!bug) return;
        try {
            setIsSubmitting(true);
            await triageApi.setSeverity(id, {
                bug_id: bug.bug_id,
                final_severity: selectedSeverity,
                final_cvss_score: parseFloat(cvssScore),
            });
            toast.success('Severity updated');
            queryClient.invalidateQueries({ queryKey: ['report', id] });
        } catch (err) {
            toast.error(err.userMessage || 'Failed to set severity');
        } finally {
            setIsSubmitting(false);
        }
    };

    // ── Loading / Error states ─────────────────────────────────────────────────
    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-32 gap-4">
                <LoadingSpinner size="lg" />
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Loading report data...</span>
            </div>
        );
    }

    if (isError || !report) {
        return (
            <div className="flex flex-col items-center justify-center py-32 text-center gap-4">
                <AlertCircle className="h-12 w-12 text-red-500" />
                <h2 className="text-xl font-black text-white uppercase">Error Loading Report</h2>
                <p className="text-gray-400 text-sm max-w-md">{error?.response?.data?.detail || 'Report not found or access denied.'}</p>
                <button
                    onClick={() => navigate('/triage/queue')}
                    className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all mt-2"
                >
                    Return to Queue
                </button>
            </div>
        );
    }

    const bugs = report.bugs || [];
    const currentBug = bugs[activeBug] || null;

    return (
        <div className="flex flex-col gap-6 pb-20">

            {/* ── HEADER ─────────────────────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#111214] border border-white/5 rounded-[24px] px-6 py-4">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/triage/queue')}
                        className="h-9 w-9 flex items-center justify-center rounded-xl bg-white/5 hover:bg-indigo-600/20 border border-white/5 text-zinc-400 hover:text-indigo-400 transition-all shrink-0"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="min-w-0">
                        <h1 className="text-white font-black text-base uppercase tracking-tight truncate">{report.title}</h1>
                        <div className="flex flex-wrap items-center gap-3 mt-1 text-[10px] font-black text-zinc-600 uppercase tracking-widest">
                            <span className="font-mono bg-black/40 px-2 py-0.5 rounded text-indigo-400 border border-indigo-500/20">
                                REP-{report.report_id.substring(0, 8)}
                            </span>
                            <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3 text-indigo-400/40" />
                                {new Date(report.submitted_at || report.created_at).toLocaleString()}
                            </span>
                        </div>
                    </div>
                </div>
                <StatusBadge status={report.status} />
            </div>

            {/* ── TWO-COLUMN LAYOUT ──────────────────────────────────────────── */}
            <div className="flex flex-col lg:flex-row gap-6 lg:items-start">

                {/* LEFT COLUMN */}
                <div className="flex-1 flex flex-col gap-6 min-w-0">
                    <ResearcherProfilePanel profile={report.researcher_profile} />
                    <BugDetailsPanel
                        bugs={bugs}
                        activeBug={activeBug}
                        setActiveBug={setActiveBug}
                        currentBug={currentBug}
                        report={report}
                    />
                    <AiAnalysisPanel
                        currentBug={currentBug}
                        report={report}
                        similarBugs={similarBugs}
                        isSimilarLoading={isSimilarLoading}
                    />
                    <VpnActivityPanel vpnActivity={vpnActivity} isVpnLoading={isVpnLoading} />
                    <MessageThreadPanel
                        messages={messages}
                        messageInput={messageInput}
                        setMessageInput={setMessageInput}
                        onSend={() => { if (messageInput.trim()) sendMessageMutation.mutate(messageInput.trim()); }}
                        isSending={sendMessageMutation.isPending}
                        messagesEndRef={messagesEndRef}
                    />
                </div>

                {/* RIGHT COLUMN (sticky) */}
                <div className="w-full lg:w-[380px] flex flex-col gap-5 lg:sticky lg:top-4">
                    <TriageActionsPanel
                        report={report}
                        reviewComment={reviewComment}
                        setReviewComment={setReviewComment}
                        isSubmitting={isSubmitting}
                        onDecision={handleDecision}
                    />
                    {currentBug && (
                        <SeverityPanel
                            currentBug={currentBug}
                            report={report}
                            selectedSeverity={selectedSeverity}
                            setSelectedSeverity={setSelectedSeverity}
                            cvssScore={cvssScore}
                            setCvssScore={setCvssScore}
                            onSave={handleSetSeverity}
                            isSubmitting={isSubmitting}
                        />
                    )}
                    {currentBug && (
                        <AiVerifierPanel
                            currentBug={currentBug}
                            aiVerification={aiVerification}
                            onDeployVerify={() => deployVerifyMutation.mutate(currentBug.bug_id)}
                            onVpnTest={() => vpnTestMutation.mutate(currentBug.bug_id)}
                            isDeployPending={deployVerifyMutation.isPending}
                            isVpnTestPending={vpnTestMutation.isPending}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}
