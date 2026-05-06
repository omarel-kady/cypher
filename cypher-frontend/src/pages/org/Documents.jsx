import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../../api';
import { toast } from 'react-toastify';
import {
  UploadCloud, FileText, CheckCircle, XCircle, Clock,
  Loader2, AlertTriangle, ChevronDown, RefreshCw, Bot,
  Shield, Plus, File, Trash2, X
} from 'lucide-react';
import { PageHeader } from '../../components/common';
import { PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';

const DOCUMENT_TYPES = [
  { value: 'BUSINESS_REG', label: 'Business Registration / Commercial Register' },
  { value: 'PASSPORT', label: 'Certificate of Incorporation' },
  { value: 'NATIONAL_ID', label: 'Tax Certificate' },
  { value: 'OTHER', label: 'Other Official Document' },
];

const STATUS_CONFIG = {
  APPROVED: { label: 'Approved', cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20', icon: CheckCircle },
  REJECTED: { label: 'Rejected', cls: 'text-red-400 bg-red-500/10 border-red-500/20', icon: XCircle },
  PENDING: { label: 'Pending', cls: 'text-amber-400 bg-amber-500/10 border-amber-500/20', icon: Clock },
};

const AI_CONFIG = {
  GOOD: { label: 'Good', cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  MODERATE: { label: 'Moderate', cls: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  BAD: { label: 'Bad', cls: 'text-red-400 bg-red-500/10 border-red-500/20' },
};

function DocCard({ doc }) {
  const [open, setOpen] = useState(false);
  const label = DOCUMENT_TYPES.find(d => d.value === doc.document_type)?.label ?? doc.document_type;
  const status = STATUS_CONFIG[doc.verification_status] || STATUS_CONFIG.PENDING;
  const StatusIcon = status.icon;
  const ai = AI_CONFIG[doc.ai_analysis_score];

  return (
    <div className={`bg-[#111214] border rounded-[24px] overflow-hidden transition-all ${open ? 'border-indigo-500/20' : 'border-white/5 hover:border-white/10'}`}>
      <button onClick={() => setOpen(v => !v)}
        className="w-full text-left px-6 py-5 flex items-center gap-4 group">
        {/* Icon */}
        <div className="w-10 h-10 rounded-[14px] bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
          <FileText size={16} className="text-indigo-400" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-white uppercase tracking-tight truncate group-hover:text-indigo-400 transition-colors mb-1">
            {label}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-indigo-300/70">
              {new Date(doc.submitted_at).toLocaleString()}
            </span>
            {doc.user_description && (
              <>
                <span className="text-white/20">·</span>
                <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-indigo-300/60 truncate max-w-[180px]">
                  {doc.user_description}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Badges */}
        <div className="flex items-center gap-2 shrink-0">
          {ai ? (
            <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-[0.1em] ${ai.cls}`}>
              {ai.label}
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.1em] text-indigo-300/50">
              <Bot size={9} /> Analyzing
            </span>
          )}
          <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-[0.1em] ${status.cls}`}>
            <StatusIcon size={9} /> {status.label}
          </span>
          <div className={`p-1.5 rounded-lg bg-white/5 border border-white/10 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>
            <ChevronDown size={12} className="text-white/40" />
          </div>
        </div>
      </button>

      {open && (
        <div className="px-6 pb-5 space-y-3 border-t border-white/5 pt-4">
          {doc.verification_status === 'REJECTED' && doc.admin_feedback && (
            <div className="flex items-start gap-3 bg-red-500/5 border border-red-500/15 rounded-2xl p-4">
              <AlertTriangle size={14} className="text-red-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] font-black uppercase tracking-[0.12em] text-red-400 mb-1">Rejection Feedback</div>
                <p className="text-xs font-medium text-red-300/80 leading-relaxed">{doc.admin_feedback}</p>
              </div>
            </div>
          )}
          {doc.verification_status === 'APPROVED' && (
            <div className="flex items-center gap-3 bg-emerald-500/5 border border-emerald-500/15 rounded-2xl p-4">
              <CheckCircle size={13} className="text-emerald-400 shrink-0" />
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">Document verified and approved.</span>
            </div>
          )}
          {doc.verification_status === 'PENDING' && (
            <div className="flex items-center gap-3 bg-amber-500/5 border border-amber-500/15 rounded-2xl p-4">
              <Clock size={13} className="text-amber-400 shrink-0" />
              <span className="text-xs font-bold uppercase tracking-widest text-amber-300/80">Review in progress — telemetry syncs upon verification.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function OrgDocuments() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const [docType, setDocType] = useState('BUSINESS_REG');
  const [description, setDesc] = useState('');
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [showUpload, setShowUpload] = useState(false);

  const { data: documentsData = [], isLoading } = useQuery({
    queryKey: ['my-org-documents'],
    queryFn: () => usersApi.getMyDocuments().then(r => r.data),
    refetchInterval: 8000,
  });

  const { mutate: uploadDoc, isPending } = useMutation({
    mutationFn: () => usersApi.uploadDocument(docType, file, description),
    onSuccess: () => {
      toast.success('Document submitted — AI analysis started.');
      setFile(null); setDesc(''); setDocType('BUSINESS_REG');
      setShowUpload(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      queryClient.invalidateQueries({ queryKey: ['my-org-documents'] });
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Upload failed.'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file) { toast.error('Select a file first.'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('File must be under 5MB.'); return; }
    uploadDoc();
  };

  const handleDrop = (e) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  };

  const pendingCount = documentsData.filter(d => d.verification_status === 'PENDING').length;
  const approvedCount = documentsData.filter(d => d.verification_status === 'APPROVED').length;
  const rejectedCount = documentsData.filter(d => d.verification_status === 'REJECTED').length;

  const approvedDocs = documentsData.filter(d => d.verification_status === 'APPROVED');
  const pendingDocs = documentsData.filter(d => d.verification_status === 'PENDING');
  const rejectedDocs = documentsData.filter(d => d.verification_status === 'REJECTED');

  if (isLoading) return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-36 rounded-[24px]" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <PremiumShimmer className="lg:col-span-2 h-[500px] rounded-[32px]" />
        <PremiumShimmer className="lg:col-span-3 h-[500px] rounded-[32px]" />
      </div>
    </div>
  );

  return (
    <div className="pb-20 space-y-8 leading-none">
      <div className="reveal-up">
        <PageHeader
          title="Documents"
          subtitle="Secure document repository for organizational verification and legal compliance."
          variant="premium"
          actions={
            <button
              onClick={() => setShowUpload(!showUpload)}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-widest transition-all shadow-lg ${showUpload
                  ? 'bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 shadow-red-500/5'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20'
                }`}
            >
              {showUpload ? <X size={14} /> : <Plus size={14} />}
              {showUpload ? 'Cancel Upload' : 'Add New Document'}
            </button>
          }
        />
      </div>

      {/* Stats */}
      <div className="reveal-up grid grid-cols-1 sm:grid-cols-3 gap-4">
        <PremiumStatBox title="Awaiting Review" value={pendingCount} icon={Clock} color="amber" trend="PENDING" />
        <PremiumStatBox title="Verified Docs" value={approvedCount} icon={CheckCircle} color="emerald" trend="VERIFIED" />
        <PremiumStatBox title="Rejected Documents" value={rejectedCount} icon={XCircle} color="red" trend="FLAGGED" />
      </div>

      {showUpload && (
        <div className="reveal-up max-w-2xl mx-auto">
          <div className="bg-[#111214] border border-white/5 rounded-[32px] p-7 space-y-6 shadow-2xl">
            {/* Panel header */}
            <div className="flex items-center gap-3 pb-5 border-b border-white/5">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                <Plus size={16} className="text-indigo-400" />
              </div>
              <span className="text-xs font-black uppercase tracking-[0.15em] text-white">Upload Document</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Doc type */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-[0.15em] text-indigo-400 mb-2">Document Type</label>
                  <select value={docType} onChange={e => setDocType(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-xs font-semibold text-white outline-none focus:border-indigo-500/50 transition-all appearance-none cursor-pointer">
                    {DOCUMENT_TYPES.map(t => <option key={t.value} value={t.value} className="bg-[#111214]">{t.label}</option>)}
                  </select>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-[0.15em] text-indigo-400 mb-2">Description</label>
                  <input type="text" value={description} onChange={e => setDesc(e.target.value)}
                    placeholder="Reason for submission…"
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-xs font-semibold text-white outline-none focus:border-indigo-500/50 transition-all placeholder-white/20" />
                </div>
              </div>

              {/* Drop zone */}
              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-[24px] flex flex-col items-center justify-center gap-3 cursor-pointer transition-all min-h-[160px] overflow-hidden
                  ${dragOver ? 'border-indigo-400 bg-indigo-500/10' :
                    file ? 'border-emerald-500/50 bg-emerald-500/5' :
                      'border-white/10 bg-white/[0.02] hover:border-indigo-500/30 hover:bg-indigo-500/5'}`}
              >
                <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden"
                  onChange={e => setFile(e.target.files[0] || null)} />

                {file ? (
                  <div className="text-center px-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mx-auto mb-2">
                      <File size={20} className="text-emerald-400" />
                    </div>
                    <div className="text-xs font-semibold text-white uppercase tracking-tight truncate max-w-[200px]">{file.name}</div>
                    <div className="text-[10px] font-black uppercase tracking-[0.1em] text-emerald-400 mt-1">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB · Ready
                    </div>
                    <button type="button" onClick={e => { e.stopPropagation(); setFile(null); }}
                      className="mt-3 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-red-400/70 hover:text-red-400 mx-auto transition-colors">
                      <Trash2 size={9} /> Remove
                    </button>
                  </div>
                ) : (
                  <div className="text-center px-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto mb-2">
                      <UploadCloud size={20} className="text-indigo-400" />
                    </div>
                    <div className="text-xs font-bold text-white uppercase tracking-tight">Drag & drop or click</div>
                  </div>
                )}
              </div>

              <button type="submit" disabled={isPending || !file}
                className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-3 disabled:opacity-40">
                {isPending
                  ? <><Loader2 size={15} className="animate-spin" /> Analyzing…</>
                  : <><Shield size={15} /> Submit Document</>
                }
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Approved Section */}
        <div className="reveal-up space-y-4">
          <div className="flex items-center gap-3 px-4">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
              <CheckCircle size={14} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Verified Documents</span>
          </div>
          <div className="bg-[#111214]/50 border border-white/5 rounded-[32px] p-4 space-y-3 min-h-[100px]">
            {approvedDocs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-10 opacity-20">
                <FileText size={24} className="mb-2" />
                <span className="text-[10px] font-bold uppercase tracking-widest">No verified docs</span>
              </div>
            ) : (
              approvedDocs.map(doc => <DocCard key={doc.document_id} doc={doc} />)
            )}
          </div>
        </div>

        {/* Review/Pending Section */}
        <div className="reveal-up space-y-4">
          <div className="flex items-center gap-3 px-4">
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <Clock size={14} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">In Review & Issues</span>
          </div>
          <div className="bg-[#111214]/50 border border-white/5 rounded-[32px] p-4 space-y-3 min-h-[100px]">
            {[...pendingDocs, ...rejectedDocs].length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-10 opacity-20">
                <RefreshCw size={24} className="mb-2" />
                <span className="text-[10px] font-bold uppercase tracking-widest">Clear queue</span>
              </div>
            ) : (
              [...pendingDocs, ...rejectedDocs].map(doc => <DocCard key={doc.document_id} doc={doc} />)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
