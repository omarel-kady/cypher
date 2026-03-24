import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common.jsx';
import { FileText, CheckCircle, XCircle, Search, ScanFace, AlertTriangle } from 'lucide-react';
import { toast } from 'react-toastify';
import { useState } from 'react';
import KYCReportCard from '../../components/kyc/KYCReportCard';

const TABS = ['Documents', 'KYC Verifications'];

export default function DocumentVerification() {
    const [activeTab, setActiveTab] = useState('Documents');
    const [isProcessing, setIsProcessing] = useState(false);
    const [selectedKYCReport, setSelectedKYCReport] = useState(null);
    const queryClient = useQueryClient();

    // ── Legacy document queue ────────────────────────────────────────────────
    const { data: documentsData, isLoading: docsLoading, refetch: refetchDocs } = useQuery({
        queryKey: ['adminDocuments'],
        queryFn: async () => {
            const res = await adminApi.getDocuments({ status: 'PENDING', page: 1, page_size: 50 });
            return res.data;
        },
        enabled: activeTab === 'Documents',
    });

    const handleVerify = async (docId, isApproved) => {
        try {
            setIsProcessing(true);
            await adminApi.reviewDocument(docId, {
                approved: isApproved,
                admin_feedback: isApproved ? 'Document meets requirements.' : 'Document is unreadable or invalid.',
            });
            toast.success(`Document ${isApproved ? 'approved' : 'rejected'}.`);
            refetchDocs();
        } catch (err) {
            toast.error(err?.response?.data?.detail || 'Failed to update document status');
        } finally {
            setIsProcessing(false);
        }
    };

    // ── KYC queue ────────────────────────────────────────────────────────────
    const { data: kycData, isLoading: kycLoading, refetch: refetchKYC } = useQuery({
        queryKey: ['kyc-queue'],
        queryFn: async () => {
            const res = await adminApi.getKYCQueue({ page: 1, page_size: 50 });
            return res.data;
        },
        enabled: activeTab === 'KYC Verifications',
    });

    const { data: kycDetail, isLoading: kycDetailLoading } = useQuery({
        queryKey: ['kyc-report', selectedKYCReport],
        queryFn: async () => {
            const res = await adminApi.getKYCReport(selectedKYCReport);
            return res.data;
        },
        enabled: !!selectedKYCReport,
    });

    const documents = documentsData?.items || [];
    const kycReports = kycData?.items || [];

    return (
        <div>
            <PageHeader
                title="Verification Queue"
                subtitle="Review identity documents and KYC submissions."
            />

            {/* Tab switcher */}
            <div className="flex gap-1 border-b border-gray-800 mb-6">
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
                        {t}
                        {t === 'KYC Verifications' && kycData?.total > 0 && (
                            <span className="bg-amber-600 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">
                                {kycData.total}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* ── Legacy Documents Tab ── */}
            {activeTab === 'Documents' && (
                <div className="card overflow-hidden">
                    <div className="p-5 border-b border-gray-800 bg-gray-900/50 flex justify-between items-center">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <Search className="h-5 w-5 text-indigo-400" /> Pending Documents
                        </h3>
                        <span className="bg-indigo-900/50 text-indigo-300 py-1 px-3 rounded-full text-xs font-bold border border-indigo-500/30">
                            {documents.length} in queue
                        </span>
                    </div>

                    {docsLoading ? (
                        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
                    ) : documents.length === 0 ? (
                        <EmptyState icon={CheckCircle} title="Queue is empty" description="All uploaded documents have been processed." />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="bg-gray-800/50 text-gray-400 border-b border-gray-800">
                                    <tr>
                                        <th className="px-6 py-4 font-medium">User ID</th>
                                        <th className="px-6 py-4 font-medium">Document Type</th>
                                        <th className="px-6 py-4 font-medium">File</th>
                                        <th className="px-6 py-4 font-medium">Submitted</th>
                                        <th className="px-6 py-4 font-medium text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {documents.map((doc) => (
                                        <tr key={doc.document_id} className="hover:bg-gray-800/20 transition-colors">
                                            <td className="px-6 py-4 font-mono text-gray-300">{doc.user_id?.substring(0, 8)}</td>
                                            <td className="px-6 py-4">
                                                <span className="px-2 py-0.5 rounded text-xs font-bold bg-gray-800 text-gray-300 border border-gray-700">
                                                    {doc.document_type}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <a href={`/static/${doc.file_path?.split('/').pop()}`} target="_blank" rel="noreferrer"
                                                    className="flex items-center text-indigo-400 hover:text-indigo-300 font-medium">
                                                    <FileText className="h-4 w-4 mr-1.5" />
                                                    {doc.file_path?.split(/[/\\]/).pop() || 'View file'}
                                                </a>
                                            </td>
                                            <td className="px-6 py-4 text-gray-400">{new Date(doc.submitted_at).toLocaleString()}</td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex justify-end gap-2">
                                                    <button onClick={() => handleVerify(doc.document_id, true)} disabled={isProcessing}
                                                        className="btn bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 py-1.5 px-3 text-xs" title="Approve">
                                                        <CheckCircle className="h-4 w-4" />
                                                    </button>
                                                    <button onClick={() => handleVerify(doc.document_id, false)} disabled={isProcessing}
                                                        className="btn bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30 py-1.5 px-3 text-xs" title="Reject">
                                                        <XCircle className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* ── KYC Verifications Tab ── */}
            {activeTab === 'KYC Verifications' && (
                <>
                    {/* KYC Report Detail View (slide-in overlay) */}
                    {selectedKYCReport && (
                        <div className="fixed inset-0 z-40 flex items-start justify-end">
                            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedKYCReport(null)} />
                            <div className="relative w-full max-w-3xl h-full bg-gray-950 border-l border-gray-800 overflow-y-auto p-6 shadow-2xl">
                                {kycDetailLoading ? (
                                    <div className="flex justify-center items-center h-full">
                                        <LoadingSpinner size="lg" />
                                    </div>
                                ) : kycDetail ? (
                                    <KYCReportCard
                                        report={kycDetail}
                                        onClose={() => {
                                            setSelectedKYCReport(null);
                                            refetchKYC();
                                        }}
                                    />
                                ) : (
                                    <p className="text-red-400">Failed to load report.</p>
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
                                            <th className="px-6 py-4 font-medium text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-800">
                                        {kycReports.map((r) => (
                                            <tr key={r.report_id} className="hover:bg-gray-800/20 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="font-medium text-white">{r.user_full_name}</div>
                                                    <div className="text-gray-500 text-xs">{r.user_email}</div>
                                                </td>
                                                <td className="px-6 py-4 text-gray-400">{new Date(r.submitted_at).toLocaleString()}</td>
                                                <td className="px-6 py-4">
                                                    {r.face_match_confidence != null ? (
                                                        <span className={`font-bold ${r.face_match_confidence >= 85 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                            {r.face_match_confidence.toFixed(1)}%
                                                        </span>
                                                    ) : (
                                                        <span className="text-gray-600 italic text-xs">Processing…</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4">
                                                    {r.fail_count > 0 ? (
                                                        <span className="flex items-center gap-1 text-red-400 text-xs font-semibold">
                                                            <AlertTriangle className="h-3.5 w-3.5" />
                                                            {r.fail_count} FAIL{r.fail_count > 1 ? 'S' : ''}
                                                        </span>
                                                    ) : (
                                                        <span className="text-emerald-400 text-xs font-semibold flex items-center gap-1">
                                                            <CheckCircle className="h-3.5 w-3.5" />
                                                            Clean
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
