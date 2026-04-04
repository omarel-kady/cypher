import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../../api';
import { toast } from 'react-toastify';
import {
  UploadCloud, FileText, CheckCircle, XCircle, Clock,
  Loader2, AlertTriangle, ChevronDown, ChevronUp, RefreshCw, Bot
} from 'lucide-react';

// ── Document type options that match the backend enum ──────────────────────
const DOCUMENT_TYPES = [
  { value: 'BUSINESS_REG', label: 'Business Registration / Commercial Register' },
  { value: 'PASSPORT',     label: 'Certificate of Incorporation' },
  { value: 'NATIONAL_ID',  label: 'Tax Certificate' },
  { value: 'OTHER',        label: 'Other Official Document' },
];

// ── Status badge ───────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  switch (status) {
    case 'APPROVED':
      return <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-900/30 px-3 py-1 rounded-full border border-emerald-500/20"><CheckCircle className="h-3.5 w-3.5" />Approved</span>;
    case 'REJECTED':
      return <span className="flex items-center gap-1.5 text-xs font-bold text-red-400 bg-red-900/30 px-3 py-1 rounded-full border border-red-500/20"><XCircle className="h-3.5 w-3.5" />Rejected</span>;
    default:
      return <span className="flex items-center gap-1.5 text-xs font-bold text-amber-400 bg-amber-900/30 px-3 py-1 rounded-full border border-amber-500/20"><Clock className="h-3.5 w-3.5" />Pending</span>;
  }
}

// ── AI score badge ─────────────────────────────────────────────────────────
function AiScoreBadge({ score }) {
  if (!score) return <span className="text-xs text-gray-500 italic flex items-center gap-1"><Bot className="h-3.5 w-3.5" />AI Analyzing…</span>;
  const map = {
    GOOD:     { cls: 'text-emerald-400 bg-emerald-900/20 border-emerald-500/20', icon: '✅' },
    MODERATE: { cls: 'text-amber-400   bg-amber-900/20   border-amber-500/20',   icon: '⚠️' },
    BAD:      { cls: 'text-red-400     bg-red-900/20     border-red-500/20',     icon: '❌' },
  };
  const s = map[score] ?? map.MODERATE;
  return <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${s.cls}`}>{s.icon} AI: {score}</span>;
}

// ── Expandable history card ────────────────────────────────────────────────
function DocHistoryCard({ doc }) {
  const [open, setOpen] = useState(false);
  const label = DOCUMENT_TYPES.find(d => d.value === doc.document_type)?.label ?? doc.document_type;

  return (
    <div className="bg-gray-800/60 border border-gray-700/60 rounded-xl overflow-hidden transition-all">
      {/* Summary row */}
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-gray-800 transition-colors"
      >
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-indigo-500/10 shrink-0">
            <FileText className="h-5 w-5 text-indigo-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">{label}</p>
            {doc.user_description && (
              <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{doc.user_description}</p>
            )}
            <p className="text-xs text-gray-500 mt-1">{new Date(doc.submitted_at).toLocaleString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <AiScoreBadge score={doc.ai_analysis_score} />
          <StatusBadge status={doc.verification_status} />
          {open ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
        </div>
      </button>

      {/* Expanded detail — feedback is admin-only, user only sees status info */}
      {open && (
        <div className="px-5 pb-5 pt-1 space-y-3 border-t border-gray-700/50">
          {doc.verification_status === 'REJECTED' && doc.admin_feedback && (
            <div className="flex items-start gap-2 bg-red-900/20 rounded-xl p-3 text-sm border border-red-500/20">
              <AlertTriangle className="h-4 w-4 text-red-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-red-400 text-xs font-semibold mb-1">Admin Rejection Reason</p>
                <p className="text-red-300">{doc.admin_feedback}</p>
              </div>
            </div>
          )}
          {doc.verification_status === 'APPROVED' && (
            <div className="flex items-center gap-2 text-emerald-400 text-sm">
              <CheckCircle className="h-4 w-4" />
              <span>This document has been approved by our team.</span>
            </div>
          )}
          {doc.verification_status === 'PENDING' && (
            <p className="text-gray-500 text-sm">
              Your document is under review. You will be notified once our team makes a decision.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function OrgDocuments() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const [docType, setDocType]       = useState('BUSINESS_REG');
  const [description, setDesc]      = useState('');
  const [file, setFile]             = useState(null);
  const [dragOver, setDragOver]     = useState(false);

  const { data: documents = [], isLoading, refetch } = useQuery({
    queryKey: ['my-org-documents'],
    queryFn: () => usersApi.getMyDocuments().then(r => r.data),
    refetchInterval: 8000, // auto-refresh while AI is processing
  });

  const { mutate: uploadDoc, isPending } = useMutation({
    mutationFn: () => usersApi.uploadDocument(docType, file, description),
    onSuccess: () => {
      toast.success('Document submitted! Our AI is analyzing it now.');
      setFile(null);
      setDesc('');
      setDocType('BUSINESS_REG');
      if (fileInputRef.current) fileInputRef.current.value = '';
      queryClient.invalidateQueries({ queryKey: ['my-org-documents'] });
    },
    onError: (err) =>
      toast.error(err?.response?.data?.detail || 'Upload failed. Please try again.'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file) { toast.error('Please select a file first.'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('File must be under 5MB.'); return; }
    uploadDoc();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) setFile(dropped);
  };

  const pendingCount  = documents.filter(d => d.verification_status === 'PENDING').length;
  const approvedCount = documents.filter(d => d.verification_status === 'APPROVED').length;
  const rejectedCount = documents.filter(d => d.verification_status === 'REJECTED').length;

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Organization Documents</h1>
        <p className="text-gray-400 text-sm mt-1">
          Upload your business documents for verification. Our AI reviews each one automatically.
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Pending',  count: pendingCount,  color: 'amber'   },
          { label: 'Approved', count: approvedCount, color: 'emerald' },
          { label: 'Rejected', count: rejectedCount, color: 'red'     },
        ].map(({ label, count, color }) => (
          <div key={label} className={`bg-${color}-900/20 border border-${color}-500/20 rounded-xl p-4 text-center`}>
            <p className={`text-2xl font-bold text-${color}-400`}>{count}</p>
            <p className={`text-xs text-${color}-400/70 font-medium mt-1`}>{label}</p>
          </div>
        ))}
      </div>

      {/* ── Upload Section ───────────────────────────────────────────── */}
      <div className="bg-gray-900 border border-gray-700 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/20 flex items-center justify-center">
            <UploadCloud className="h-5 w-5 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Upload New Document</h2>
            <p className="text-xs text-gray-400">Accepted formats: PDF, JPG, PNG — Max 5 MB</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Row: type + description */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Document Type</label>
              <select
                value={docType}
                onChange={e => setDocType(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              >
                {DOCUMENT_TYPES.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Description <span className="normal-case text-gray-600">(optional)</span></label>
              <input
                type="text"
                value={description}
                onChange={e => setDesc(e.target.value)}
                placeholder="e.g. Q3 2024 Tax Certificate for UAE branch"
                className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>
          </div>

          {/* Drop zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all
              ${dragOver ? 'border-indigo-500 bg-indigo-500/10' : 'border-gray-700 hover:border-gray-500 hover:bg-gray-800/50'}
              ${file ? 'border-emerald-500/60 bg-emerald-900/10' : ''}`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={e => setFile(e.target.files[0] || null)}
            />
            {file ? (
              <>
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-emerald-400" />
                </div>
                <p className="text-sm font-semibold text-white">{file.name}</p>
                <p className="text-xs text-gray-400">{(file.size / 1024).toFixed(1)} KB — click to change</p>
              </>
            ) : (
              <>
                <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center">
                  <UploadCloud className="h-6 w-6 text-indigo-400" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-white">Drag & drop or click to select</p>
                  <p className="text-xs text-gray-500 mt-1">PDF, JPG, PNG up to 5 MB</p>
                </div>
              </>
            )}
          </div>

          {/* Submit button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending || !file}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              {isPending
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading & Analyzing…</>
                : <><UploadCloud className="h-4 w-4" /> Submit Document</>
              }
            </button>
          </div>
        </form>
      </div>

      {/* ── Submitted Documents History ──────────────────────────────── */}
      <div className="bg-gray-900 border border-gray-700 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gray-700/50 flex items-center justify-center">
              <FileText className="h-5 w-5 text-gray-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Submitted Documents</h2>
              <p className="text-xs text-gray-400">{documents.length} total submission{documents.length !== 1 ? 's' : ''}</p>
            </div>
          </div>
          <button
            onClick={() => refetch()}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 px-3 py-1.5 rounded-lg transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        <div className="p-4 space-y-3">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-7 w-7 text-indigo-400 animate-spin" />
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-10 w-10 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">No documents yet</p>
              <p className="text-gray-600 text-xs mt-1">Upload your first document above to get started.</p>
            </div>
          ) : (
            documents.map(doc => <DocHistoryCard key={doc.document_id} doc={doc} />)
          )}
        </div>
      </div>
    </div>
  );
}
