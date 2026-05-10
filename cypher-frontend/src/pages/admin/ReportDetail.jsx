import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import {
    ArrowLeft, Download, ShieldCheck, AlertTriangle,
    Clock, User, FileText, CheckCircle, XCircle, Info,
} from 'lucide-react';
import { reportsApi, adminApi } from '../../api';
import { PageHeader, StatusBadge, SeverityBadge, EmptyState, LoadingSpinner } from '../../components/common.jsx';
import { PremiumShimmer } from '../../components/PremiumUI';
import { ScrollReveal } from '../../components/animation';

// ── Design tokens ──────────────────────────────────────────────────────────
const CARD  = 'bg-[#0b0d14] border border-white/10 rounded-[24px] p-5';
const LABEL = 'text-[10px] font-semibold uppercase tracking-widest text-gray-500';
const VALUE = 'text-sm font-semibold text-white mt-0.5';

// ── Helpers ────────────────────────────────────────────────────────────────
function fmt(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString();
}

function QualityBar({ label, score }) {
    const pct = Math.min(100, Math.max(0, score ?? 0));
    const color = pct >= 70 ? '#10b981' : pct >= 40 ? '#f59e0b' : '#ef4444';
    return (
        <div>
            <div className="flex justify-between items-center mb-1">
                <span className={LABEL}>{label}</span>
                <span className="text-xs font-bold text-white">{Math.round(pct)}/100</span>
            </div>
            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, background: color }} />
            </div>
        </div>
    );
}

const STATUSES = ['SUBMITTED', 'IN_REVIEW', 'ACCEPTED', 'REJECTED', 'RESOLVED', 'NEEDS_INFO', 'DUPLICATE'];

// ── Bug row (read-only) ────────────────────────────────────────────────────
function BugRow({ bug, index }) {
    const decisionColor = {
        CONFIRMED: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
        INVALID:   'text-red-400 bg-red-500/10 border-red-500/20',
        DUPLICATE: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
        PENDING:   'text-amber-400 bg-amber-500/10 border-amber-500/20',
    }[bug.status] ?? 'text-gray-400 bg-white/5 border-white/10';

    return (
        <div className={`${CARD} flex flex-col gap-3`}>
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-[10px] font-bold text-gray-600 bg-white/5 px-2 py-1 rounded-lg">B-{index + 1}</span>
                    <SeverityBadge severity={bug.severity} />
                    {bug.bug_type && (
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-1 rounded-lg">
                            {bug.bug_type}
                        </span>
                    )}
                </div>
                <span className={`text-[10px] font-semibold uppercase tracking-widest px-2.5 py-1 rounded-lg border ${decisionColor}`}>
                    {bug.status ?? 'PENDING'}
                </span>
            </div>

            <div>
                <div className={LABEL}>Bug Title</div>
                <div className={VALUE}>{bug.title || '—'}</div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {bug.asset_domain && (
                    <div>
                        <div className={LABEL}>Asset</div>
                        <div className="text-xs text-gray-400 font-mono truncate mt-0.5">{bug.asset_domain}</div>
                    </div>
                )}
                {bug.endpoint && (
                    <div>
                        <div className={LABEL}>Endpoint</div>
                        <div className="text-xs text-gray-400 font-mono truncate mt-0.5">{bug.endpoint}</div>
                    </div>
                )}
                {bug.cvss_score != null && (
                    <div>
                        <div className={LABEL}>CVSS Score</div>
                        <div className={`text-sm font-bold mt-0.5 ${bug.cvss_score >= 9 ? 'text-red-400' : bug.cvss_score >= 7 ? 'text-orange-400' : bug.cvss_score >= 4 ? 'text-amber-400' : 'text-blue-400'}`}>
                            {bug.cvss_score.toFixed(1)}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Main Component ─────────────────────────────────────────────────────────
export default function AdminReportDetail() {
    const { id }        = useParams();
    const navigate      = useNavigate();
    const qc            = useQueryClient();
    const [overrideStatus, setOverrideStatus] = useState('');
    const [adminNote,      setAdminNote]      = useState('');

    const { data: report, isLoading, isError } = useQuery({
        queryKey: ['adminReport', id],
        queryFn: () => reportsApi.get(id).then(r => r.data),
        enabled: !!id,
    });

    const overrideMutation = useMutation({
        mutationFn: ({ status, note }) => adminApi.setReportStatus(id, { status, admin_note: note }),
        onSuccess: () => {
            toast.success('Report status updated');
            qc.invalidateQueries({ queryKey: ['adminReport', id] });
            setAdminNote('');
        },
        onError: err => toast.error(err.response?.data?.detail || 'Override failed'),
    });

    const handleExport = async () => {
        try {
            const res = await reportsApi.exportPdf(id);
            const url = URL.createObjectURL(res.data);
            const a   = document.createElement('a');
            a.href    = url;
            a.download = `report-${id}.pdf`;
            a.click();
            URL.revokeObjectURL(url);
        } catch {
            toast.error('PDF export failed');
        }
    };

    // ── Loading ──────────────────────────────────────────────────────────
    if (isLoading) {
        return (
            <div className="space-y-5 pb-20">
                <div className="h-10 w-80 bg-white/5 rounded-lg animate-pulse" />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <PremiumShimmer className="h-56 rounded-[24px]" />
                    <PremiumShimmer className="h-56 rounded-[24px]" />
                </div>
                <PremiumShimmer className="h-40 rounded-[24px]" />
                <PremiumShimmer className="h-40 rounded-[24px]" />
                <PremiumShimmer className="h-64 rounded-[24px]" />
            </div>
        );
    }

    if (isError || !report) {
        return (
            <EmptyState icon={AlertTriangle} title="Report Not Found"
                description="This report could not be loaded."
                action={<button onClick={() => navigate('/admin/reports')} className="btn-secondary text-xs px-6 py-2">Back to Reports</button>}
            />
        );
    }

    const bugs    = report.bugs ?? [];
    const quality = {
        overall:        report.quality_score_overall        ?? null,
        reproducibility: report.quality_score_reproducibility ?? 0,
        evidence:        report.quality_score_evidence        ?? 0,
        clarity:         report.quality_score_clarity         ?? 0,
    };
    const triage  = report.triage_review ?? report.triage ?? null;

    return (
        <div className="pb-20 space-y-5 min-w-0">

            {/* Header */}
            <ScrollReveal>
                <div className="flex items-start gap-4 flex-wrap">
                    <button onClick={() => navigate('/admin/reports')}
                        className="flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-white transition-colors pt-1">
                        <ArrowLeft size={14} /> Reports
                    </button>
                    <div className="flex-1 min-w-0">
                        <PageHeader
                            title={report.title || 'Untitled Report'}
                            subtitle={`Report ID: ${id}`}
                            actions={
                                <div className="flex items-center gap-2 flex-wrap">
                                    <StatusBadge status={report.status} />
                                    <SeverityBadge severity={report.severity} />
                                    <button onClick={handleExport}
                                        className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-semibold uppercase tracking-widest hover:bg-white/10 transition-all">
                                        <Download size={13} /> Export PDF
                                    </button>
                                </div>
                            }
                        />
                    </div>
                </div>
            </ScrollReveal>

            {/* Section 2 — Info + AI Quality */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                {/* Report Info */}
                <div className={CARD}>
                    <div className="flex items-center gap-2 mb-4">
                        <FileText size={14} className="text-indigo-400" />
                        <span className="text-xs font-semibold uppercase tracking-widest text-white">Report Info</span>
                    </div>
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <div className={LABEL}>Program</div>
                                <div className={VALUE}>{report.program_title || '—'}</div>
                            </div>
                            <div>
                                <div className={LABEL}>Bounty Status</div>
                                <div className={VALUE}>{report.bounty_status ?? '—'}</div>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <div className={LABEL}>Researcher</div>
                                <div className={VALUE}>{report.researcher_alias || report.researcher_name || '—'}</div>
                            </div>
                            <div>
                                <div className={LABEL}>Bugs</div>
                                <div className={VALUE}>{bugs.length}</div>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <div className={LABEL}>Submitted</div>
                                <div className="text-xs text-gray-400 mt-0.5">{fmt(report.created_at)}</div>
                            </div>
                            <div>
                                <div className={LABEL}>Last Updated</div>
                                <div className="text-xs text-gray-400 mt-0.5">{fmt(report.updated_at)}</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* AI Quality Score */}
                <div className={CARD}>
                    <div className="flex items-center gap-2 mb-4">
                        <CheckCircle size={14} className="text-indigo-400" />
                        <span className="text-xs font-semibold uppercase tracking-widest text-white">AI Quality Score</span>
                        {quality.overall != null && (
                            <span className="ml-auto text-lg font-bold text-white">{Math.round(quality.overall)}<span className="text-xs text-gray-500">/100</span></span>
                        )}
                    </div>
                    {quality.overall != null ? (
                        <div className="space-y-3.5">
                            <QualityBar label="Reproducibility" score={quality.reproducibility} />
                            <QualityBar label="Evidence Quality" score={quality.evidence} />
                            <QualityBar label="Clarity"         score={quality.clarity} />
                            {report.is_duplicate && (
                                <div className="flex items-center gap-2 p-2.5 bg-purple-500/10 border border-purple-500/20 rounded-xl">
                                    <Info size={13} className="text-purple-400 flex-shrink-0" />
                                    <span className="text-xs font-semibold text-purple-400">Flagged as potential duplicate by AI</span>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex items-center justify-center h-28 text-xs text-gray-600">Quality analysis not yet run</div>
                    )}
                </div>
            </div>

            {/* Section 3 — Bug List (read-only) */}
            <ScrollReveal>
                <div className={`${CARD} space-y-3`}>
                    <div className="flex items-center gap-2 mb-1">
                        <AlertTriangle size={14} className="text-indigo-400" />
                        <span className="text-xs font-semibold uppercase tracking-widest text-white">
                            Bugs ({bugs.length})
                        </span>
                    </div>
                    {bugs.length > 0 ? (
                        <div className="space-y-3">
                            {bugs.map((bug, i) => <BugRow key={bug.bug_id ?? i} bug={bug} index={i} />)}
                        </div>
                    ) : (
                        <div className="py-8 text-center text-xs text-gray-600">No bugs attached to this report</div>
                    )}
                </div>
            </ScrollReveal>

            {/* Section 4 — Triage Review Summary */}
            <ScrollReveal>
                <div className={CARD}>
                    <div className="flex items-center gap-2 mb-4">
                        <User size={14} className="text-indigo-400" />
                        <span className="text-xs font-semibold uppercase tracking-widest text-white">Triage Review</span>
                    </div>
                    {triage ? (
                        <div className="space-y-3">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div>
                                    <div className={LABEL}>Analyst</div>
                                    <div className={VALUE}>{triage.analyst_name ?? triage.assigned_to ?? '—'}</div>
                                </div>
                                <div>
                                    <div className={LABEL}>Decision</div>
                                    <div className={VALUE}>{triage.decision ?? triage.review_status ?? '—'}</div>
                                </div>
                                <div>
                                    <div className={LABEL}>Reviewed At</div>
                                    <div className="text-xs text-gray-400 mt-0.5">{fmt(triage.reviewed_at)}</div>
                                </div>
                                <div>
                                    <div className={LABEL}>Resolution</div>
                                    <div className="text-xs text-gray-400 mt-0.5">{fmt(triage.resolved_at)}</div>
                                </div>
                            </div>
                            {triage.review_comment && (
                                <div className="p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
                                    <div className={`${LABEL} mb-1`}>Review Comment</div>
                                    <p className="text-xs text-gray-300 leading-relaxed">{triage.review_comment}</p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex items-center gap-3 py-4 text-xs text-gray-600">
                            <Clock size={14} className="text-amber-400/50" />
                            Awaiting triage review
                        </div>
                    )}
                </div>
            </ScrollReveal>

            {/* Section 5 — Admin Override */}
            <ScrollReveal>
                <div className="bg-[#0b0d14] border border-amber-500/20 rounded-[24px] p-5">
                    <div className="flex items-center gap-2 mb-5">
                        <ShieldCheck size={14} className="text-amber-400" />
                        <span className="text-xs font-semibold uppercase tracking-widest text-amber-300">Admin Override</span>
                        <span className="ml-2 text-[10px] text-gray-600">Force-set status without going through triage workflow</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className={`${LABEL} block mb-1.5`}>New Status</label>
                            <select
                                value={overrideStatus}
                                onChange={e => setOverrideStatus(e.target.value)}
                                className="input w-full text-xs"
                            >
                                <option value="">— Select status —</option>
                                {STATUSES.map(s => (
                                    <option key={s} value={s}>{s}</option>
                                ))}
                            </select>
                        </div>

                        <div className="sm:col-span-1">
                            <label className={`${LABEL} block mb-1.5`}>Admin Note</label>
                            <textarea
                                value={adminNote}
                                onChange={e => setAdminNote(e.target.value)}
                                rows={3}
                                placeholder="Reason for override (optional)..."
                                className="input w-full text-xs resize-none"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-3 mt-4">
                        <button
                            disabled={!overrideStatus || overrideMutation.isPending}
                            onClick={() => overrideMutation.mutate({ status: overrideStatus, note: adminNote })}
                            className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-black text-xs font-bold uppercase tracking-widest rounded-xl transition-all"
                        >
                            {overrideMutation.isPending
                                ? <><LoadingSpinner size="sm" /> Applying…</>
                                : <><ShieldCheck size={13} /> Apply Override</>}
                        </button>
                        <span className="text-[10px] text-gray-600">Current: <span className="text-white font-semibold">{report.status}</span></span>
                    </div>
                </div>
            </ScrollReveal>
        </div>
    );
}
