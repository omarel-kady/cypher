import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common.jsx';
import {
    FileText, CheckCircle, XCircle, ScanFace, AlertTriangle,
    ExternalLink, ChevronDown, ChevronUp, Bot, User, Loader2,
    Clock, RefreshCw, ShieldCheck
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useState } from 'react';
import { ScrollReveal } from '../../components/animation';
import KYCReportCard from '../../components/kyc/KYCReportCard';

const BASE_URL = 'http://localhost:8000';
const TABS = ['Document Validation', 'KYC Verifications'];

// ── AI score badge ───────────────────────────────────────────────────────────
function AiScoreBadge({ score }) {
    if (!score) return (
        <span className="flex items-center gap-1.5 text-xs text-gray-500 italic px-2.5 py-1 rounded-full border border-gray-700">
            <Bot className="h-3.5 w-3.5 animate-pulse" /> AI Analyzing…
        </span>
    );
    const map = {
        GOOD:     { cls: 'bg-emerald-900/50 text-emerald-300 border-emerald-500/30', icon: '✅' },
        MODERATE: { cls: 'bg-amber-900/50   text-amber-300   border-amber-500/30',   icon: '⚠️' },
        BAD:      { cls: 'bg-red-900/50     text-red-300     border-red-500/30',     icon: '❌' },
    };
    const s = map[score] ?? map.MODERATE;
    return (
        <span className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${s.cls}`}>
            {s.icon} AI Score: {score}
        </span>
    );
}

// ── Doc type label map ───────────────────────────────────────────────────────
const DOC_LABELS = {
    BUSINESS_REG: 'Business Registration',
    NATIONAL_ID:  'Tax Certificate',
    PASSPORT:     'Certificate of Incorporation',
    OTHER:        'Other Document',
};

// ── Single Document Validation Card ─────────────────────────────────────────
function DocValidationCard({ doc, onVerify, isProcessing }) {
    const [expanded, setExpanded] = useState(false);
    const [action,   setAction]   = useState(null);  // 'approve' | 'reject'
    const [feedback, setFeedback] = useState('');

    const filename  = doc.file_path?.split(/[/\\]/).pop();
    const fileUrl   = filename ? `${BASE_URL}/static/documents/${filename}` : null;
    const docLabel  = DOC_LABELS[doc.document_type] ?? doc.document_type;

    const scoreColor = {
        GOOD:     'border-emerald-500/40',
        MODERATE: 'border-amber-500/40',
        BAD:      'border-red-500/40',
    }[doc.ai_analysis_score] ?? 'border-gray-700';

    const handleConfirm = () => {
        if (action === 'reject' && !feedback.trim()) {
            toast.warning('Please provide a rejection reason for the user.');
            return;
        }
        onVerify(doc.document_id, action === 'approve', feedback || null);
        setAction(null);
        setFeedback('');
    };

    return (
        <div className={`bg-gray-900 border rounded-2xl overflow-hidden transition-all ${scoreColor}`}>
            {/* Card header */}
            <div
                className="flex items-center justify-between gap-4 px-6 py-4 cursor-pointer hover:bg-gray-800/40 transition-colors"
                onClick={() => setExpanded(v => !v)}
            >
                <div className="flex items-center gap-4 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center shrink-0">
                        <FileText className="h-5 w-5 text-indigo-400" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-white font-semibold text-sm">{docLabel}</span>
                            <AiScoreBadge score={doc.ai_analysis_score} />
                        </div>
                        {doc.user_description && (
                            <p className="text-xs text-gray-400 mt-0.5 truncate max-w-md">{doc.user_description}</p>
                        )}
                        <p className="text-xs text-gray-600 mt-0.5">{new Date(doc.submitted_at).toLocaleString()}</p>
                    </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                    {fileUrl && (
                        <a
                            href={fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={e => e.stopPropagation()}
                            className="flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 text-xs font-medium border border-indigo-500/20 px-3 py-1.5 rounded-lg hover:bg-indigo-500/10 transition-colors"
                        >
                            <ExternalLink className="h-3.5 w-3.5" />
                            View File
                        </a>
                    )}
                    {expanded
                        ? <ChevronUp className="h-4 w-4 text-gray-400" />
                        : <ChevronDown className="h-4 w-4 text-gray-400" />
                    }
                </div>
            </div>

            {/* Expanded detail */}
            {expanded && (
                <div className="border-t border-gray-800 px-6 pb-6 pt-4 space-y-4">
                    {/* User description box */}
                    {doc.user_description && (
                        <div className="flex items-start gap-3 bg-gray-800/60 rounded-xl p-4">
                            <User className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                            <div>
                                <p className="text-xs font-semibold text-gray-400 mb-1 uppercase tracking-wider">User Description</p>
                                <p className="text-gray-200 text-sm">{doc.user_description}</p>
                            </div>
                        </div>
                    )}

                    {/* Gemini AI Assessment — admin only */}
                    <div className={`flex items-start gap-3 rounded-xl p-4 border ${
                        doc.ai_analysis_score === 'GOOD'     ? 'bg-emerald-900/20 border-emerald-500/20' :
                        doc.ai_analysis_score === 'BAD'      ? 'bg-red-900/20     border-red-500/20' :
                        doc.ai_analysis_score === 'MODERATE' ? 'bg-amber-900/20   border-amber-500/20' :
                        'bg-gray-800/50 border-gray-700'
                    }`}>
                        <Bot className="h-5 w-5 text-indigo-400 mt-0.5 shrink-0" />
                        <div className="flex-1">
                            <p className="text-xs font-semibold text-indigo-400 mb-1.5 uppercase tracking-wider">NVIDIA NIM AI Analysis</p>
                            {doc.ai_analysis_feedback ? (
                                <p className="text-sm text-gray-200 leading-relaxed">{doc.ai_analysis_feedback}</p>
                            ) : (
                                <p className="text-sm text-gray-500 italic">Analysis is in progress — the page auto-refreshes.</p>
                            )}
                        </div>
                    </div>

                    {/* Admin action block */}
                    {!action ? (
                        <div className="flex gap-3 pt-1">
                            <button
                                onClick={() => setAction('approve')}
                                disabled={isProcessing}
                                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
                            >
                                <CheckCircle className="h-4 w-4" /> Approve
                            </button>
                            <button
                                onClick={() => setAction('reject')}
                                disabled={isProcessing}
                                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
                            >
                                <XCircle className="h-4 w-4" /> Reject
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-3 max-w-xl pt-1">
                            <div>
                                <label className="block text-xs font-semibold text-gray-400 mb-1.5">
                                    {action === 'reject' ? '❌ Rejection reason (required — shown to user)' : '✅ Optional note for user'}
                                </label>
                                <textarea
                                    value={feedback}
                                    onChange={e => setFeedback(e.target.value)}
                                    rows={3}
                                    placeholder={action === 'reject'
                                        ? 'e.g. Document is expired, unreadable, or wrong type…'
                                        : 'Optional approval note for the user…'
                                    }
                                    className="w-full bg-gray-800 border border-gray-600 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-indigo-500 resize-none"
                                />
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => { setAction(null); setFeedback(''); }}
                                    className="px-4 py-2 rounded-xl border border-gray-600 text-gray-300 hover:text-white text-sm transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleConfirm}
                                    disabled={isProcessing}
                                    className={`px-5 py-2 rounded-xl text-white text-sm font-semibold transition-colors disabled:opacity-50 ${
                                        action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'
                                    }`}
                                >
                                    {isProcessing
                                        ? <Loader2 className="h-4 w-4 animate-spin" />
                                        : `Confirm ${action === 'approve' ? 'Approval' : 'Rejection'}`
                                    }
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function DocumentVerification() {
    const [activeTab, setActiveTab]         = useState('Document Validation');
    const [isProcessing, setIsProcessing]   = useState(false);
    const [selectedKYCReport, setSelectedKYCReport] = useState(null);
    const queryClient = useQueryClient();

    // Admin doc queue
    const { data: documentsData, isLoading: docsLoading, refetch: refetchDocs } = useQuery({
        queryKey: ['adminDocuments'],
        queryFn: () => adminApi.getDocuments({ status: 'PENDING', page: 1, page_size: 50 }).then(r => r.data),
        enabled: activeTab === 'Document Validation',
        refetchInterval: activeTab === 'Document Validation' ? 8000 : false,
    });

    const handleVerify = async (docId, isApproved, adminFeedback) => {
        try {
            setIsProcessing(true);
            await adminApi.reviewDocument(docId, {
                approved: isApproved,
                admin_feedback: adminFeedback || (isApproved ? 'Document approved.' : 'Document rejected.'),
            });
            toast.success(`Document ${isApproved ? 'approved ✅' : 'rejected ❌'} successfully.`);
            refetchDocs();
        } catch (err) {
            toast.error(err?.response?.data?.detail || 'Failed to update document status');
        } finally {
            setIsProcessing(false);
        }
    };

    // KYC queue
    const { data: kycData, isLoading: kycLoading, refetch: refetchKYC } = useQuery({
        queryKey: ['kyc-queue'],
        queryFn: () => adminApi.getKYCQueue({ page: 1, page_size: 50 }).then(r => r.data),
        enabled: activeTab === 'KYC Verifications',
    });

    const { data: kycDetail, isLoading: kycDetailLoading } = useQuery({
        queryKey: ['kyc-report', selectedKYCReport],
        queryFn: () => adminApi.getKYCReport(selectedKYCReport).then(r => r.data),
        enabled: !!selectedKYCReport,
    });

    const documents  = documentsData?.items ?? [];
    const kycReports = kycData?.items ?? [];

    // Score breakdown for the header
    const aiBreakdown = {
        GOOD:     documents.filter(d => d.ai_analysis_score === 'GOOD').length,
        MODERATE: documents.filter(d => d.ai_analysis_score === 'MODERATE').length,
        BAD:      documents.filter(d => d.ai_analysis_score === 'BAD').length,
    };

    return (
        <div className="space-y-6">
            <ScrollReveal once={false} delay={0.05} distance={20}>
            <PageHeader
                title="Verification Queue"
                subtitle="Review submitted documents and KYC identity submissions."
            />
            </ScrollReveal>

            <ScrollReveal once={false} delay={0.1} distance={20}>
            {/* Tab switcher */}
            <div className="flex gap-1 border-b border-gray-800">
                {TABS.map(t => (
                    <button
                        key={t}
                        onClick={() => setActiveTab(t)}
                        className={`px-4 py-2 text-sm font-medium transition-colors flex items-center gap-2 ${
                            activeTab === t
                                ? 'text-indigo-400 border-b-2 border-indigo-400'
                                : 'text-gray-500 hover:text-gray-300'
                        }`}
                    >
                        {t === 'KYC Verifications' && <ScanFace className="h-4 w-4" />}
                        {t === 'Document Validation' && <ShieldCheck className="h-4 w-4" />}
                        {t}
                        {t === 'Document Validation' && documents.length > 0 && (
                            <span className="bg-indigo-600 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">{documents.length}</span>
                        )}
                        {t === 'KYC Verifications' && kycData?.total > 0 && (
                            <span className="bg-amber-600 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">{kycData.total}</span>
                        )}
                    </button>
                ))}
            </div>
            </ScrollReveal>

            {/* ── Document Validation Tab ── */}
            {activeTab === 'Document Validation' && (
                <div className="space-y-4">
                    {/* AI summary stats */}
                    {documents.length > 0 && (
                        <div className="grid grid-cols-4 gap-3">
                            <div className="bg-gray-800/60 border border-gray-700 rounded-xl p-4 text-center">
                                <p className="text-xl font-bold text-white">{documents.length}</p>
                                <p className="text-xs text-gray-400 mt-1">Pending Review</p>
                            </div>
                            <div className="bg-emerald-900/20 border border-emerald-500/20 rounded-xl p-4 text-center">
                                <p className="text-xl font-bold text-emerald-400">{aiBreakdown.GOOD}</p>
                                <p className="text-xs text-emerald-400/70 mt-1">AI: GOOD</p>
                            </div>
                            <div className="bg-amber-900/20 border border-amber-500/20 rounded-xl p-4 text-center">
                                <p className="text-xl font-bold text-amber-400">{aiBreakdown.MODERATE}</p>
                                <p className="text-xs text-amber-400/70 mt-1">AI: MODERATE</p>
                            </div>
                            <div className="bg-red-900/20 border border-red-500/20 rounded-xl p-4 text-center">
                                <p className="text-xl font-bold text-red-400">{aiBreakdown.BAD}</p>
                                <p className="text-xs text-red-400/70 mt-1">AI: BAD</p>
                            </div>
                        </div>
                    )}

                    {/* Queue header */}
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-white">Organization Documents</h2>
                        <button
                            onClick={() => refetchDocs()}
                            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 px-3 py-1.5 rounded-lg transition-colors"
                        >
                            <RefreshCw className="h-3.5 w-3.5" /> Refresh
                        </button>
                    </div>

                    {docsLoading ? (
                        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
                    ) : documents.length === 0 ? (
                        <EmptyState icon={CheckCircle} title="Queue is clear" description="All submitted organization documents have been reviewed." />
                    ) : (
                        <div className="space-y-3">
                            {documents.map(doc => (
                                <DocValidationCard
                                    key={doc.document_id}
                                    doc={doc}
                                    onVerify={handleVerify}
                                    isProcessing={isProcessing}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ── KYC Verifications Tab ── */}
            {activeTab === 'KYC Verifications' && (
                <>
                    {selectedKYCReport && (
                        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
                            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setSelectedKYCReport(null)} />
                            <div className="relative w-full max-w-5xl bg-[#0f1011] border border-white/10 rounded-2xl shadow-2xl overflow-hidden" style={{ maxHeight: '90vh' }}>
                                {kycDetailLoading ? (
                                    <div className="flex justify-center items-center py-24"><LoadingSpinner size="lg" /></div>
                                ) : kycDetail ? (
                                    <KYCReportCard
                                        report={kycDetail}
                                        onClose={() => { setSelectedKYCReport(null); refetchKYC(); }}
                                    />
                                ) : (
                                    <p className="text-red-400 p-6">Failed to load report.</p>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="card overflow-hidden">
                        <div className="p-5 border-b border-gray-800 bg-gray-900/50 flex justify-between items-center">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                <ScanFace className="h-5 w-5 text-indigo-400" /> KYC Submissions
                            </h3>
                            <span className="bg-amber-900/50 text-amber-300 py-1 px-3 rounded-full text-xs font-bold border border-amber-500/30">
                                {kycReports.length} pending review
                            </span>
                        </div>

                        {kycLoading ? (
                            <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
                        ) : kycReports.length === 0 ? (
                            <EmptyState icon={CheckCircle} title="Queue is empty" description="All KYC submissions have been reviewed." />
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm whitespace-nowrap">
                                    <thead className="bg-gray-800/50 text-gray-400 border-b border-gray-800">
                                        <tr>
                                            <th className="px-6 py-4 font-medium">User</th>
                                            <th className="px-6 py-4 font-medium">Submitted</th>
                                            <th className="px-6 py-4 font-medium">Face Match</th>
                                            <th className="px-6 py-4 font-medium">AI Flags</th>
                                            <th className="px-6 py-4 font-medium text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-800">
                                        {kycReports.map(r => (
                                            <tr key={r.report_id} className="hover:bg-gray-800/20 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="font-medium text-white">{r.user_full_name}</div>
                                                    <div className="text-gray-500 text-xs">{r.user_email}</div>
                                                </td>
                                                <td className="px-6 py-4 text-gray-400 text-xs">{new Date(r.submitted_at).toLocaleString()}</td>
                                                <td className="px-6 py-4">
                                                    {r.face_match_confidence != null ? (
                                                        <span className={`font-bold ${r.face_match_confidence >= 85 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                            {r.face_match_confidence.toFixed(1)}%
                                                        </span>
                                                    ) : <span className="text-gray-600 italic text-xs">Processing…</span>}
                                                </td>
                                                <td className="px-6 py-4">
                                                    {r.fail_count > 0 ? (
                                                        <span className="flex items-center gap-1 text-red-400 text-xs font-semibold">
                                                            <AlertTriangle className="h-3.5 w-3.5" />
                                                            {r.fail_count} FAIL{r.fail_count > 1 ? 'S' : ''}
                                                        </span>
                                                    ) : (
                                                        <span className="text-emerald-400 text-xs font-semibold flex items-center gap-1">
                                                            <CheckCircle className="h-3.5 w-3.5" /> Clean
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <button
                                                        onClick={() => setSelectedKYCReport(r.report_id)}
                                                        className="btn bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 hover:bg-indigo-600/30 py-1.5 px-4 text-xs font-semibold"
                                                    >
                                                        Review
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
