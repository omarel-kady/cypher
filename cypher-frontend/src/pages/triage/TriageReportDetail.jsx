import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reportsApi, triageApi } from '../../api';
import { PageHeader, StatusBadge, SeverityBadge, LoadingSpinner } from '../../components/common.jsx';
import { ShieldCheck, ShieldAlert, FileText, CheckCircle, XCircle, Sparkles, AlertCircle, Wifi, WifiOff, Activity, TriangleAlert, Bot, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

const AI_VERIFY_STATUS_STYLES = {
    PENDING_ADMIN_APPROVAL: 'bg-yellow-500/20 text-yellow-400',
    APPROVED:               'bg-blue-500/20 text-blue-400',
    RUNNING:                'bg-indigo-500/20 text-indigo-400',
    COMPLETED:              'bg-gray-600/20 text-gray-400',
    FAILED:                 'bg-red-500/20 text-red-400',
    REJECTED:               'bg-red-500/20 text-red-400',
};

const AI_VERIFY_RESULT_STYLES = {
    VERIFIED: 'text-emerald-400',
    FAILED:   'text-red-400',
    ERROR:    'text-orange-400',
};

export default function TriageReportDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [activeBug, setActiveBug] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const queryClient = useQueryClient();

    // Fetch Full Report
    const { data: report, isLoading, isError, error } = useQuery({
        queryKey: ['report', id],
        queryFn: async () => {
            const res = await reportsApi.get(id);
            return res.data;
        },
        retry: false
    });

    // G3 — Fetch VPN activity around report submission time
    const { data: vpnActivity, isLoading: isVpnLoading } = useQuery({
        queryKey: ['reportVpnActivity', id],
        queryFn: async () => {
            try {
                const res = await triageApi.getVpnActivity(id);
                return res.data;
            } catch {
                return null;
            }
        },
        enabled: !!report,
    });

    // Fetch Similar Bugs (AI output)
    const { data: similarBugs, isLoading: isSimilarLoading } = useQuery({
        queryKey: ['similarBugs', id],
        queryFn: async () => {
            try {
                const res = await triageApi.getSimilar(id);
                return res.data;
            } catch (e) {
                return [];
            }
        },
        enabled: !!report
    });

    // B3 — AI Verification status for current bug
    const currentBugId = report?.bugs?.[activeBug]?.bug_id;
    const { data: aiVerification } = useQuery({
        queryKey: ['aiVerification', currentBugId],
        queryFn: async () => {
            if (!currentBugId) return null;
            try {
                const res = await triageApi.getAiVerificationForBug(currentBugId);
                return res.data;
            } catch {
                return null;
            }
        },
        enabled: !!currentBugId,
        refetchInterval: (query) => query.state.data?.status === 'RUNNING' ? 10000 : false,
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
        onSuccess: (res) => {
            toast.info(`VPN Test: ${res.data.result} - ${res.data.note}`);
            queryClient.invalidateQueries({ queryKey: ['report', id] });
        },
        onError: (err) => toast.error(err.userMessage || 'VPN Test failed'),
    });

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    if (isError || !report) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-center">
                <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
                <h2 className="text-xl font-semibold text-white mb-2">Error Loading Report</h2>
                <p className="text-gray-400 max-w-md">{error?.response?.data?.detail || "No report data found. The report may have been deleted or you don't have access."}</p>
                <button className="btn-secondary mt-6" onClick={() => navigate('/triage/queue')}>Return to Queue</button>
            </div>
        );
    }

    const bugs = report.bugs || [];
    const currentBug = bugs.length > 0 ? bugs[activeBug] : null;

    const handleStatusChange = async (newStatus) => {
        try {
            setIsSubmitting(true);
            await triageApi.review(id, {
                decision: newStatus === 'ACCEPTED' ? 'ACCEPT' : newStatus === 'REJECTED' ? 'REJECT' : 'NEEDS_INFO',
                internal_notes: `Status changed to ${newStatus}`
            });
            toast.success(`Report marked as ${newStatus}`);
            queryClient.invalidateQueries({ queryKey: ['report', id] });
            queryClient.invalidateQueries({ queryKey: ['triageQueue'] });
        } catch (err) {
            toast.error(err.userMessage || 'Failed to update status');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSetSeverity = async (bugId, severity, cvss) => {
        try {
            setIsSubmitting(true);
            await triageApi.setSeverity(id, {
                bug_id: bugId,
                final_severity: severity,
                cvss_score: cvss
            });
            toast.success('Bug severity updated');
            queryClient.invalidateQueries({ queryKey: ['report', id] });
        } catch (err) {
            toast.error(err.userMessage || 'Failed to update severity');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex flex-col lg:flex-row lg:h-[calc(100vh-100px)] gap-6 lg:overflow-hidden pb-10 sm:pb-0">

            {/* Left Pane - Report Content */}
            <div className="flex-1 flex flex-col gap-4 lg:overflow-y-auto lg:pr-2 custom-scrollbar no-scrollbar">
                <div className="card p-6 border-l-4 border-indigo-500 rounded-[24px] sm:rounded-[32px]">
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <h2 className="text-xl font-bold text-white leading-tight mb-2">{report.title}</h2>
                            <div className="flex items-center gap-3 text-sm text-gray-400">
                                <span className="font-mono bg-gray-800 px-2 py-0.5 rounded text-gray-300">REP-{report.report_id.substring(0, 8)}</span>
                                <span>Program: {report.program_id.substring(0, 8)}</span>
                                <span>•</span>
                                <span>{new Date(report.created_at).toLocaleString()}</span>
                            </div>
                        </div>
                        <StatusBadge status={report.status} />
                    </div>
                </div>

                {/* Bug Navigation Tabs */}
                {bugs.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                        {bugs.map((b, idx) => (
                            <button
                                key={b.bug_id}
                                onClick={() => setActiveBug(idx)}
                                className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all ${activeBug === idx
                                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                                    : 'bg-[#111214] border border-white/5 text-gray-500 hover:text-white'
                                    }`}
                            >
                                Bug #{idx + 1}
                            </button>
                        ))}
                    </div>
                )}

                {/* Current Bug Details */}
                {!currentBug && (
                    <div className="card p-12 flex-1 flex flex-col items-center justify-center text-center">
                        <FileText className="h-12 w-12 text-gray-600 mb-4" />
                        <h3 className="text-xl font-semibold text-white mb-2">No technical details available</h3>
                        <p className="text-gray-400">This report has no specific bug data attached, or the bug array is empty.</p>
                    </div>
                )}
                {currentBug && (
                    <div className="card p-6 flex-1 space-y-8 rounded-[24px] sm:rounded-[32px]">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gray-800/50 pb-6 gap-6">
                            <div className="flex items-center gap-4">
                                <div className="h-12 w-12 sm:h-14 sm:w-14 bg-red-500/10 rounded-2xl flex items-center justify-center border border-red-500/20">
                                    <ShieldAlert className="h-6 w-6 text-red-400" />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="font-black text-white text-lg sm:text-xl uppercase tracking-tight truncate">{currentBug.bug_type}</h3>
                                    <div className="text-[10px] font-black font-mono text-indigo-400 uppercase tracking-widest truncate">{currentBug.asset_identifier}</div>
                                </div>
                            </div>
                            <div className="flex flex-col sm:items-end gap-1.5 sm:gap-2 pt-4 sm:pt-0 border-t sm:border-none border-white/5">
                                <div className="text-[9px] font-black text-gray-600 uppercase tracking-widest">Researcher Claim</div>
                                <SeverityBadge severity={currentBug.claimed_severity} />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h4 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest px-2">Description_Protocol</h4>
                            <div className="bg-black/40 p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/5 font-mono text-[11px] sm:text-xs text-gray-400 leading-relaxed whitespace-pre-wrap">
                                {currentBug.description}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h4 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest px-2">Reproduction_Steps</h4>
                            <div className="bg-black/40 p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/5 font-mono text-[11px] sm:text-xs text-gray-400 leading-relaxed whitespace-pre-wrap">
                                {currentBug.steps_to_reproduce}
                            </div>
                        </div>

                        {report.attachments?.length > 0 && (
                            <div className="space-y-4">
                                <h4 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest px-2">Evidence_Cache</h4>
                                <div className="flex gap-3 flex-wrap">
                                    {report.attachments.map((att) => (
                                        <a key={att.attachment_id} href={`/static/${att.file_url}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 bg-[#0f1113] hover:bg-indigo-600/10 px-5 py-3 rounded-2xl border border-white/5 transition-all text-[11px] text-gray-400 hover:text-indigo-400 font-black uppercase tracking-widest">
                                            <FileText className="h-4 w-4 shrink-0" />
                                            <span className="truncate max-w-[120px]">{att.file_url.split('/').pop()}</span>
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Right Pane - Triage Controls & AI Insights */}
            <div className="w-full lg:w-96 flex flex-col gap-6 lg:overflow-y-auto lg:pr-2 custom-scrollbar no-scrollbar">

                {/* Actions Card */}
                <div className="card p-5 space-y-4 shadow-lg shadow-black/50 border-gray-700">
                    <h3 className="font-bold text-white border-b border-gray-800 pb-2">Triage Actions</h3>

                    <div className="grid grid-cols-2 gap-2">
                        <button
                            onClick={() => handleStatusChange('ACCEPTED')}
                            disabled={isSubmitting || report.status === 'ACCEPTED'}
                            className="btn bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 justify-center py-2"
                        >
                            <CheckCircle className="h-4 w-4" /> Accept
                        </button>
                        <button
                            onClick={() => handleStatusChange('REJECTED')}
                            disabled={isSubmitting || report.status === 'REJECTED'}
                            className="btn bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30 justify-center py-2"
                        >
                            <XCircle className="h-4 w-4" /> Reject
                        </button>
                        <button
                            onClick={() => handleStatusChange('NEEDS_INFO')}
                            disabled={isSubmitting}
                            className="btn btn-secondary col-span-2 justify-center py-2"
                        >
                            Request More Info
                        </button>
                    </div>
                </div>

                {/* Severity & CVSS Calculator */}
                {currentBug && (
                    <div className="card p-5 space-y-4">
                        <h3 className="font-bold text-white flex items-center justify-between border-b border-gray-800 pb-2">
                            <span>Final Severity</span>
                            {report.triage?.[currentBug.bug_id]?.ai_cvss && (
                                <span className="flex items-center gap-1 text-xs bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded outline outline-1 outline-indigo-500/50">
                                    <Sparkles className="h-3 w-3" /> AI Suggestion: {report.triage[currentBug.bug_id].ai_cvss}
                                </span>
                            )}
                        </h3>

                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Severity</label>
                                    <select
                                        className="input text-sm"
                                        defaultValue={currentBug.final_severity || currentBug.claimed_severity}
                                        onChange={(e) => handleSetSeverity(currentBug.bug_id, e.target.value, currentBug.cvss_score || 0)}
                                    >
                                        <option value="NONE">None</option>
                                        <option value="LOW">Low</option>
                                        <option value="MEDIUM">Medium</option>
                                        <option value="HIGH">High</option>
                                        <option value="CRITICAL">Critical</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">CVSS Score</label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        min="0"
                                        max="10"
                                        className="input text-sm font-mono"
                                        defaultValue={currentBug.cvss_score || report.triage?.[currentBug.bug_id]?.ai_cvss || 0}
                                        onBlur={(e) => handleSetSeverity(currentBug.bug_id, currentBug.final_severity || currentBug.claimed_severity, parseFloat(e.target.value))}
                                    />
                                </div>
                            </div>
                            <div className="text-xs text-gray-500 flex items-start gap-1">
                                <AlertCircle className="h-3 w-3 mt-0.5 shrink-0" />
                                Updating severity automatically updates the bug state and recalculates potential bounties for accepted reports.
                            </div>
                        </div>
                    </div>
                )}

                {/* B3 — Cypher AI Verifier */}
                {currentBug && (
                    <div className="card p-5 space-y-3">
                        <h3 className="font-bold text-white flex items-center gap-2 border-b border-gray-800 pb-2">
                            <Bot className="h-4 w-4 text-purple-400" />
                            Cypher AI Verifier
                        </h3>

                        {!currentBug.endpoint_url ? (
                            <p className="text-xs text-gray-500 text-center py-2">
                                No endpoint URL set on this bug. Add one to enable AI verification.
                            </p>
                        ) : aiVerification ? (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-gray-400">Status</span>
                                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${AI_VERIFY_STATUS_STYLES[aiVerification.status] || 'text-gray-400'}`}>
                                        {aiVerification.status.replace(/_/g, ' ')}
                                        {aiVerification.status === 'RUNNING' && <Loader2 className="inline ml-1 h-3 w-3 animate-spin" />}
                                    </span>
                                </div>
                                {aiVerification.result && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-gray-400">Result</span>
                                        <span className={`text-xs font-bold ${AI_VERIFY_RESULT_STYLES[aiVerification.result] || 'text-gray-400'}`}>
                                            {aiVerification.result}
                                        </span>
                                    </div>
                                )}
                                {aiVerification.result_response_snippet && (
                                    <div className="bg-black/30 p-2 rounded text-xs font-mono text-gray-400 leading-relaxed max-h-24 overflow-y-auto">
                                        {aiVerification.result_response_snippet}
                                    </div>
                                )}
                                {aiVerification.error_message && (
                                    <p className="text-xs text-red-400">{aiVerification.error_message}</p>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <p className="text-xs text-gray-400">
                                    Endpoint: <span className="font-mono text-gray-300 break-all">{currentBug.endpoint_url}</span>
                                </p>
                                <button
                                    onClick={() => deployVerifyMutation.mutate(currentBug.bug_id)}
                                    disabled={deployVerifyMutation.isPending}
                                    className="w-full btn bg-purple-600/20 text-purple-300 border border-purple-500/30 hover:bg-purple-600/30 justify-center py-1.5 text-sm"
                                >
                                    {deployVerifyMutation.isPending
                                        ? <Loader2 className="h-4 w-4 animate-spin" />
                                        : <><Bot className="h-4 w-4" /> Deploy AI Verifier</>
                                    }
                                </button>
                                <button
                                    onClick={() => vpnTestMutation.mutate(currentBug.bug_id)}
                                    disabled={vpnTestMutation.isPending}
                                    className="w-full btn bg-cyan-600/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-600/30 justify-center py-1.5 text-sm"
                                >
                                    {vpnTestMutation.isPending
                                        ? <Loader2 className="h-4 w-4 animate-spin" />
                                        : <><Wifi className="h-4 w-4" /> AI VPN Tunnel Test</>
                                    }
                                </button>
                                <p className="text-xs text-gray-600 text-center">Requires admin approval before execution</p>
                            </div>
                        )}
                    </div>
                )}

                {/* AI Similar Bugs Detection */}
                <div className="card p-5 space-y-4">
                    <h3 className="font-bold text-white flex items-center gap-2 border-b border-gray-800 pb-2">
                        <Sparkles className="h-4 w-4 text-indigo-400" />
                        Duplicate Detection
                    </h3>

                    {isSimilarLoading ? (
                        <div className="flex justify-center py-4"><LoadingSpinner size="sm" /></div>
                    ) : (similarBugs?.find(sb => sb.bug_id === currentBug?.bug_id)?.similar_bugs?.length > 0) ? (
                        <ul className="space-y-3">
                            {similarBugs.find(sb => sb.bug_id === currentBug?.bug_id).similar_bugs.map((sim, idx) => (
                                <li key={idx} className="p-3 bg-gray-800/50 border border-gray-700/50 rounded-lg">
                                    <div className="flex justify-between items-start mb-1">
                                        <div className="text-sm font-medium text-indigo-400">
                                            Bug {sim.similar_bug_id.substring(0, 8)}
                                        </div>
                                        <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400 border border-orange-500/30">
                                            {(sim.score * 100).toFixed(0)}% Match
                                        </span>
                                    </div>
                                    <div className="text-xs text-gray-400 italic mt-1">
                                        Potential Duplicate detected via TF-IDF
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="text-sm text-gray-400 text-center py-8">
                            No similar bugs detected for this specific bug in this program.
                        </div>
                    )}
                </div>

                {/* G3 — VPN Activity at Time of Report */}
                <div className="card p-5 space-y-3">
                    <h3 className="font-bold text-white flex items-center gap-2 border-b border-gray-800 pb-2">
                        <Activity className="h-4 w-4 text-cyan-400" />
                        VPN Activity at Submission
                    </h3>

                    {isVpnLoading ? (
                        <div className="flex justify-center py-4"><LoadingSpinner size="sm" /></div>
                    ) : !vpnActivity ? (
                        <p className="text-sm text-gray-500 text-center py-4">Could not load VPN data.</p>
                    ) : vpnActivity.sessions.length === 0 ? (
                        <div className="flex items-start gap-2 rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3">
                            <TriangleAlert className="h-4 w-4 text-yellow-400 mt-0.5 shrink-0" />
                            <div>
                                <p className="text-sm font-medium text-yellow-300">No VPN sessions found</p>
                                <p className="text-xs text-yellow-200/60 mt-0.5">
                                    No sessions recorded in a ±2 hr window around{' '}
                                    {new Date(vpnActivity.reference_time).toLocaleString()}.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <ul className="space-y-2">
                            {vpnActivity.sessions.map((s) => {
                                const hasAnomalies = s.anomaly_flags?.length > 0;
                                const duration = s.duration_seconds
                                    ? `${Math.floor(s.duration_seconds / 60)}m ${s.duration_seconds % 60}s`
                                    : s.disconnected_at ? '—' : 'Active';
                                return (
                                    <li
                                        key={s.session_id}
                                        className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                                            hasAnomalies
                                                ? 'border-red-500/30 bg-red-500/10'
                                                : 'border-gray-700/50 bg-gray-800/40'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-1.5 font-medium text-gray-200">
                                                {s.disconnected_at
                                                    ? <WifiOff className="h-3.5 w-3.5 text-gray-500" />
                                                    : <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                                                }
                                                <span className="font-mono text-cyan-300">{s.assigned_vpn_ip}</span>
                                            </div>
                                            {hasAnomalies && (
                                                <span className="flex items-center gap-1 text-red-400 font-semibold">
                                                    <ShieldAlert className="h-3.5 w-3.5" />
                                                    {s.anomaly_flags.length} anomal{s.anomaly_flags.length === 1 ? 'y' : 'ies'}
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-gray-400 space-y-0.5">
                                            <div>Connected: <span className="text-gray-300">{new Date(s.connected_at).toLocaleTimeString()}</span></div>
                                            <div>Duration: <span className="text-gray-300">{duration}</span></div>
                                            {s.bytes_transferred > 0 && (
                                                <div>Transferred: <span className="text-gray-300">{(s.bytes_transferred / 1024).toFixed(1)} KB</span></div>
                                            )}
                                            <div>MFA: <span className={s.mfa_verified ? 'text-emerald-400' : 'text-red-400'}>{s.mfa_verified ? 'Verified' : 'Not verified'}</span></div>
                                        </div>
                                        {hasAnomalies && (
                                            <ul className="mt-1 space-y-0.5">
                                                {s.anomaly_flags.map((f, i) => (
                                                    <li key={i} className="flex items-center gap-1 text-red-300">
                                                        <AlertCircle className="h-3 w-3 shrink-0" />
                                                        <span className="font-mono">{f.rule}</span>
                                                        <span className="text-red-400/60">({f.severity})</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>

        </div>
    );
}
