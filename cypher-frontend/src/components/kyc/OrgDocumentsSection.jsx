import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import {
  UploadCloud, CheckCircle, Clock, XCircle, FileText,
  Loader2, AlertTriangle, RefreshCw, Bot
} from 'lucide-react';
import { toast } from 'react-toastify';
import { usersApi } from '../../api';

const DOCUMENT_TYPES = [
  { value: 'BUSINESS_REG',  label: 'Business Registration / Commercial Register' },
  { value: 'PASSPORT',      label: 'Certificate of Incorporation' },
  { value: 'NATIONAL_ID',   label: 'Tax Certificate' },
  { value: 'OTHER',         label: 'Other Document' },
];

const STATUS_CONFIG = {
  APPROVED: { label: 'Approved', cls: 'text-emerald-400 bg-emerald-900/30 border-emerald-500/20', icon: CheckCircle },
  REJECTED: { label: 'Rejected', cls: 'text-red-400 bg-red-900/30 border-red-500/20',           icon: XCircle   },
  PENDING:  { label: 'Pending',  cls: 'text-amber-400 bg-amber-900/30 border-amber-500/20',      icon: Clock     },
};

const AI_SCORE_CONFIG = {
  GOOD:     { label: '✅ GOOD',     cls: 'text-emerald-400' },
  MODERATE: { label: '⚠️ MODERATE', cls: 'text-amber-400'  },
  BAD:      { label: '❌ BAD',      cls: 'text-red-400'     },
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.PENDING;
  const Icon = cfg.icon;
  return (
    <span className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border ${cfg.cls}`}>
      <Icon className="h-3.5 w-3.5" />
      {cfg.label}
    </span>
  );
}

function ScoreBadge({ score }) {
  if (!score) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-amber-400/70 italic">
        <RefreshCw className="h-3 w-3 animate-spin" /> AI Processing…
      </span>
    );
  }
  const cfg = AI_SCORE_CONFIG[score];
  if (!cfg) return null;
  return <span className={`text-xs font-bold font-mono ${cfg.cls}`}>{cfg.label}</span>;
}

export default function OrgDocumentsSection() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState(null);
  const [retriggeringId, setRetriggeringId] = useState(null);

  const { register, handleSubmit, reset } = useForm({
    defaultValues: { document_type: 'BUSINESS_REG', description: '' }
  });

  const { data: documents, isLoading } = useQuery({
    queryKey: ['my-org-documents'],
    queryFn:  () => usersApi.getMyDocuments().then(r => r.data),
    refetchInterval: 8000,   // poll so AI score updates automatically
  });

  const { mutate: uploadDoc, isPending } = useMutation({
    mutationFn: (data) => usersApi.uploadDocument(data.document_type, file, data.description),
    onSuccess: () => {
      toast.success('Document uploaded — AI analysis started.');
      setFile(null);
      reset();
      queryClient.invalidateQueries({ queryKey: ['my-org-documents'] });
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Upload failed.'),
  });

  const { mutate: retriggerAi } = useMutation({
    mutationFn: (documentId) => usersApi.retriggerDocumentAnalysis(documentId),
    onMutate:  (documentId) => setRetriggeringId(documentId),
    onSuccess: () => {
      toast.success('AI re-analysis started — results will update shortly.');
      queryClient.invalidateQueries({ queryKey: ['my-org-documents'] });
      setRetriggeringId(null);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.detail || 'Failed to retrigger analysis.');
      setRetriggeringId(null);
    },
  });

  const onSubmit = (data) => {
    if (!file) { toast.error('Please select a file.'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('File must be under 5 MB.'); return; }
    uploadDoc(data);
  };

  const docTypeLabel = (val) =>
    DOCUMENT_TYPES.find(t => t.value === val)?.label ?? val.replace(/_/g, ' ');

  return (
    <div className="space-y-8">

      {/* ── Upload Form ─────────────────────────────────────────────────── */}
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
                id="org-doc-upload"
              />
              <label htmlFor="org-doc-upload" className="cursor-pointer flex flex-col items-center gap-2">
                <FileText className="h-8 w-8 text-gray-400" />
                <span className="text-sm font-medium text-white">
                  {file ? file.name : 'Click to upload PDF or Image'}
                </span>
                <span className="text-xs text-gray-500">PDF, JPG, PNG — max 5 MB</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isPending || !file}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50 transition-all"
            >
              {isPending
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading &amp; Analyzing…</>
                : <><UploadCloud className="h-4 w-4" /> Submit Document</>
              }
            </button>
          </div>
        </form>
      </div>

      {/* ── Uploaded Documents List ──────────────────────────────────────── */}
      <div className="bg-gray-800/30 border border-gray-700/50 rounded-2xl p-6">
        <h3 className="text-md font-bold text-white mb-4">Submitted Documents</h3>

        {isLoading ? (
          <div className="flex justify-center p-8">
            <Loader2 className="h-6 w-6 text-gray-400 animate-spin" />
          </div>
        ) : !documents?.length ? (
          <div className="text-center p-8 text-sm text-gray-500">No documents uploaded yet.</div>
        ) : (
          <div className="space-y-3">
            {documents.map(doc => {
              const isRetriggering = retriggeringId === doc.document_id;
              return (
                <div key={doc.document_id} className="bg-gray-900 border border-gray-700 rounded-xl p-4 space-y-3">

                  {/* Top row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <FileText className="h-8 w-8 text-indigo-400 p-1.5 bg-indigo-500/10 rounded-lg shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-white">{docTypeLabel(doc.document_type)}</p>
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

                  {/* AI Feedback */}
                  {doc.ai_analysis_feedback && (
                    <div className="flex items-start gap-2 text-xs text-gray-400 bg-white/[0.03] border border-white/5 rounded-xl p-3">
                      <Bot className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                      <p><span className="text-indigo-400 font-semibold">AI Feedback: </span>{doc.ai_analysis_feedback}</p>
                    </div>
                  )}

                  {/* Admin Rejection Feedback */}
                  {doc.verification_status === 'REJECTED' && doc.admin_feedback && (
                    <div className="text-xs bg-red-900/20 border border-red-500/20 text-red-300 p-3 rounded-xl flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <p><strong>Rejection Feedback:</strong> {doc.admin_feedback}</p>
                    </div>
                  )}

                  {/* Re-analyze Button */}
                  <div className="flex justify-end pt-1">
                    <button
                      onClick={() => retriggerAi(doc.document_id)}
                      disabled={isRetriggering}
                      className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-400/70 hover:text-indigo-300 bg-indigo-500/5 hover:bg-indigo-500/10 border border-indigo-500/10 hover:border-indigo-500/30 px-3 py-1.5 rounded-lg transition-all disabled:opacity-40"
                    >
                      <RefreshCw className={`h-3 w-3 ${isRetriggering ? 'animate-spin' : ''}`} />
                      {isRetriggering ? 'Re-analyzing…' : 'Re-analyze with AI'}
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
