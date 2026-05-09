import { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../../store/authStore';
import { reportsApi, reviewsApi } from '../../../api';
import { StatusBadge } from '../../../components/common';
import { Loader2, ArrowLeft, MessageSquare, Star, AlertTriangle, Lock, Unlock, Download, Box, Clock, Zap, ShieldAlert, CheckCircle2, Send, User, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import { motion } from 'framer-motion';
import CollaboratorPanel from '../../../components/researcher/CollaboratorPanel';

const STATUS_STYLES = {
    SUBMITTED:   'bg-blue-500/20 text-blue-400',
    IN_REVIEW:   'bg-yellow-500/20 text-yellow-400',
    NEEDS_INFO:  'bg-orange-500/20 text-orange-400',
    ACCEPTED:    'bg-green-500/20 text-green-400',
    REJECTED:    'bg-red-500/20 text-red-400',
    RESOLVED:    'bg-emerald-500/20 text-emerald-400',
    DISPUTED:    'bg-purple-500/20 text-purple-400',
    DRAFT:       'bg-gray-600/20 text-gray-500',
};

const SEVERITY_STYLES = {
    CRITICAL: 'text-red-500',
    HIGH:     'text-orange-400',
    MEDIUM:   'text-yellow-400',
    LOW:      'text-blue-400',
    NONE:     'text-gray-500',
};

function RateOrgCard({ reportId }) {
    const [rating, setRating] = useState(0);
    const [hovered, setHovered] = useState(0);
    const [comment, setComment] = useState('');
    const [submitted, setSubmitted] = useState(false);

    const mutation = useMutation({
        mutationFn: () => reviewsApi.create({
            report_id: reportId,
            rating,
            comment,
            review_type: 'ORGANIZATION_REVIEWED',
        }),
        onSuccess: () => {
            setSubmitted(true);
            toast.success('Review submitted successfully.');
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to submit review'),
    });

    if (submitted) {
        return (
            <div className="card p-6 flex items-center gap-3 text-emerald-400">
                <Star className="h-5 w-5 fill-current" />
                <span className="font-medium">Your review has been submitted. Thank you!</span>
            </div>
        );
    }

    return (
        <div className="card p-6 space-y-4">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <Star className="h-5 w-5 text-yellow-400" />
                Rate the Organization
            </h3>
            <p className="text-sm text-gray-400">Share your experience working on this program.</p>

            {/* Star picker */}
            <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                    <button
                        key={n}
                        type="button"
                        onMouseEnter={() => setHovered(n)}
                        onMouseLeave={() => setHovered(0)}
                        onClick={() => setRating(n)}
                        className="p-1 focus:outline-none"
                    >
                        <Star
                            className={`h-7 w-7 transition-colors ${
                                n <= (hovered || rating)
                                    ? 'text-yellow-400 fill-yellow-400'
                                    : 'text-gray-600'
                            }`}
                        />
                    </button>
                ))}
                {rating > 0 && (
                    <span className="ml-2 self-center text-sm text-gray-400">{rating}/5</span>
                )}
            </div>

            <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                className="input text-sm"
                placeholder="Describe your experience with this organization..."
            />

            <button
                onClick={() => mutation.mutate()}
                disabled={rating === 0 || mutation.isPending}
                className="btn-primary px-4 py-2 flex items-center gap-2 disabled:opacity-50"
            >
                {mutation.isPending && <Loader2 className="animate-spin h-4 w-4" />}
                Submit Review
            </button>
        </div>
    );
}

function ResubmitForm({ reportId, defaultTitle, defaultOverview }) {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [title, setTitle] = useState(defaultTitle);
    const [overview, setOverview] = useState(defaultOverview);

    const mutation = useMutation({
        mutationFn: () => reportsApi.update(reportId, { title, overview }),
        onSuccess: () => {
            toast.success('Report resubmitted successfully.');
            queryClient.invalidateQueries({ queryKey: ['report', reportId] });
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to resubmit report'),
    });

    return (
        <div className="card p-6 space-y-4 border border-orange-500/30">
            <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-400" />
                <h3 className="text-lg font-semibold text-white">Additional Information Required</h3>
            </div>
            <p className="text-sm text-gray-400">
                The triage team has requested more details. Update your report below and resubmit.
            </p>
            <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Title</label>
                <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="input"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Overview</label>
                <textarea
                    value={overview}
                    onChange={(e) => setOverview(e.target.value)}
                    rows={5}
                    className="input text-sm"
                />
            </div>
            <button
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending}
                className="btn-primary px-4 py-2 flex items-center gap-2"
            >
                {mutation.isPending && <Loader2 className="animate-spin h-4 w-4" />}
                Save &amp; Resubmit
            </button>
        </div>
    );
}

function RequestEditModal({ reportId, onClose }) {
    const queryClient = useQueryClient();
    const [reason, setReason] = useState('');

    const mutation = useMutation({
        mutationFn: () => reportsApi.requestEdit(reportId, { reason }),
        onSuccess: () => {
            toast.success('Edit permission request submitted. An admin will review it shortly.');
            queryClient.invalidateQueries({ queryKey: ['report', reportId] });
            onClose();
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to submit request'),
    });

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="card p-6 w-full max-w-md space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Unlock className="h-5 w-5 text-indigo-400" />
                    Request Edit Permission
                </h3>
                <p className="text-sm text-gray-400">
                    Reports are locked after submission. Explain why you need to make changes and an admin will review your request.
                </p>
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Reason for editing</label>
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        rows={4}
                        className="input text-sm"
                        placeholder="e.g. I found additional reproduction steps, or the endpoint URL was incorrect..."
                    />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
                    <button
                        type="button"
                        onClick={() => mutation.mutate()}
                        disabled={!reason.trim() || mutation.isPending}
                        className="btn-primary flex items-center gap-2 disabled:opacity-50"
                    >
                        {mutation.isPending && <Loader2 className="animate-spin h-4 w-4" />}
                        Submit Request
                    </button>
                </div>
            </div>
        </div>
    );
}

function MessageThreadPanel({ messages, input, setInput, onSend, isSending, endRef }) {
    return (
        <div className="card p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] border border-white/5 relative overflow-hidden">
            <h3 className="font-semibold text-white flex items-center gap-4 border-b border-white/5 pb-6 mb-8 uppercase tracking-tighter text-lg sm:text-xl">
                <MessageSquare className="h-6 w-6 text-indigo-400" />
                Discussion
            </h3>
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                {messages.length === 0 ? (
                    <div className="text-center py-20 text-gray-600 font-mono text-sm uppercase tracking-widest">
                        No messages yet. Start the conversation.
                    </div>
                ) : (
                    messages.map((m) => (
                        <div key={m.message_id} className={`flex flex-col gap-2 ${!m.is_from_triage ? 'items-end' : 'items-start'}`}>
                            <div className="flex items-center gap-2 text-xs text-gray-500 font-semibold uppercase tracking-widest">
                                <span>{m.is_from_triage ? `Triage · ${m.sender_name}` : `You · ${m.sender_name}`}</span>
                                <span className="opacity-40">{new Date(m.created_at).toLocaleTimeString()}</span>
                            </div>
                            <div className={`max-w-[85%] p-6 rounded-[24px] text-sm leading-relaxed ${!m.is_from_triage ? 'bg-indigo-600/20 border border-indigo-500/20 text-indigo-100 rounded-tr-none' : 'bg-white/[0.03] border border-white/10 text-gray-300 rounded-tl-none'}`}>
                                <p className="font-mono whitespace-pre-wrap">{m.content}</p>
                            </div>
                        </div>
                    ))
                )}
                <div ref={endRef} />
            </div>
            <div className="mt-8 flex gap-3 pt-8 border-t border-white/5">
                <input 
                    value={input} 
                    onChange={(e) => setInput(e.target.value)} 
                    onKeyDown={(e) => e.key === 'Enter' && onSend()} 
                    placeholder="Type your message... (@mention triage if needed)" 
                    className="input flex-1 bg-white/[0.02] border-white/10 focus:border-indigo-500/50" 
                />
                <button 
                    onClick={onSend} 
                    disabled={isSending || !input.trim()} 
                    className="btn-primary px-6 py-2.5 rounded-2xl flex items-center gap-2 disabled:opacity-40 transition-all"
                >
                    {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                    <span className="hidden sm:inline">Send</span>
                </button>
            </div>
        </div>
    );
}

export default function ResearcherReportDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [exporting, setExporting] = useState(false);

    const handleExportPdf = async () => {
        setExporting(true);
        try {
            const response = await reportsApi.exportPdf(id);
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const a = document.createElement('a');
            a.href = url;
            a.download = `report-${id.slice(0, 8)}.pdf`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch {
            toast.error('Failed to export PDF');
        } finally {
            setExporting(false);
        }
    };

    const [messageInput, setMessageInput] = useState('');
    const messagesEndRef = useRef(null);

    const { data: report, isLoading, isError } = useQuery({
        queryKey: ['report', id],
        queryFn: () => reportsApi.get(id).then((r) => r.data),
    });

    const { data: messages = [] } = useQuery({
        queryKey: ['reportMessages', id],
        queryFn: () => reportsApi.getMessages(id).then((r) => r.data),
    });

    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const userResearcherId = user?.researcher?.researcher_id ?? user?.researcher_id;
    const isOwner = report && userResearcherId && report.researcher_id === userResearcherId;

    const { data: collaborators = [] } = useQuery({
        queryKey: ['reportCollaborators', id],
        queryFn: () => reportsApi.getCollaborators(id).then((r) => r.data?.collaborators || []),
    });

    const myCollab = collaborators.find((c) => c.researcher_id === userResearcherId);
    const isPendingInvite = myCollab && myCollab.status === 'PENDING';

    const respondMutation = useMutation({
        mutationFn: (action) =>
            reportsApi.respondCollaborator(id, {
                action,
                collaborator_id: myCollab?.collaborator_id,
            }),
        onSuccess: () => {
            toast.success('Response sent');
            queryClient.invalidateQueries({ queryKey: ['reportCollaborators', id] });
            queryClient.invalidateQueries({ queryKey: ['report', id] });
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to respond'),
    });

    const timelineItems = [
        report?.created_at ? { key: 'created', label: 'Draft created', at: report.created_at } : null,
        report?.submitted_at ? { key: 'submitted', label: 'Report submitted', at: report.submitted_at } : null,
        report?.updated_at && report?.updated_at !== report?.submitted_at ? { key: 'updated', label: 'Last updated', at: report.updated_at } : null,
        report?.quality_score_overall !== null && report?.quality_score_overall !== undefined
            ? { key: 'quality', label: `Quality scored (${report.quality_score_overall}/100)`, at: report.updated_at || report.submitted_at || report.created_at }
            : null,
        ...collaborators.map((collab) => ({
            key: `collab-${collab.collaborator_id}`,
            label:
                collab.status === 'ACCEPTED'
                    ? `${collab.username} accepted collaboration`
                    : collab.status === 'DECLINED'
                      ? `${collab.username} declined collaboration`
                      : `${collab.username} invited to collaborate`,
            at: collab.accepted_at || collab.invited_at,
        })),
    ]
        .filter(Boolean)
        .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

    useEffect(() => {
        const token = useAuthStore.getState().token;
        if (!token) return;
        const apiUrl = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
        const url = `${apiUrl}/reports/${id}/comments/stream?token=${token}`;
        const es = new EventSource(url);
        
        es.onmessage = (event) => {
            try {
                const newMsg = JSON.parse(event.data);
                queryClient.setQueryData(['reportMessages', id], (old) => {
                    if (!old) return [newMsg];
                    if (old.find(m => m.message_id === newMsg.message_id)) return old;
                    return [...old, newMsg];
                });
            } catch (err) {
                console.error("SSE parse error", err);
            }
        };

        es.onerror = () => {
            console.error("SSE connection lost");
            es.close();
        };

        return () => es.close();
    }, [id, queryClient]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const msgMutation = useMutation({
        mutationFn: (content) => reportsApi.sendMessage(id, { content }),
        onSuccess: () => {
            setMessageInput('');
            queryClient.invalidateQueries({ queryKey: ['reportMessages', id] });
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to send message'),
    });

    if (isLoading) {
        return (
            <div className="flex justify-center py-20">
                <Loader2 className="animate-spin h-8 w-8 text-indigo-400" />
            </div>
        );
    }

    if (isError || !report) {
        return (
            <div className="card p-6 text-center text-red-400">
                Failed to load report. It may not exist or you do not have access.
            </div>
        );
    }

    const status = typeof report.status === 'object' ? report.status.value : report.status;
    const statusStyle = STATUS_STYLES[status] || 'text-gray-400';
    const comments = report.comments || [];

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-20">
            {isPendingInvite && (
                <motion.div 
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="card p-6 bg-indigo-600/10 border-indigo-500/30 flex flex-col sm:flex-row items-center justify-between gap-4"
                >
                    <div className="flex items-center gap-4">
                        <div className="h-12 w-12 bg-indigo-500/20 rounded-2xl flex items-center justify-center text-indigo-400">
                            <Users className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-white uppercase tracking-tighter">Collaboration Invite</h3>
                            <p className="text-xs text-indigo-400/60 uppercase tracking-widest font-bold">You've been invited to collaborate on this report</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => respondMutation.mutate('REJECT')}
                            className="btn-secondary px-6 py-2 text-xs font-semibold uppercase tracking-widest"
                        >
                            Decline
                        </button>
                        <button 
                            onClick={() => respondMutation.mutate('ACCEPT')}
                            className="btn-primary px-8 py-2 text-xs font-semibold uppercase tracking-widest flex items-center gap-2"
                        >
                            {respondMutation.isPending && <Loader2 className="h-3 w-3 animate-spin" />}
                            Accept Invitation
                        </button>
                    </div>
                </motion.div>
            )}

            {showRequestModal && (
                <RequestEditModal reportId={id} onClose={() => setShowRequestModal(false)} />
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/researcher/reports')}
                        className="p-3 rounded-2xl text-gray-400 hover:text-white bg-white/[0.03] border border-white/5 hover:bg-indigo-600/10 hover:border-indigo-500/20 transition-all shrink-0"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </button>
                    <div className="min-w-0">
                        <h1 className="text-xl sm:text-2xl font-semibold text-white uppercase tracking-tight truncate leading-tight">{report.title}</h1>
                        <div className="flex items-center gap-3 text-xs font-semibold text-gray-600 uppercase tracking-widest mt-1.5">
                            <span className="text-indigo-400/50 italic">REPORT_ID_{report.report_id.substring(0, 10).toUpperCase()}</span>
                            <span>•</span>
                            <span>{report.submitted_at ? new Date(report.submitted_at).toLocaleDateString() : '—'}</span>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:ml-auto pt-4 sm:pt-0 border-t sm:border-none border-white/5">
                    {report.is_locked ? (
                        <div className="flex items-center gap-2">
                            <span className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-widest bg-red-500/10 text-red-400 border border-red-500/20">
                                <Lock size={12} /> LOCKED
                            </span>
                            {['SUBMITTED', 'NEEDS_INFO', 'DRAFT'].includes(status) && (
                                <button
                                    onClick={() => setShowRequestModal(true)}
                                    className="px-4 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-widest bg-white/5 text-gray-400 hover:text-white border border-white/5 transition-all"
                                >
                                    REQUEST EDIT
                                </button>
                            )}
                        </div>
                    ) : (
                        <span className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-widest bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <Unlock size={12} /> EDITABLE
                        </span>
                    )}
                    <StatusBadge status={status} />
                    <button
                        onClick={handleExportPdf}
                        disabled={exporting}
                        className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl text-xs font-semibold uppercase tracking-widest text-zinc-400 hover:text-white transition-all disabled:opacity-50"
                    >
                        {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                        {exporting ? 'Exporting...' : 'Export PDF'}
                    </button>
                </div>
            </div>

            {/* Overview */}
            <div className="card p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] border border-white/5 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/[0.03] blur-[100px] pointer-events-none group-hover:bg-indigo-500/5 transition-all" />
                <h3 className="text-xs font-semibold text-indigo-400/60 uppercase tracking-widest mb-6 px-2">Report Summary</h3>
                <p className="text-gray-400 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap relative z-10">{report.overview}</p>
            </div>

            {/* AI Quality Score */}
            {report.quality_score_overall !== null && report.quality_score_overall !== undefined && (
                <div className="card p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] border border-indigo-500/20 relative overflow-hidden group bg-indigo-500/[0.02]">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 blur-[100px] pointer-events-none" />
                    <div className="flex items-center gap-4 mb-8">
                        <div className="h-10 w-10 bg-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-400">
                            <Zap className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-white uppercase tracking-tighter text-lg">AI Quality Score</h3>
                            <p className="text-xs text-indigo-400/60 uppercase tracking-widest font-bold">Assessed by Cypher AI</p>
                        </div>
                        <div className="ml-auto text-3xl font-semibold text-white">
                            {report.quality_score_overall}<span className="text-sm text-gray-500">/100</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {[
                            { label: 'Reproducibility', score: report.quality_score_reproducibility || 0 },
                            { label: 'Evidence', score: report.quality_score_evidence || 0 },
                            { label: 'Clarity', score: report.quality_score_clarity || 0 }
                        ].map((metric) => (
                            <div key={metric.label} className="space-y-2">
                                <div className="flex justify-between items-end">
                                    <span className="text-xs font-semibold uppercase tracking-widest text-gray-400">{metric.label}</span>
                                    <span className="text-xs font-bold text-white">{metric.score}%</span>
                                </div>
                                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${metric.score}%` }}
                                        transition={{ duration: 1, ease: 'easeOut' }}
                                        className={`h-full rounded-full ${metric.score >= 80 ? 'bg-emerald-400' : metric.score >= 50 ? 'bg-yellow-400' : 'bg-red-400'}`}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {report.bounty_payout && (
                <div className="card p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] border border-emerald-500/20 bg-emerald-500/[0.03]">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                        <div className="h-12 w-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                            <CheckCircle2 className="h-6 w-6" />
                        </div>
                        <div className="flex-1">
                            <h3 className="font-semibold text-white uppercase tracking-tighter text-lg">Bounty Credited</h3>
                            <p className="text-xs text-emerald-300/70 uppercase tracking-widest font-bold mt-1">
                                {report.bounty_payout.currency} {report.bounty_payout.researcher_bounty_amount} credited to your wallet
                            </p>
                        </div>
                        <button
                            onClick={() => navigate('/researcher/wallet')}
                            className="px-6 py-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/20 rounded-2xl text-xs font-semibold uppercase tracking-widest transition-all"
                        >
                            View Wallet
                        </button>
                    </div>
                </div>
            )}

            {/* Bugs */}
            {report.bugs?.length > 0 && (
                <div className="space-y-6">
                    <div className="flex items-center gap-4 px-2">
                        <Box size={18} className="text-indigo-400" />
                        <h3 className="font-semibold text-white uppercase tracking-tighter text-lg sm:text-xl">Reported Bugs ({report.bugs.length})</h3>
                    </div>

                    <div className="hidden lg:grid grid-cols-12 px-10 py-5 text-xs font-semibold text-indigo-400/60 uppercase tracking-widest border-b border-white/5 mb-2 leading-none">
                        <div className="col-span-4">Bug Title</div>
                        <div className="col-span-2 text-center">Severity</div>
                        <div className="col-span-2 text-center">Status</div>
                        <div className="col-span-2 text-center">CVSS</div>
                        <div className="col-span-2 text-right">State</div>
                    </div>

                    <div className="space-y-4">
                        {report.bugs.map((bug) => {
                            const finalSev = typeof bug.final_severity === 'object' ? bug.final_severity?.value : bug.final_severity;
                            const repSev = typeof bug.reported_severity === 'object' ? bug.reported_severity?.value : bug.reported_severity;
                            const bugStatus = typeof bug.status === 'object' ? bug.status?.value : bug.status;

                            return (
                                <motion.div
                                    key={bug.bug_id}
                                    className="flex flex-col lg:grid lg:grid-cols-12 items-stretch lg:items-center px-6 sm:px-10 py-6 sm:py-8 bg-[#111214] border border-white/5 rounded-[28px] sm:rounded-[40px] gap-6 relative overflow-hidden group"
                                >
                                    <div className="lg:col-span-4 flex items-center gap-4">
                                        <div className="h-10 w-10 bg-white/[0.03] rounded-2xl flex items-center justify-center text-gray-700 group-hover:text-indigo-400 transition-all shrink-0">
                                            <ShieldAlert size={18} />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-sm sm:text-base font-semibold text-white uppercase tracking-tight truncate">{bug.bug_title}</div>
                                            <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest mt-1 italic">{bug.bug_type}</div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-4 lg:contents pt-4 lg:pt-0 border-t lg:border-none border-white/5">
                                        <div className="lg:col-span-2 flex justify-start lg:justify-center">
                                            <div className="flex flex-col lg:items-center gap-1">
                                                <span className="text-xs font-semibold text-gray-700 uppercase tracking-widest lg:hidden">Initial</span>
                                                <span className={`text-xs sm:text-xs font-semibold uppercase tracking-widest ${SEVERITY_STYLES[repSev] || 'text-gray-400'}`}>
                                                    {repSev || '—'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="lg:col-span-2 flex justify-center">
                                            <div className="flex flex-col lg:items-center gap-1">
                                                <span className="text-xs font-semibold text-gray-700 uppercase tracking-widest lg:hidden">Assessed</span>
                                                <span className={`text-xs sm:text-xs font-semibold uppercase tracking-widest ${SEVERITY_STYLES[finalSev] || 'text-gray-600'}`}>
                                                    {finalSev || 'TRIAGE PENDING'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="lg:col-span-2 flex justify-center">
                                            <div className="px-3 py-1.5 bg-black/40 border border-white/5 rounded-xl text-xs font-semibold text-gray-400 font-mono">
                                                {bug.final_cvss_score || '0.00'}
                                            </div>
                                        </div>

                                        <div className="lg:col-span-2 flex justify-end">
                                            <span className="text-xs font-semibold text-indigo-400/40 uppercase tracking-widest italic">{bugStatus}</span>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Real-time Discussion */}
            <MessageThreadPanel 
                messages={messages} 
                input={messageInput} 
                setInput={setMessageInput} 
                onSend={() => msgMutation.mutate(messageInput)} 
                isSending={msgMutation.isPending} 
                endRef={messagesEndRef} 
            />

            {/* Collaborators */}
            <CollaboratorPanel reportId={id} isOwner={isOwner} />

            {timelineItems.length > 0 && (
                <div className="card p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] border border-white/5 relative overflow-hidden">
                    <h3 className="font-semibold text-white uppercase tracking-tighter text-lg sm:text-xl mb-6">Activity Timeline</h3>
                    <div className="space-y-4">
                        {timelineItems.map((item) => (
                            <div key={item.key} className="flex items-start gap-4">
                                <div className="mt-1.5 h-3 w-3 rounded-full bg-indigo-500/80 shrink-0" />
                                <div className="min-w-0">
                                    <div className="text-sm font-semibold text-white uppercase tracking-tight">{item.label}</div>
                                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-widest mt-1">
                                        {item.at ? new Date(item.at).toLocaleString() : 'Unknown time'}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Resubmit form — only shown when NEEDS_INFO */}
            {status === 'NEEDS_INFO' && (
                <ResubmitForm
                    reportId={id}
                    defaultTitle={report.title}
                    defaultOverview={report.overview}
                />
            )}

            {/* Rate Org — only shown when RESOLVED */}
            {status === 'RESOLVED' && (
                <RateOrgCard reportId={id} />
            )}
        </div>
    );
}
