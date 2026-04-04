import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { UploadCloud, CheckCircle, Clock, XCircle, FileText, Loader2, AlertTriangle } from 'lucide-react';
import { toast } from 'react-toastify';
import { usersApi } from '../../api';

const DOCUMENT_TYPES = [
  { value: 'BUSINESS_REG', label: 'Business Registration / Commercial Register' },
  { value: 'TAX_CERTIFICATE', label: 'Tax Certificate' },
  { value: 'INCORPORATION', label: 'Certificate of Incorporation' },
  { value: 'OTHER', label: 'Other Document' },
];

export default function OrgDocumentsSection() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState(null);

  const { register, handleSubmit, reset } = useForm({
    defaultValues: { document_type: 'BUSINESS_REG', description: '' }
  });

  const { data: documents, isLoading } = useQuery({
    queryKey: ['my-org-documents'],
    queryFn: () => usersApi.getMyDocuments().then(res => res.data),
  });

  const { mutate: uploadDoc, isPending } = useMutation({
    mutationFn: (data) => usersApi.uploadDocument(data.document_type, file, data.description),
    onSuccess: () => {
      toast.success('Document uploaded for AI review successfully.');
      setFile(null);
      reset();
      queryClient.invalidateQueries({ queryKey: ['my-org-documents'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to upload document');
    }
  });

  const onSubmit = (data) => {
    if (!file) {
      toast.error('Please select a file to upload.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be under 5MB for AI processing.');
      return;
    }
    uploadDoc(data);
  };

  const StatusBadge = ({ status }) => {
    switch (status) {
      case 'APPROVED': return <span className="flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-900/30 px-2.5 py-1 rounded-full border border-emerald-500/20"><CheckCircle className="h-3.5 w-3.5" /> Approved</span>;
      case 'REJECTED': return <span className="flex items-center gap-1 text-xs font-bold text-red-400 bg-red-900/30 px-2.5 py-1 rounded-full border border-red-500/20"><XCircle className="h-3.5 w-3.5" /> Rejected</span>;
      default: return <span className="flex items-center gap-1 text-xs font-bold text-amber-400 bg-amber-900/30 px-2.5 py-1 rounded-full border border-amber-500/20"><Clock className="h-3.5 w-3.5" /> Pending</span>;
    }
  };

  const ScoreBadge = ({ score }) => {
    if (!score) return <span className="text-gray-500 text-xs italic">Processing AI Analysis...</span>;
    if (score === 'GOOD') return <span className="text-emerald-400 text-xs font-bold font-mono">✅ GOOD</span>;
    if (score === 'BAD') return <span className="text-red-400 text-xs font-bold font-mono">❌ BAD</span>;
    return <span className="text-amber-400 text-xs font-bold font-mono">⚠️ MODERATE</span>;
  };

  return (
    <div className="space-y-8">
      {/* Upload Form */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6 border-b border-gray-700 pb-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
            <UploadCloud className="h-5 w-5 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Upload Organization Document</h2>
            <p className="text-sm text-gray-400">Our AI will automatically review and score your document.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-300">Document Type</label>
              <select 
                {...register('document_type')}
                className="w-full bg-gray-900 border border-gray-700 text-white text-sm rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {DOCUMENT_TYPES.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-300">Description (Optional)</label>
              <input 
                type="text"
                {...register('description')}
                placeholder="e.g., Q3 Tax Certificate for UAE Branch"
                className="w-full bg-gray-900 border border-gray-700 text-white text-sm rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-300">File Attachment</label>
            <div className="border-2 border-dashed border-gray-600 rounded-xl p-6 text-center hover:bg-gray-800/80 transition-colors">
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setFile(e.target.files[0])}
                className="hidden"
                id="doc-upload"
              />
              <label htmlFor="doc-upload" className="cursor-pointer flex flex-col items-center gap-2">
                <FileText className="h-8 w-8 text-gray-400" />
                <span className="text-sm font-medium text-white">
                  {file ? file.name : 'Click to upload PDF or Image'}
                </span>
                <span className="text-xs text-gray-500">Max size: 5MB</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isPending || !file}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50 transition-all"
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              {isPending ? 'Uploading & Analyzing...' : 'Submit Document'}
            </button>
          </div>
        </form>
      </div>

      {/* Uploaded Documents List */}
      <div className="bg-gray-800/30 border border-gray-700/50 rounded-2xl p-6">
        <h3 className="text-md font-bold text-white mb-4">Past Documents</h3>
        
        {isLoading ? (
          <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 text-gray-400 animate-spin" /></div>
        ) : documents?.length === 0 ? (
          <div className="text-center p-8 text-sm text-gray-500">No documents uploaded yet.</div>
        ) : (
          <div className="space-y-3">
            {documents?.map(doc => (
              <div key={doc.document_id} className="bg-gray-900 border border-gray-700 rounded-xl p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <FileText className="h-8 w-8 text-indigo-400 p-1.5 bg-indigo-500/10 rounded-lg shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-white capitalize">
                        {doc.document_type.replace('_', ' ')}
                      </p>
                      {doc.user_description && (
                        <p className="text-xs text-gray-400 mt-0.5">{doc.user_description}</p>
                      )}
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(doc.submitted_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={doc.verification_status} />
                    <ScoreBadge score={doc.ai_analysis_score} />
                  </div>
                </div>
                
                {doc.verification_status === 'REJECTED' && doc.admin_feedback && (
                  <div className="mt-3 text-xs bg-red-900/20 border border-red-500/20 text-red-300 p-3 rounded-xl flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <p><strong>Rejection Feedback:</strong> {doc.admin_feedback}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
