import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { reportsApi, programsApi } from '../../../api';
import { PageHeader, StatusBadge, SeverityBadge, EmptyState, EncryptButton } from '../../../components/common';
import {
    FileText, CheckCircle, XCircle, AlertTriangle, Shield, Zap,
    Fingerprint, Activity, Database, Loader2, Search, Download,
    ChevronLeft, Bug, Clock, User, Target, Code2, Layers,
    FlaskConical, Lightbulb, Eye, Lock, Unlock, Calendar, Brain,
    ShieldCheck, TrendingUp,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { PremiumStatBox, PremiumShimmer, PremiumDropdown } from '../../../components/PremiumUI';
import { formatMoney } from '../../../utils/money';

// ── Severity helpers ──────────────────────────────────────────────────────────
const SEV_RING = {
    CRITICAL: 'border-red-500/30 bg-red-500/5',
    HIGH:     'border-orange-500/30 bg-orange-500/5',
    MEDIUM:   'border-yellow-500/30 bg-yellow-500/5',
    LOW:      'border-blue-500/30 bg-blue-500/5',
    NONE:     'border-white/10 bg-white/[0.02]',
};
const SEV_TEXT = {
    CRITICAL: 'text-red-400',
    HIGH:     'text-orange-400',
    MEDIUM:   'text-yellow-400',
    LOW:      'text-blue-400',
    NONE:     'text-gray-500',
};
const SEV_DOT = {
    CRITICAL: 'bg-red-400',
    HIGH:     'bg-orange-400',
    MEDIUM:   'bg-yellow-400',
    LOW:      'bg-blue-400',
    NONE:     'bg-gray-600',
};

function topSeverity(bugs) {
    for (const s of ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE']) {
        if (bugs?.some(b => (b.final_severity || b.reported_severity) === s)) return s;
    }
    return null;
}

function severityCounts(bugs) {
    const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    (bugs || []).forEach(b => {
        const s = b.final_severity || b.reported_severity;
        if (s && s !== 'NONE' && counts[s] !== undefined) counts[s]++;
    });
    return counts;
}

// Mini severity breakdown bar — shows C/H/M/L counts inline
function SeverityBar({ bugs, compact = false }) {
    const c = severityCounts(bugs);
    const items = [
        { key: 'CRITICAL', label: 'C', color: 'bg-red-500',    text: 'text-red-400',    border: 'border-red-500/30'    },
        { key: 'HIGH',     label: 'H', color: 'bg-orange-500', text: 'text-orange-400', border: 'border-orange-500/30' },
        { key: 'MEDIUM',   label: 'M', color: 'bg-yellow-500', text: 'text-yellow-400', border: 'border-yellow-500/30' },
        { key: 'LOW',      label: 'L', color: 'bg-blue-500',   text: 'text-blue-400',   border: 'border-blue-500/30'   },
    ].filter(i => c[i.key] > 0);

    if (items.length === 0) return null;

    if (compact) {
        return (
            <div className="flex items-center gap-1">
                {items.map(({ key, label, color, text, border }) => (
                    <div key={key} className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md border ${border} bg-black/30`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${color}`} />
                        <span className={`text-[9px] font-black ${text}`}>{c[key]}{label}</span>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="flex items-center gap-2 flex-wrap">
            {items.map(({ key, label, color, text, border }) => (
                <div key={key} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${border} bg-black/30`}>
                    <span className={`h-2 w-2 rounded-full ${color}`} />
                    <span className={`text-[10px] font-black uppercase tracking-[0.1em] ${text}`}>
                        {c[key]} {key}
                    </span>
                </div>
            ))}
        </div>
    );
}

// ── AI triage verdict pill ────────────────────────────────────────────────────
function AIPill({ triage }) {
    if (!triage) return null;
    const verified = triage.triage_decision === 'ACCEPTED';
    return (
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-[0.1em] whitespace-nowrap ${verified ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-amber-500/10 border-amber-500/20 text-amber-400'}`}>
            <Brain size={9} />
            AI {triage.triage_decision || 'PENDING'}
            {triage.ai_cvss && <span className="opacity-60 ml-0.5">· {triage.ai_cvss}</span>}
        </div>
    );
}

// ── Report list card ──────────────────────────────────────────────────────────
function ReportCard({ report, onClick }) {
    const sev = topSeverity(report.bugs);
    const bugCount = report.bugs?.length || report.total_bugs_submitted || 0;
    const topBugTriage = report.bugs?.find(b => b.triage)?.triage;

    return (
        <button onClick={onClick}
            className="reveal-up group w-full text-left relative bg-[#111214] border border-white/5 p-6 rounded-[28px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_12px_40px_rgba(0,0,0,0.5)] hover:-translate-y-0.5">
            <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-500/5 blur-[40px] group-hover:bg-indigo-500/10 transition-all pointer-events-none" />

            <div className="flex items-start justify-between gap-4 relative z-10">
                {/* Icon + title + meta */}
                <div className="flex items-start gap-4 min-w-0 flex-1">
                    <div className={`w-11 h-11 rounded-[16px] flex items-center justify-center border shrink-0 mt-0.5 ${sev ? SEV_RING[sev] : 'bg-indigo-500/10 border-indigo-500/20'}`}>
                        <FileText size={16} className={sev ? SEV_TEXT[sev] : 'text-indigo-400'} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold text-white uppercase tracking-tight leading-snug mb-2 group-hover:text-indigo-400 transition-colors line-clamp-2">
                            {report.title}
                        </h3>
                        {/* Researcher · Date · Program */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3">
                            <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.1em] text-indigo-400">
                                <Fingerprint size={9} /> {report.researcher_alias || '—'}
                            </span>
                            <span className="text-gray-500">·</span>
                            <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.1em] text-gray-300">
                                <Calendar size={9} className="text-gray-500" />
                                {report.submitted_at ? format(new Date(report.submitted_at), 'MMM d, yyyy') : '—'}
                            </span>
                            <span className="text-gray-500">·</span>
                            <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-300 truncate max-w-[180px]">
                                {report.program_title || '—'}
                            </span>
                        </div>
                        {/* AI pill row */}
                        {topBugTriage && <AIPill triage={topBugTriage} />}
                    </div>
                </div>

                {/* Right: status + severity breakdown + bug count */}
                <div className="flex flex-col items-end gap-2 shrink-0">
                    <StatusBadge status={report.status} />
                    <SeverityBar bugs={report.bugs} compact />
                    <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400 flex items-center gap-1">
                        <Bug size={9} /> {bugCount} bug{bugCount !== 1 ? 's' : ''}
                    </span>
                </div>
            </div>
        </button>
    );
}

// ── Bug expandable card ───────────────────────────────────────────────────────
function BugCard({ bug, index }) {
    const [open, setOpen] = useState(false);
    const sev = bug.final_severity || bug.reported_severity;
    const t = bug.triage;

    return (
        <div className={`rounded-[20px] border overflow-hidden transition-all ${SEV_RING[sev] || 'border-white/10 bg-white/[0.02]'}`}>
            {/* Header row */}
            <button onClick={() => setOpen(v => !v)}
                className="w-full flex items-center gap-4 p-5 text-left group">
                <div className={`w-7 h-7 rounded-xl flex items-center justify-center text-[10px] font-black shrink-0 border ${SEV_RING[sev]} ${SEV_TEXT[sev]}`}>
                    {index + 1}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-white uppercase tracking-tight leading-none mb-1 truncate group-hover:text-indigo-400 transition-colors">
                        {bug.bug_title}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-500">
                        {bug.bug_type}{bug.cwe_type ? ` · ${bug.cwe_type}` : ''}
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                    <SeverityBadge severity={sev} />
                    {bug.final_cvss_score && (
                        <span className="text-[10px] font-black text-white bg-white/5 border border-white/10 rounded-lg px-2 py-1">
                            CVSS {bug.final_cvss_score}
                        </span>
                    )}
                    {t && <AIPill triage={t} />}
                    <StatusBadge status={bug.status} />
                    <Eye size={13} className={`transition-colors ${open ? 'text-indigo-400' : 'text-gray-600'}`} />
                </div>
            </button>

            {open && (
                <div className="px-5 pb-5 space-y-5 border-t border-white/5 pt-4">
                    {/* AI summary box */}
                    {t?.ai_summary && (
                        <div className="flex items-start gap-3 p-4 bg-emerald-500/5 border border-emerald-500/15 rounded-xl">
                            <Brain size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                            <div>
                                <div className="text-[9px] font-black uppercase tracking-[0.15em] text-emerald-400/70 mb-1">AI Analysis</div>
                                <p className="text-xs font-medium text-emerald-300/80 leading-relaxed">{t.ai_summary}</p>
                                {t.ai_similarity != null && (
                                    <div className="mt-2 flex items-center gap-2">
                                        <TrendingUp size={10} className="text-emerald-400/50" />
                                        <span className="text-[10px] font-bold text-emerald-400/50 uppercase tracking-widest">
                                            Similarity Score: {(t.ai_similarity * 100).toFixed(0)}%
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {bug.bug_summary && (
                        <div>
                            <div className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-500 mb-1.5 flex items-center gap-1.5"><Zap size={9} /> Summary</div>
                            <p className="text-xs font-medium text-gray-300 leading-relaxed">{bug.bug_summary}</p>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {bug.asset_domain && (
                            <div>
                                <div className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-500 mb-1.5 flex items-center gap-1.5"><Target size={9} /> Asset</div>
                                <code className="text-xs font-mono text-indigo-400">{bug.asset_domain}</code>
                            </div>
                        )}
                        {bug.affected_component && (
                            <div>
                                <div className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-500 mb-1.5 flex items-center gap-1.5"><Code2 size={9} /> Endpoint</div>
                                <code className="text-xs font-mono text-indigo-400 break-all">{bug.affected_component}</code>
                            </div>
                        )}
                        {bug.vulnerable_parameter && (
                            <div>
                                <div className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-500 mb-1.5 flex items-center gap-1.5"><Layers size={9} /> Parameter</div>
                                <code className="text-xs font-mono text-yellow-400/80">{bug.vulnerable_parameter}</code>
                            </div>
                        )}
                    </div>

                    {bug.reproduction_steps && (
                        <div>
                            <div className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-500 mb-1.5 flex items-center gap-1.5"><FlaskConical size={9} /> Reproduction Steps</div>
                            <pre className="text-xs font-mono text-gray-300 whitespace-pre-wrap bg-black/40 border border-white/5 rounded-xl p-4 leading-relaxed">{bug.reproduction_steps}</pre>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {bug.impact && (
                            <div>
                                <div className="text-[9px] font-black uppercase tracking-[0.15em] text-red-400/60 mb-1.5 flex items-center gap-1.5"><AlertTriangle size={9} /> Impact</div>
                                <p className="text-xs font-medium text-red-300/80 leading-relaxed">{bug.impact}</p>
                            </div>
                        )}
                        {bug.recommendation && (
                            <div>
                                <div className="text-[9px] font-black uppercase tracking-[0.15em] text-emerald-400/60 mb-1.5 flex items-center gap-1.5"><Lightbulb size={9} /> Fix</div>
                                <p className="text-xs font-medium text-emerald-300/80 leading-relaxed">{bug.recommendation}</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

// ── Detail view ───────────────────────────────────────────────────────────────
function ReportDetail({ report, onBack, onAccept, onReject, onExportPdf, exportingId }) {
    const [rejectMode, setRejectMode] = useState(false);
    const [rejectionReason, setRejectionReason] = useState('');
    const [rejecting, setRejecting] = useState(false);
    const sev = topSeverity(report.bugs);

    const submitReject = async () => {
        if (!rejectionReason.trim()) { toast.error('Rejection reason required.'); return; }
        setRejecting(true);
        await onReject(report.report_id, rejectionReason);
        setRejecting(false);
    };

    return (
        <div className="space-y-6 pb-20">
            {/* Nav bar */}
            <div className="flex items-center gap-3">
                <button onClick={onBack}
                    className="flex items-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-black uppercase tracking-widest text-gray-400 hover:text-white transition-all">
                    <ChevronLeft size={14} /> Reports
                </button>
                <div className="h-px flex-1 bg-white/5" />
                <button onClick={() => onExportPdf(report.report_id)} disabled={exportingId === report.report_id}
                    className="flex items-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-black uppercase tracking-widest text-gray-400 hover:text-white transition-all disabled:opacity-40">
                    {exportingId === report.report_id ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                    PDF
                </button>
            </div>

            <div className="relative bg-[#111214] border border-white/5 rounded-[32px] overflow-hidden">
                <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 blur-[100px] pointer-events-none" />

                {/* Header */}
                <div className="relative z-10 p-8 border-b border-white/5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
                        <div className="flex items-start gap-4">
                            <div className={`w-12 h-12 rounded-[18px] flex items-center justify-center border shrink-0 ${sev ? SEV_RING[sev] : 'bg-indigo-500/10 border-indigo-500/20'}`}>
                                <Shield size={22} className={sev ? SEV_TEXT[sev] : 'text-indigo-400'} />
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold text-white uppercase tracking-tighter leading-tight mb-2">{report.title}</h2>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                    <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-indigo-400">
                                        <Fingerprint size={10} /> {report.researcher_alias || '—'}
                                    </span>
                                    <span className="text-gray-500">·</span>
                                    <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gray-300">
                                        <Clock size={10} className="text-gray-500" />
                                        {report.submitted_at ? format(new Date(report.submitted_at), 'MMM d, yyyy') : '—'}
                                    </span>
                                    <span className="text-gray-500">·</span>
                                    <span className="text-xs font-bold uppercase tracking-widest text-gray-300">{report.program_title}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-col items-end gap-2 shrink-0">
                            <StatusBadge status={report.status} />
                            <SeverityBar bugs={report.bugs} />
                        </div>
                    </div>
                </div>

                {/* Quality scores */}
                {report.quality_score_overall != null && (
                    <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 divide-x divide-white/5 border-b border-white/5">
                        {[
                            { label: 'Overall', value: report.quality_score_overall },
                            { label: 'Reproducibility', value: report.quality_score_reproducibility },
                            { label: 'Evidence', value: report.quality_score_evidence },
                            { label: 'Clarity', value: report.quality_score_clarity },
                        ].map(({ label, value }) => (
                            <div key={label} className="px-6 py-4 text-center">
                                <div className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-500 mb-1">{label}</div>
                                <div className={`text-lg font-black ${(value ?? 0) >= 85 ? 'text-emerald-400' : (value ?? 0) >= 65 ? 'text-yellow-400' : 'text-red-400'}`}>
                                    {value ?? '—'}<span className="text-xs font-bold text-gray-600">/100</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Overview */}
                {report.overview && (
                    <div className="relative z-10 p-8 border-b border-white/5">
                        <div className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-500 mb-3 flex items-center gap-1.5">
                            <FileText size={9} /> Overview
                        </div>
                        <p className="text-sm font-medium text-gray-300 leading-relaxed">{report.overview}</p>
                    </div>
                )}

                {/* Bugs */}
                {report.bugs?.length > 0 && (
                    <div className="relative z-10 p-8 border-b border-white/5">
                        <div className="flex items-center justify-between mb-5">
                            <div className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-500 flex items-center gap-1.5">
                                <Bug size={9} /> {report.bugs.length} Bug{report.bugs.length !== 1 ? 's' : ''} Found
                            </div>
                            <div className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-400">
                                Click a bug to expand full details
                            </div>
                        </div>
                        <div className="space-y-3">
                            {report.bugs.map((bug, i) => <BugCard key={bug.bug_id} bug={bug} index={i} />)}
                        </div>
                    </div>
                )}

                {/* Lock status */}
                <div className="relative z-10 px-8 py-4 border-b border-white/5 flex items-center gap-3">
                    {report.payment_unlocked
                        ? <><Unlock size={13} className="text-emerald-400" /><span className="text-xs font-bold uppercase tracking-widest text-emerald-400">Full report details unlocked</span></>
                        : <><Lock size={13} className="text-amber-400/70" /><span className="text-xs font-bold uppercase tracking-widest text-amber-400/70">Details unlock automatically after triage validation</span></>
                    }
                </div>

                {/* Actions */}
                <div className="relative z-10 p-8">
                    {rejectMode ? (
                        <div className="space-y-4 bg-red-500/5 border border-red-500/15 rounded-[24px] p-6">
                            <div className="flex items-center gap-3 text-xs font-black uppercase tracking-widest text-red-400">
                                <XCircle size={14} /> State your rejection reason
                            </div>
                            <textarea
                                value={rejectionReason}
                                onChange={e => setRejectionReason(e.target.value)}
                                placeholder="Explain why you are rejecting this report…"
                                rows={3}
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-sm text-white outline-none focus:border-red-500/40 transition-all placeholder:text-gray-600 resize-none"
                            />
                            <div className="flex gap-3">
                                <button onClick={submitReject} disabled={rejecting}
                                    className="flex items-center gap-2 px-8 py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-lg shadow-red-600/30 disabled:opacity-50">
                                    {rejecting ? <Loader2 size={13} className="animate-spin" /> : <XCircle size={13} />}
                                    Confirm Rejection
                                </button>
                                <button onClick={() => { setRejectMode(false); setRejectionReason(''); }}
                                    className="px-8 py-3 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white border border-white/10 rounded-xl text-xs font-black uppercase tracking-widest transition-all">
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-wrap gap-3">
                                {report.status === 'ACCEPTED' ? (
                                    <EncryptButton onClick={() => onAccept(report.report_id)}
                                        targetText="Resolve Accepted Report"
                                        icon={CheckCircle}
                                        className="px-10 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/25"
                                    />
                                ) : (
                                    <div className="flex items-center gap-2 px-6 py-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 rounded-2xl text-xs font-black uppercase tracking-widest">
                                        <CheckCircle size={15} /> Triage confirmed and bounty credited
                                    </div>
                                )}
                                <button onClick={() => setRejectMode(true)}
                                    className="flex items-center gap-2 px-10 py-4 bg-white/5 hover:bg-red-500/10 text-gray-400 hover:text-red-400 border border-white/10 hover:border-red-500/30 rounded-2xl text-xs font-black uppercase tracking-widest transition-all">
                                    <XCircle size={15} /> Reject Report
                                </button>
                            </div>
                            {report.disclosure_requested_at && !report.disclosure_approved_at && (
                                <div className="flex items-center gap-3 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl">
                                    <AlertTriangle size={14} className="text-amber-400 shrink-0" />
                                    <span className="text-xs font-bold uppercase tracking-widest text-amber-400 flex-1">Researcher requested public disclosure</span>
                                </div>
                            )}
                            {report.disclosure_approved_at && (
                                <div className="flex items-center gap-2 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                                    <CheckCircle size={13} className="text-emerald-400" />
                                    <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">Public disclosure approved</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function OrgReportReview() {
    const [selected, setSelected] = useState(null);
    const [search, setSearch] = useState('');
    const [filterProgram, setFilterProgram] = useState('');
    const [filterSeverity, setFilterSeverity] = useState('');
    const [exportingId, setExportingId] = useState(null);
    const queryClient = useQueryClient();

    const { data: reportsData, isLoading } = useQuery({
        queryKey: ['orgReports'],
        queryFn: async () => (await reportsApi.list({ page: 1, page_size: 100 })).data,
    });

    const { data: programsData } = useQuery({
        queryKey: ['orgPrograms', 1],
        queryFn: async () => (await programsApi.list({ page: 1, page_size: 100 })).data,
    });

    const programsList = programsData?.items || [];
    const reports = (reportsData?.items || []).filter(r => ['ACCEPTED', 'RESOLVED'].includes(r.status));

    const filtered = reports.filter(r => {
        if (search && !r.title?.toLowerCase().includes(search.toLowerCase()) && !r.researcher_alias?.toLowerCase().includes(search.toLowerCase())) return false;
        if (filterProgram && r.program_id !== filterProgram) return false;
        if (filterSeverity && !r.bugs?.some(b => (b.final_severity || b.reported_severity) === filterSeverity)) return false;
        return true;
    });

    const handleAccept = async (reportId) => {
        try {
            await reportsApi.orgReview(reportId, { decision: 'ACCEPT' });
            toast.success('Report marked resolved.');
            queryClient.invalidateQueries({ queryKey: ['orgReports'] });
            setSelected(null);
        } catch (err) { toast.error(err.userMessage || 'Failed to approve'); }
    };

    const handleReject = async (reportId, reason) => {
        try {
            await reportsApi.orgReview(reportId, { decision: 'REJECT', rejection_reason: reason });
            toast.success('Report rejected.');
            queryClient.invalidateQueries({ queryKey: ['orgReports'] });
            setSelected(null);
        } catch (err) { toast.error(err.userMessage || 'Failed to reject'); }
    };

    const handleExportPdf = async (reportId) => {
        setExportingId(reportId);
        try {
            const res = await reportsApi.exportPdf(reportId);
            const contentType = res.headers?.['content-type'] || '';
            const isHtml = contentType.includes('text/html');
            const blob = new Blob([res.data], { type: isHtml ? 'text/html' : 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `report-${reportId.slice(0, 8)}.${isHtml ? 'html' : 'pdf'}`;
            a.click();
            window.URL.revokeObjectURL(url);
            if (isHtml) toast.info('Downloaded as HTML (PDF renderer not available on this server).');
            else toast.success('PDF downloaded.');
        } catch { toast.error('Export failed — check your connection.'); }
        finally { setExportingId(null); }
    };

    if (isLoading) return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-36 rounded-[24px]" />)}
            </div>
            <PremiumShimmer className="h-14 rounded-2xl" />
            {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-28 rounded-[28px]" />)}
        </div>
    );

    // ── Detail view ───────────────────────────────────────────────────────────
    if (selected) return (
        <ReportDetail
            report={selected}
            onBack={() => setSelected(null)}
            onAccept={handleAccept}
            onReject={handleReject}
            onExportPdf={handleExportPdf}
            exportingId={exportingId}
        />
    );

    // ── List view ─────────────────────────────────────────────────────────────
    const totalBugs = reports.reduce((acc, r) => acc + (r.bugs?.length || r.total_bugs_submitted || 0), 0);
    const criticalCount = reports.filter(r => r.bugs?.some(b => (b.final_severity || b.reported_severity) === 'CRITICAL')).length;

    return (
        <div className="pb-20 space-y-8 leading-none">
            <div className="reveal-up">
                <PageHeader title="Report Review" subtitle="Review triage-confirmed reports. Bounties are credited automatically after triage acceptance." variant="premium" />
            </div>

            {/* Stats */}
            <div className="reveal-up grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
                <PremiumStatBox title="Awaiting Review" value={reports.length} icon={Activity} color="indigo" trend="PRIORITY"
                    onClick={() => { setSearch(''); setFilterProgram(''); setFilterSeverity(''); }} />
                <PremiumStatBox title="Critical Reports" value={criticalCount} icon={Shield} color="red" trend="Critical"
                    onClick={() => setFilterSeverity(filterSeverity === 'CRITICAL' ? '' : 'CRITICAL')} />
                <PremiumStatBox title="Total Bugs" value={totalBugs} icon={Zap} color="amber" trend="BUGS" />
                <PremiumStatBox title="Security Wallet" value={formatMoney(2125000)} icon={Database} color="indigo" trend="STABLE"
                    onClick={() => window.location.href = '/org/wallet'} />
            </div>

            {/* Filters */}
            <div className="reveal-up relative z-30 flex flex-wrap items-center gap-3 p-4 bg-white/[0.02] border border-white/10 rounded-[24px]">
                <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={15} />
                    <input type="text" placeholder="Search by title or researcher…"
                        value={search} onChange={e => setSearch(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/5 rounded-xl text-xs text-white placeholder-gray-600 outline-none focus:border-indigo-500/50 transition-colors" />
                </div>
                <PremiumDropdown placeholder="All Programs" className="min-w-[200px]"
                    options={[{ label: 'All Programs', value: '' }, ...programsList.map(p => ({ label: p.title, value: p.program_id }))]}
                    value={filterProgram} onChange={setFilterProgram} />
                <PremiumDropdown placeholder="Any Severity" className="min-w-[160px]"
                    options={[
                        { label: 'Any Severity', value: '' },
                        { label: 'Critical', value: 'CRITICAL' },
                        { label: 'High', value: 'HIGH' },
                        { label: 'Medium', value: 'MEDIUM' },
                        { label: 'Low', value: 'LOW' },
                    ]}
                    value={filterSeverity} onChange={setFilterSeverity} />
                {(search || filterProgram || filterSeverity) && (
                    <button onClick={() => { setSearch(''); setFilterProgram(''); setFilterSeverity(''); }}
                        className="px-4 py-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-red-500/20 transition-all">
                        Clear
                    </button>
                )}
            </div>

            {/* List */}
            {filtered.length === 0 ? (
                <div className="bg-[#111214] border border-white/5 rounded-[28px] p-16 text-center">
                    <Shield size={32} className="text-gray-700 mx-auto mb-4" />
                    <div className="text-sm font-bold uppercase tracking-widest text-gray-500 mb-2">
                        {search || filterProgram || filterSeverity ? 'No matching reports' : 'No reports awaiting review'}
                    </div>
                    <div className="text-xs text-gray-600 uppercase tracking-widest">
                        {search || filterProgram || filterSeverity ? 'Try clearing your filters' : 'All triaged reports have been processed'}
                    </div>
                </div>
            ) : (
                <div className="reveal-up space-y-3">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-600 px-1 mb-2">
                        {filtered.length} report{filtered.length !== 1 ? 's' : ''} — click to open full details
                    </div>
                    {filtered.map(r => <ReportCard key={r.report_id} report={r} onClick={() => setSelected(r)} />)}
                </div>
            )}
        </div>
    );
}
