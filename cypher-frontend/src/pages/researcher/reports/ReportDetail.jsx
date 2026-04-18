import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reportsApi, reviewsApi } from '../../../api';
import { Loader2, ArrowLeft, MessageSquare, Star, AlertTriangle, Lock, Unlock } from 'lucide-react';
import { toast } from 'react-toastify';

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

export default function ResearcherReportDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [showRequestModal, setShowRequestModal] = useState(false);

    const { data: report, isLoading, isError } = useQuery({
        queryKey: ['report', id],
        queryFn: () => reportsApi.get(id).then((r) => r.data),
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
                        <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight truncate leading-tight">{report.title}</h1>
                        <div className="flex items-center gap-3 text-[10px] font-black text-gray-600 uppercase tracking-widest mt-1.5">
                            <span className="text-indigo-400/50 italic">PROTOCOL_REP_{report.report_id.substring(0, 10).toUpperCase()}</span>
                            <span>•</span>
                            <span>{report.submitted_at ? new Date(report.submitted_at).toLocaleDateString() : '—'}</span>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:ml-auto pt-4 sm:pt-0 border-t sm:border-none border-white/5">
                    {report.is_locked ? (
                        <div className="flex items-center gap-2">
                            <span className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-red-500/10 text-red-400 border border-red-500/20">
                                <Lock size={12} /> SECURED
                            </span>
                            {['SUBMITTED', 'NEEDS_INFO', 'DRAFT'].includes(status) && (
                                <button
                                    onClick={() => setShowRequestModal(true)}
                                    className="px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-white/5 text-gray-400 hover:text-white border border-white/5 transition-all"
                                >
                                    OVERRIDE
                                </button>
                            )}
                        </div>
                    ) : (
                        <span className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <Unlock size={12} /> READ_WRITE
                        </span>
                    )}
                    <StatusBadge status={status} />
                </div>
            </div>

            {/* Overview */}
            <div className="card p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] border border-white/5 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/[0.03] blur-[100px] pointer-events-none group-hover:bg-indigo-500/5 transition-all" />
                <h3 className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest mb-6 px-2">Discovery_Intelligence_Overview</h3>
                <p className="text-gray-400 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap relative z-10">{report.overview}</p>
            </div>

            {/* Bugs */}
            {report.bugs?.length > 0 && (
                <div className="space-y-6">
                    <div className="flex items-center gap-4 px-2">
                        <Box size={18} className="text-indigo-400" />
                        <h3 className="font-black text-white uppercase tracking-tighter text-lg sm:text-xl">Vulnerability Nodes ({report.bugs.length})</h3>
                    </div>

                    <div className="hidden lg:grid grid-cols-12 px-10 py-5 text-[10px] font-black text-indigo-400/60 uppercase tracking-widest border-b border-white/5 mb-2 leading-none">
                        <div className="col-span-4">Node Designation</div>
                        <div className="col-span-2 text-center">Threat Level</div>
                        <div className="col-span-2 text-center">Validated</div>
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
                                            <div className="text-sm sm:text-base font-black text-white uppercase tracking-tight truncate">{bug.bug_title}</div>
                                            <div className="text-[9px] font-black text-gray-600 uppercase tracking-widest mt-1 italic">{bug.bug_type}</div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-4 lg:contents pt-4 lg:pt-0 border-t lg:border-none border-white/5">
                                        <div className="lg:col-span-2 flex justify-start lg:justify-center">
                                            <div className="flex flex-col lg:items-center gap-1">
                                                <span className="text-[8px] font-black text-gray-700 uppercase tracking-[0.2em] lg:hidden">Initial</span>
                                                <span className={`text-[10px] sm:text-xs font-black uppercase tracking-widest ${SEVERITY_STYLES[repSev] || 'text-gray-400'}`}>
                                                    {repSev || '—'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="lg:col-span-2 flex justify-center">
                                            <div className="flex flex-col lg:items-center gap-1">
                                                <span className="text-[8px] font-black text-gray-700 uppercase tracking-[0.2em] lg:hidden">Assessed</span>
                                                <span className={`text-[10px] sm:text-xs font-black uppercase tracking-widest ${SEVERITY_STYLES[finalSev] || 'text-gray-600'}`}>
                                                    {finalSev || 'TRIAGE_PENDING'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="lg:col-span-2 flex justify-center">
                                            <div className="px-3 py-1.5 bg-black/40 border border-white/5 rounded-xl text-[10px] font-black text-gray-400 font-mono">
                                                {bug.final_cvss_score || '0.00'}
                                            </div>
                                        </div>

                                        <div className="lg:col-span-2 flex justify-end">
                                            <span className="text-[10px] font-black text-indigo-400/40 uppercase tracking-widest italic">{bugStatus}</span>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Triage Comments */}
            {comments.length > 0 && (
                <div className="card p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] border border-white/5 relative overflow-hidden group">
                    <h3 className="font-black text-white flex items-center gap-4 border-b border-white/5 pb-6 mb-8 uppercase tracking-tighter text-lg sm:text-xl">
                        <MessageSquare className="h-6 w-6 text-indigo-400" />
                        Triage Feed
                    </h3>
                    <div className="space-y-4">
                        {comments.map((c) => (
                            <div key={c.comment_id} className="p-6 sm:p-8 rounded-[24px] sm:rounded-[32px] bg-white/[0.02] border border-white/5 hover:border-indigo-500/10 transition-all">
                                <p className="text-xs sm:text-sm text-gray-400 leading-relaxed font-mono">{c.comment_text}</p>
                                <div className="flex items-center gap-2 mt-4 opacity-40">
                                    <Clock size={11} />
                                    <p className="text-[10px] font-black uppercase tracking-widest italic">{new Date(c.created_at).toLocaleString()}</p>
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
