import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, usersApi, apiBaseUrl } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common.jsx';
import {
    FileText, CheckCircle, XCircle, ScanFace, AlertTriangle,
    ExternalLink, ChevronDown, ChevronUp, Bot, User, Loader2,
    Clock, RefreshCw, ShieldCheck, Building2
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useState, useEffect, useRef } from 'react';
import { ScrollReveal } from '../../components/animation';
import KYCReportCard from '../../components/kyc/KYCReportCard';

import KYCList from './KYCList';

const BASE_URL = apiBaseUrl;
const TABS = ['Document Validation', 'Identity (KYC)'];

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
function DocValidationCard({ doc, onVerify, onRetrigger, isProcessing, isRetriggering }) {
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
                            {doc.organization && (
                                <span className="flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300">
                                    <Building2 className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                                    {doc.organization.name}
                                </span>
                            )}
                        </div>
                        {doc.user_description && (
                            <p className="text-xs text-gray-400 mt-0.5 truncate max-w-md">{doc.user_description}</p>
                        )}
                        <p className="text-xs text-gray-600 mt-0.5">{new Date(doc.submitted_at).toLocaleString()}</p>
                    </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                    {/* Re-analyze button */}
                    <button
                        onClick={(e) => { e.stopPropagation(); onRetrigger(doc.document_id); }}
                        disabled={isRetriggering}
                        title="Re-run AI analysis"
                        className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-400/70 hover:text-indigo-300 border border-indigo-500/20 hover:border-indigo-500/40 bg-indigo-500/5 hover:bg-indigo-500/10 px-2.5 py-1.5 rounded-lg transition-all disabled:opacity-40"
                    >
                        <RefreshCw className={`h-3 w-3 ${isRetriggering ? 'animate-spin' : ''}`} />
                        {isRetriggering ? 'Re-analyzing…' : 'Re-analyze'}
                    </button>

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

                    {/* NVIDIA NIM AI Assessment */}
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
    const [retriggeringId, setRetriggeringId] = useState(null);
    const queryClient = useQueryClient();

    const [selectedOrgId, setSelectedOrgId] = useState('');
    const [orgSearch, setOrgSearch]         = useState('');
    const [dropdownOpen, setDropdownOpen]   = useState(false);
    const dropdownRef = useRef(null);

    // Fetch organizations list for filtering
    const { data: orgsData } = useQuery({
        queryKey: ['admin-organizations-list'],
        queryFn: () => adminApi.getOrganizations({ page_size: 100 }).then(r => r.data?.items ?? []),
        enabled: activeTab === 'Document Validation',
    });

    const orgs = orgsData ?? [];
    const filteredOrgs = orgs.filter(o =>
        o.name.toLowerCase().includes(orgSearch.toLowerCase()) ||
        (o.owner_name && o.owner_name.toLowerCase().includes(orgSearch.toLowerCase()))
    );

    const selectedOrgName = orgs.find(o => o.org_id === selectedOrgId)?.name || 'All Organizations';

    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Admin doc queue
    const { data: documentsData, isLoading: docsLoading, refetch: refetchDocs } = useQuery({
        queryKey: ['adminDocuments', selectedOrgId],
        queryFn: () => adminApi.getDocuments({
            status: 'PENDING',
            organization_id: selectedOrgId || undefined,
            page: 1,
            page_size: 50
        }).then(r => r.data),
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

    const { mutate: retriggerAi } = useMutation({
        mutationFn: (documentId) => usersApi.retriggerDocumentAnalysis(documentId),
        onMutate:  (documentId) => setRetriggeringId(documentId),
        onSuccess: () => {
            toast.success('AI re-analysis started — results will update shortly.');
            queryClient.invalidateQueries({ queryKey: ['adminDocuments'] });
            setRetriggeringId(null);
        },
        onError: (err) => {
            toast.error(err?.response?.data?.detail || 'Failed to retrigger analysis.');
            setRetriggeringId(null);
        },
    });

    const documents  = documentsData?.items ?? [];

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
                        {t === 'Document Validation' && <ShieldCheck className="h-4 w-4" />}
                        {t}
                        {t === 'Document Validation' && documents.length > 0 && (
                            <span className="bg-indigo-600 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">{documents.length}</span>
                        )}
                        {t === 'Identity (KYC)' && <ScanFace className="h-4 w-4 ml-1" />}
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
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <h2 className="text-base font-bold text-white">Organization Documents</h2>
                        <div className="flex items-center gap-3">
                            {/* Searchable Dropdown for Organizations */}
                            <div className="relative" ref={dropdownRef}>
                                <button
                                    onClick={() => setDropdownOpen(!dropdownOpen)}
                                    className="flex items-center justify-between gap-2 text-xs text-zinc-300 hover:text-white border border-white/10 hover:border-white/20 bg-zinc-900/60 px-3 py-2 rounded-lg transition-colors w-64 text-left h-[38px]"
                                >
                                    <div className="flex items-center gap-2 truncate">
                                        <Building2 className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                                        <span className="truncate">{selectedOrgName}</span>
                                    </div>
                                    <ChevronDown className="h-3 w-3 text-zinc-500 shrink-0" />
                                </button>

                                {dropdownOpen && (
                                    <div className="absolute right-0 mt-1.5 w-64 rounded-xl bg-zinc-950 border border-white/10 shadow-2xl z-50 p-2 space-y-2">
                                        <input
                                            type="text"
                                            placeholder="Search organization..."
                                            value={orgSearch}
                                            onChange={e => setOrgSearch(e.target.value)}
                                            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                                            onClick={e => e.stopPropagation()}
                                        />
                                        <div className="max-h-48 overflow-y-auto space-y-0.5 custom-scrollbar">
                                            <button
                                                onClick={() => {
                                                    setSelectedOrgId('');
                                                    setOrgSearch('');
                                                    setDropdownOpen(false);
                                                }}
                                                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                                                    selectedOrgId === '' ? 'bg-indigo-600 text-white font-semibold' : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                                                }`}
                                            >
                                                All Organizations
                                            </button>
                                            {filteredOrgs.length === 0 ? (
                                                <div className="text-zinc-600 text-center py-3 text-xs italic">No orgs found</div>
                                            ) : (
                                                filteredOrgs.map(o => (
                                                    <button
                                                        key={o.org_id}
                                                        onClick={() => {
                                                            setSelectedOrgId(o.org_id);
                                                            setOrgSearch('');
                                                            setDropdownOpen(false);
                                                        }}
                                                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors truncate ${
                                                            selectedOrgId === o.org_id ? 'bg-indigo-600 text-white font-semibold' : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                                                        }`}
                                                    >
                                                        {o.name}
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={() => refetchDocs()}
                                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 px-3 py-2 rounded-lg transition-colors h-[38px] shrink-0"
                            >
                                <RefreshCw className="h-3.5 w-3.5" /> Refresh
                            </button>
                        </div>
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
                                    onRetrigger={retriggerAi}
                                    isProcessing={isProcessing}
                                    isRetriggering={retriggeringId === doc.document_id}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ── Identity (KYC) Tab ── */}
            {activeTab === 'Identity (KYC)' && (
                <KYCList isTab={true} />
            )}
        </div>
    );
}
