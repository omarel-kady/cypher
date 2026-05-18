import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reportsApi, triageApi } from '../../api';
import { StatusBadge, SeverityBadge, LoadingSpinner } from '../../components/common.jsx';
import {
    X, Sparkles, Shield, Activity, Clock, ChevronRight,
    Bot, AlertCircle, CheckCircle, XCircle, HelpCircle,
    Terminal, Globe, ShieldCheck, Wifi, Loader2, Send, Zap,
    Cpu, BrainCircuit, GitCompare, AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';

function parseAiSummaryDrawer(summary) {
    if (!summary) return { mlSection: '', nimSection: '' };
    const nimTag = '[NIM deepseek-r1]';
    const nimIdx = summary.indexOf(nimTag);
    if (nimIdx === -1) return { mlSection: summary, nimSection: '' };
    return { mlSection: summary.slice(0, nimIdx).trim(), nimSection: summary.slice(nimIdx).trim() };
}

export default function TriageDetailDrawer({ reportId, onClose, isOpen }) {
    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const [activeBugId, setActiveBugId] = useState(null);
    const [reviewComment, setReviewComment] = useState('');
    const [rejectReason, setRejectReason] = useState('DUPLICATE');

    const { data: report, isLoading } = useQuery({
        queryKey: ['report', reportId],
        queryFn: async () => {
            const res = await reportsApi.get(reportId);
            return res.data;
        },
        enabled: !!reportId && isOpen,
    });

    const { data: vpnActivity, isLoading: isVpnLoading } = useQuery({
        queryKey: ['reportVpnActivity', reportId],
        queryFn: async () => {
            try {
                const res = await triageApi.getVpnActivity(reportId);
                return res.data;
            } catch {
                return null;
            }
        },
        enabled: !!reportId && isOpen,
    });

    // G3 - Poll AI verification status to keep the pulse state persistent
    const { data: aiStatus } = useQuery({
        queryKey: ['bugAiStatus', activeBugId],
        queryFn: async () => {
            const res = await triageApi.getBugAiStatus(activeBugId);
            return res.data;
        },
        enabled: !!activeBugId && isOpen,
        refetchInterval: (query) => {
            const status = query.state.data?.status;
            return (status === 'RUNNING' || status === 'PENDING_ADMIN_APPROVAL') ? 3000 : false;
        },
    });

    const isAiRunning = aiStatus?.status === 'RUNNING' || aiStatus?.status === 'PENDING_ADMIN_APPROVAL';

    // Permission Checks (Task 4.1)
    const permission = user?.staff?.permission_level || 'READ_ONLY';
    const canEditMetadata = permission === 'READ_EDIT' || permission === 'FULL_CONTROL' || user?.user_type === 'ADMIN';
    const canDecision = permission === 'FULL_CONTROL' || user?.user_type === 'ADMIN';

    useEffect(() => {
        if (report?.bugs?.length > 0 && !activeBugId) {
            setActiveBugId(report.bugs[0].bug_id);
        }
    }, [report, activeBugId]);

    const currentBug = report?.bugs?.find(b => b.bug_id === activeBugId);
    const triageInfo = report?.triage?.[activeBugId];

    const severityMutation = useMutation({
        mutationFn: (data) => triageApi.setSeverity(reportId, data),
        onSuccess: () => {
            toast.success('Severity updated');
            queryClient.invalidateQueries({ queryKey: ['report', reportId] });
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to update severity'),
    });

    const reviewMutation = useMutation({
        mutationFn: (data) => triageApi.review(reportId, data),
        onSuccess: () => {
            toast.success('Action submitted successfully');
            queryClient.invalidateQueries({ queryKey: ['report', reportId] });
            queryClient.invalidateQueries({ queryKey: ['triageQueue'] });
            onClose();
        },
        onError: (err) => toast.error(err.userMessage || 'Action failed'),
    });

    const deployVerifyMutation = useMutation({
        mutationFn: (bugId) => triageApi.deployAiVerify(reportId, { bug_id: bugId }),
        onSuccess: () => {
            toast.success('AI verification request submitted — pending admin approval');
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to deploy AI verifier'),
    });

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex justify-end">
                {/* Backdrop */}
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                />

                {/* Drawer Content */}
                <motion.div 
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                    className="relative w-full max-w-2xl bg-[#0a0b0d] border-l border-white/5 shadow-2xl overflow-y-auto"
                >
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center h-full gap-4">
                            <LoadingSpinner size="lg" />
                            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">Hydrating Triage Core...</span>
                        </div>
                    ) : (
                        <div className="flex flex-col h-full uppercase leading-none">
                            {/* Header */}
                            <div className="sticky top-0 z-10 p-8 border-b border-white/5 bg-[#0a0b0d]/80 backdrop-blur-md flex items-center justify-between">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                            <Shield size={16} />
                                        </div>
                                        <h2 className="text-sm font-semibold text-white tracking-tight truncate max-w-md">
                                            {report.title}
                                        </h2>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <StatusBadge status={report.status} />
                                        <span className="text-xs font-semibold text-gray-500 tracking-widest">ID_SEC_{report.report_id.substring(0, 12)}</span>
                                    </div>
                                </div>
                                <button 
                                    onClick={onClose}
                                    className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl text-gray-400 transition-all border border-white/5"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="flex-1 p-8 space-y-10">
                                {/* Bug Navigation Tabs */}
                                {report.bugs?.length > 1 && (
                                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                                        {report.bugs.map((bug, idx) => (
                                            <button
                                                key={bug.bug_id}
                                                onClick={() => setActiveBugId(bug.bug_id)}
                                                className={`px-6 py-3 rounded-2xl text-xs font-semibold transition-all border whitespace-nowrap ${
                                                    activeBugId === bug.bug_id
                                                        ? 'bg-indigo-600 border-indigo-500 text-white'
                                                        : 'bg-white/5 border-white/5 text-gray-500 hover:text-white'
                                                }`}
                                            >
                                                BUG_SIGNATURE_{idx + 1}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {currentBug && (
                                    <div className="space-y-10">
                                        {/* AI Threat Header */}
                                        <div className="relative overflow-hidden p-6 rounded-[32px] bg-gradient-to-br from-indigo-500/10 to-transparent border border-indigo-500/20">
                                            <div className="relative z-10 flex flex-wrap items-center gap-4">
                                                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400 tracking-widest">
                                                    <BrainCircuit size={14} className="animate-pulse" />
                                                    DUAL ENGINE AI INTELLIGENCE
                                                </div>
                                                {triageInfo?.ai_severity && <SeverityBadge severity={triageInfo.ai_severity} />}
                                                {currentBug.cwe_type && <span className="px-2 py-0.5 bg-white/5 border border-white/5 rounded-md text-xs font-semibold text-zinc-400">{currentBug.cwe_type}</span>}
                                                {triageInfo?.ai_similarity != null && (
                                                    <span className="ml-auto text-xs font-semibold text-indigo-300">
                                                        Sim: {(triageInfo.ai_similarity * 100).toFixed(1)}%
                                                    </span>
                                                )}
                                            </div>
                                            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-[60px] -mr-16 -mt-16" />
                                        </div>

                                        {/* Severity Override */}
                                        <div className="space-y-6">
                                            <h3 className="text-xs font-semibold text-gray-500 tracking-widest flex items-center gap-3">
                                                <div className="h-4 w-[2px] bg-indigo-500" />
                                                MANUAL_OVERRIDE_CONTROL
                                            </h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div className="space-y-3">
                                                    <label className="text-xs font-semibold text-indigo-400 tracking-widest">FINAL_SEVERITY</label>
                                                    <select 
                                                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-xs font-semibold text-white outline-none focus:border-indigo-500 transition-all appearance-none"
                                                        value={currentBug.final_severity || currentBug.claimed_severity || 'MEDIUM'}
                                                        onChange={(e) => severityMutation.mutate({ 
                                                            bug_id: activeBugId, 
                                                            final_severity: e.target.value,
                                                            final_cvss_score: currentBug.final_cvss_score || 5.0
                                                        })}
                                                    >
                                                        <option value="LOW">LOW</option>
                                                        <option value="MEDIUM">MEDIUM</option>
                                                        <option value="HIGH">HIGH</option>
                                                        <option value="CRITICAL">CRITICAL</option>
                                                    </select>
                                                </div>
                                                <div className="space-y-3">
                                                    <label className="text-xs font-semibold text-indigo-400 tracking-widest">CVSS_V3_SCORE</label>
                                                    <div className="flex items-center gap-4 px-5 py-4 bg-white/5 border border-white/10 rounded-2xl">
                                                        <input 
                                                            type="range" 
                                                            min="0" max="10" step="0.1"
                                                            value={currentBug.final_cvss_score || 5.0}
                                                            onChange={(e) => severityMutation.mutate({ 
                                                                bug_id: activeBugId, 
                                                                final_severity: currentBug.final_severity || 'MEDIUM',
                                                                final_cvss_score: parseFloat(e.target.value)
                                                            })}
                                                            className="flex-1 accent-indigo-500"
                                                        />
                                                        <span className="text-sm font-semibold text-white tabular-nums w-8">
                                                            {parseFloat(currentBug.final_cvss_score || 5.0).toFixed(1)}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Dual-Engine Analysis columns */}
                                        {(() => {
                                            const { mlSection, nimSection } = parseAiSummaryDrawer(triageInfo?.ai_summary);
                                            const nimSevMatch = nimSection.match(/Severity:\s*(CRITICAL|HIGH|MEDIUM|LOW|NONE)/i);
                                            const nimSev = nimSevMatch ? nimSevMatch[1].toUpperCase() : null;
                                            const bertSeverityMatch = mlSection.match(/BERT-Base NLP:\s*(CRITICAL|HIGH|MEDIUM|LOW|NONE)/i);
                                            const bertSeverity = bertSeverityMatch ? bertSeverityMatch[1].toUpperCase() : null;
                                            const mlSev = triageInfo?.ai_severity;
                                            const conflict = bertSeverity && nimSev && bertSeverity !== nimSev;
                                            const agree = bertSeverity && nimSev && bertSeverity === nimSev;
                                            const borderCls = agree ? 'border-emerald-500/30 bg-emerald-500/[0.03]' : conflict ? 'border-amber-500/30 bg-amber-500/[0.03]' : 'border-white/5 bg-white/[0.02]';
                                            return (
                                                <div className="space-y-3">
                                                    {conflict && (
                                                        <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/30 rounded-xl">
                                                            <AlertTriangle size={12} className="text-amber-400 shrink-0" />
                                                            <span className="text-xs font-semibold text-amber-300 uppercase tracking-widest">Severity Conflict — Manual review required</span>
                                                        </div>
                                                    )}
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        <div className={`p-5 rounded-[24px] border space-y-3 ${borderCls}`}>
                                                            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400 uppercase tracking-widest">
                                                                <Cpu size={12} /> ML Engine
                                                            </div>
                                                            {bertSeverity ? (
                                                                <SeverityBadge severity={bertSeverity} />
                                                            ) : (
                                                                <span className="text-xs text-zinc-500 italic uppercase">Not Evaluated</span>
                                                            )}
                                                            {triageInfo?.ai_similarity != null && (
                                                                <div className="space-y-1">
                                                                    <div className="flex justify-between text-xs font-semibold text-zinc-600 uppercase tracking-widest">
                                                                        <span>Dup Sim</span><span>{(triageInfo.ai_similarity * 100).toFixed(1)}%</span>
                                                                    </div>
                                                                    <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                                                                        <div className={`h-full rounded-full ${triageInfo.ai_similarity >= 0.8 ? 'bg-red-500' : 'bg-indigo-500'}`} style={{ width: `${Math.min(triageInfo.ai_similarity * 100, 100)}%` }} />
                                                                    </div>
                                                                </div>
                                                            )}
                                                            {mlSection && <p className="text-xs text-zinc-400 leading-relaxed normal-case border-t border-white/5 pt-2">{mlSection}</p>}
                                                        </div>
                                                        <div className={`p-5 rounded-[24px] border space-y-3 ${borderCls}`}>
                                                            <div className="flex items-center gap-2 text-xs font-semibold text-violet-400 uppercase tracking-widest">
                                                                <BrainCircuit size={12} /> NVIDIA NIM
                                                            </div>
                                                            {nimSev ? (
                                                                <SeverityBadge severity={nimSev} />
                                                            ) : (
                                                                <span className="text-xs text-zinc-500 italic uppercase">Not Generated</span>
                                                            )}
                                                            <div className="text-xs font-semibold text-zinc-600 uppercase">deepseek-r1</div>
                                                            {nimSection && <p className="text-xs text-zinc-400 leading-relaxed normal-case border-t border-white/5 pt-2">{nimSection.replace('[NIM deepseek-r1]', '').trim()}</p>}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })()}

                                        {/* VPN Activity Timeline Sidebar */}
                                        <div className="space-y-6">
                                            <h3 className="text-xs font-semibold text-gray-500 tracking-widest flex items-center gap-3">
                                                <div className="h-4 w-[2px] bg-cyan-500" />
                                                VPN_CONNECTIVITY_SIGNATURES
                                            </h3>
                                            <div className="bg-white/[0.02] border border-white/5 rounded-[32px] p-6 space-y-4">
                                                {isVpnLoading ? (
                                                    <div className="flex justify-center py-4"><LoadingSpinner size="sm" /></div>
                                                ) : vpnActivity?.sessions?.length > 0 ? (
                                                    <div className="space-y-4">
                                                        {vpnActivity.sessions.map((session, idx) => (
                                                            <div key={idx} className="flex gap-4">
                                                                <div className="flex flex-col items-center">
                                                                    <div className={`h-2 w-2 rounded-full ${session.disconnected_at ? 'bg-gray-600' : 'bg-emerald-500 animate-pulse'}`} />
                                                                    {idx !== vpnActivity.sessions.length - 1 && <div className="w-[1px] h-full bg-white/5 my-1" />}
                                                                </div>
                                                                <div className="flex-1 space-y-1">
                                                                    <div className="flex items-center justify-between">
                                                                        <span className="text-xs font-semibold text-white">{session.disconnected_at ? 'CLOSED_SESSION' : 'ACTIVE_TUNNEL'}</span>
                                                                        <span className="text-xs font-semibold text-gray-500">
                                                                            {new Date(session.connected_at).toLocaleTimeString()}
                                                                        </span>
                                                                    </div>
                                                                    <div className="text-xs font-semibold text-gray-500 tracking-widest">
                                                                        IP: {session.assigned_vpn_ip} | BYTES: {(session.bytes_transferred / 1024).toFixed(1)} KB
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-6">
                                                        <div className="text-xs font-semibold text-red-400 tracking-widest uppercase mb-1 flex items-center justify-center gap-2">
                                                            <AlertCircle size={12} /> NO_ADJACENT_ACTIVITY
                                                        </div>
                                                        <p className="text-xs text-gray-600 font-bold">RESEARCHER WAS NOT CONNECTED DURING SUBMISSION WINDOW</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Action Footer Drawer */}
                            <div className="sticky bottom-0 p-8 border-t border-white/5 bg-[#0a0b0d]/80 backdrop-blur-md space-y-6">
                                <div className="flex flex-col gap-4">
                                    <textarea 
                                        className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs font-medium text-white placeholder:text-gray-600 outline-none focus:border-indigo-500 transition-all resize-none normal-case"
                                        placeholder="Add Internal Triage Findings or Request Reasoning..."
                                        rows={3}
                                        value={reviewComment}
                                        onChange={(e) => setReviewComment(e.target.value)}
                                    />
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        <button 
                                            onClick={() => reviewMutation.mutate({ action: 'NEEDS_INFO', comment: reviewComment })}
                                            className="btn bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500/20 py-3 text-xs font-semibold uppercase tracking-widest whitespace-nowrap disabled:opacity-30 disabled:grayscale"
                                            disabled={reviewMutation.isPending || !canDecision}
                                        >
                                            <HelpCircle size={14} /> REQUEST_UPDATE
                                        </button>
                                        <button 
                                            onClick={() => reviewMutation.mutate({ action: 'REJECTED', comment: reviewComment })}
                                            className="btn bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 py-3 text-xs font-semibold uppercase tracking-widest disabled:opacity-30 disabled:grayscale"
                                            disabled={reviewMutation.isPending || !canDecision}
                                        >
                                            <XCircle size={14} /> REJECT
                                        </button>
                                        <button 
                                            onClick={() => reviewMutation.mutate({ action: 'ACCEPTED', comment: reviewComment })}
                                            className="btn bg-emerald-500 border border-emerald-400 text-white shadow-lg shadow-emerald-500/20 py-3 text-xs font-semibold uppercase tracking-widest disabled:opacity-50 disabled:grayscale"
                                            disabled={reviewMutation.isPending || !canDecision}
                                        >
                                            <CheckCircle size={14} /> ACCEPT_ESC
                                        </button>
                                        <button 
                                            onClick={() => deployVerifyMutation.mutate(activeBugId)}
                                            className="btn bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 hover:bg-indigo-500/20 py-3 text-xs font-semibold uppercase tracking-widest relative overflow-hidden group disabled:opacity-30 disabled:grayscale"
                                            disabled={deployVerifyMutation.isPending || isAiRunning || !currentBug?.endpoint_url || !canEditMetadata}
                                        >
                                            {deployVerifyMutation.isPending || isAiRunning ? (
                                                <>
                                                    <Loader2 size={14} className="animate-spin" /> {isAiRunning ? 'VERIFYING...' : 'DEPLOYING...'}
                                                </>
                                            ) : (
                                                <>
                                                    <Zap size={14} className="group-hover:animate-pulse" /> DEPLOY_AI
                                                </>
                                            )}
                                            {/* Pulse Decor - triggers if running */}
                                            {isAiRunning && (
                                                <span className="absolute inset-0 bg-indigo-500/20 animate-pulse pointer-events-none" />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
