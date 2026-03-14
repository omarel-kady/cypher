import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../components/common.jsx';
import { FileText, CheckCircle, XCircle, Search, ExternalLink } from 'lucide-react';
import { toast } from 'react-toastify';
import { useState } from 'react';

export default function DocumentVerification() {
    const [isProcessing, setIsProcessing] = useState(false);

    // Fetch pending verifications
    const { data: documentsData, isLoading, refetch } = useQuery({
        queryKey: ['adminDocuments'],
        queryFn: async () => {
            const res = await adminApi.listDocuments({ status: 'PENDING', page: 1, page_size: 50 });
            return res.data;
        }
    });

    const handleVerify = async (docId, isApproved) => {
        try {
            setIsProcessing(true);
            await adminApi.verifyDocument(docId, {
                status: isApproved ? 'APPROVED' : 'REJECTED',
                admin_notes: isApproved ? 'Document meets requirements.' : 'Document is unreadable or invalid.'
            });
            toast.success(`Document safely ${isApproved ? 'approved' : 'rejected'}.`);
            refetch();
        } catch (err) {
            toast.error(err.userMessage || 'Failed to update document status');
        } finally {
            setIsProcessing(false);
        }
    };

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const documents = documentsData?.items || [];

    return (
        <div>
            <PageHeader
                title="ID & KYC Verification Queue"
                subtitle="Review uploaded identity documents to verify Researchers and Organizations."
            />

            <div className="card overflow-hidden">
                <div className="p-5 border-b border-gray-800 bg-gray-900/50 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <Search className="h-5 w-5 text-indigo-400" /> Pending Review
                    </h3>
                    <span className="bg-indigo-900/50 text-indigo-300 py-1 px-3 rounded-full text-xs font-bold border border-indigo-500/30">
                        {documents.length} in queue
                    </span>
                </div>

                {documents.length === 0 ? (
                    <EmptyState
                        icon={CheckCircle}
                        title="Queue is empty"
                        description="All uploaded documents have been processed."
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-gray-800/50 text-gray-400 border-b border-gray-800">
                                <tr>
                                    <th className="px-6 py-4 font-medium">User ID</th>
                                    <th className="px-6 py-4 font-medium">Document Type</th>
                                    <th className="px-6 py-4 font-medium">File Name</th>
                                    <th className="px-6 py-4 font-medium">Uploaded</th>
                                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {documents.map((doc) => (
                                    <tr key={doc.document_id} className="hover:bg-gray-800/20 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="font-mono text-gray-300">{doc.user_id.substring(0, 8)}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="px-2 py-0.5 rounded text-xs font-bold bg-gray-800 text-gray-300 border border-gray-700">
                                                {doc.document_type}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <a href={`/static/${doc.file_url}`} target="_blank" rel="noreferrer" className="flex items-center text-indigo-400 hover:text-indigo-300 font-medium">
                                                <FileText className="h-4 w-4 mr-1.5" />
                                                {doc.file_url.split('/').pop()} <ExternalLink className="h-3 w-3 ml-1" />
                                            </a>
                                        </td>
                                        <td className="px-6 py-4 text-gray-400">{new Date(doc.created_at).toLocaleString()}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => handleVerify(doc.document_id, true)}
                                                    disabled={isProcessing}
                                                    className="btn bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 py-1.5 px-3 text-xs"
                                                    title="Approve"
                                                >
                                                    <CheckCircle className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleVerify(doc.document_id, false)}
                                                    disabled={isProcessing}
                                                    className="btn bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30 py-1.5 px-3 text-xs"
                                                    title="Reject"
                                                >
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
        </div>
    );
}
