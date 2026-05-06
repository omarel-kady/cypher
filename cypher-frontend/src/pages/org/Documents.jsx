import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../../api';
import { toast } from 'react-toastify';
import {
  UploadCloud, FileText, CheckCircle, XCircle, Clock,
  Loader2, AlertTriangle, ChevronDown, RefreshCw, Bot,
  Shield, Plus, File, Trash2, X
} from 'lucide-react';
import { PageHeader, EncryptButton } from '../../components/common';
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
  const label = DOCUMENT_TYPES.find(d => d.value === doc.document_type)?.label ?? doc.document_type;
  const status = STATUS_CONFIG[doc.verification_status] || STATUS_CONFIG.PENDING;
  const StatusIcon = status.icon;
  const ai = AI_CONFIG[doc.ai_analysis_score];

  // Subtle background tints per status
  const bgTint = {
    APPROVED: 'bg-emerald-500/[0.03] border-emerald-500/10',
    REJECTED: 'bg-red-500/[0.03] border-red-500/10',
    PENDING: 'bg-amber-500/[0.03] border-amber-500/10',
  }[doc.verification_status] || 'bg-white/[0.02] border-white/5';

  return (
    <div className={`group relative ${bgTint} border p-5 sm:p-6 rounded-[32px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] flex flex-col h-full`}>
      <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 blur-[40px] group-hover:bg-indigo-500/10 transition-all pointer-events-none" />

      {/* Top row: Icon + status badge */}
      <div className="flex justify-between items-start mb-5 relative z-10">
        <div className="w-11 h-11 rounded-[18px] bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
          <FileText size={18} className="text-indigo-400" />
        </div>
        
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border whitespace-nowrap ${status.cls}`}>
          <StatusIcon size={12} className="shrink-0" />
          <span className="text-[10px] font-black uppercase tracking-[0.12em]">{status.label}</span>
        </div>
      </div>

      {/* Info */}
      <div className="mb-6 relative z-10 flex-1">
        <h3 className="text-sm sm:text-base font-bold text-white tracking-tighter uppercase group-hover:text-indigo-400 transition-colors leading-tight mb-2 line-clamp-2">
          {label}
        </h3>
        <div className="text-[10px] text-indigo-400/60 font-bold uppercase tracking-widest flex items-center gap-1.5">
          <Clock size={10} className="shrink-0" />
          {new Date(doc.submitted_at).toLocaleDateString()}
        </div>
      </div>

      {/* Stats bar */}
      <div className="flex items-center relative z-10 mb-5 py-4 border-y border-white/5">
        <div className="flex-1">
            <div className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-500 mb-1.5 flex items-center gap-1.5">
              <Bot size={10} /> AI Analysis
            </div>
            {ai ? (
              <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-[0.1em] ${ai.cls}`}>
                {ai.label}
              </span>
            ) : (
              <span className="text-[10px] font-bold text-white/20 italic lowercase">analysing...</span>
            )}
        </div>
        {doc.user_description && (
          <>
            <div className="w-px h-8 bg-white/5 mx-4 shrink-0" />
            <div className="flex-1 min-w-0">
               <div className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-500 mb-1.5">Reference</div>
               <div className="text-[10px] font-bold text-white/60 truncate uppercase tracking-tight">{doc.user_description}</div>
            </div>
          </>
        )}
      </div>

      {/* Contextual Message */}
      <div className="relative z-10 mt-auto pt-2">
          {doc.verification_status === 'REJECTED' ? (
            <div className="p-3 bg-red-500/10 rounded-2xl border border-red-500/20">
               <div className="text-[8px] font-black uppercase tracking-widest text-red-400 mb-1 flex items-center gap-1">
                  <AlertTriangle size={8} /> Admin Feedback
               </div>
               <p className="text-[10px] text-red-300/80 leading-relaxed line-clamp-2">{doc.admin_feedback || 'No specific reason provided.'}</p>
            </div>
          ) : doc.verification_status === 'APPROVED' ? (
            <div className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
               <Shield size={12} className="text-emerald-400" />
               <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">Identity Verified</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-2 bg-amber-500/5 rounded-xl border border-amber-500/10">
               <RefreshCw size={12} className="text-amber-400 animate-spin-slow" />
               <span className="text-[9px] font-black uppercase tracking-widest text-amber-400/60">Verification Pending</span>
            </div>
          )}
      </div>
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
  const [docTab, setDocTab] = useState('approved');
  
  // Prevent scroll when modal is open
  useEffect(() => {
    if (showUpload) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [showUpload]);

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
      <div className="space-y-6">
        <PremiumShimmer className="h-10 w-48 rounded-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
           {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-64 rounded-[32px]" />)}
        </div>
      </div>
    </div>
  );

  return (
    <div className="pb-20 space-y-10 leading-none">
      <div className="animate-fadeIn">
        <PageHeader
          title="Secure Documents"
          subtitle="Secure document repository for organizational verification and legal compliance."
          variant="premium"
          actions={
            <EncryptButton
              onClick={() => setShowUpload(!showUpload)}
              targetText={showUpload ? 'Cancel' : 'New Document'}
              icon={showUpload ? X : Plus}
              className={showUpload ? "!bg-red-500/10 !border-red-500/20 !text-red-400 hover:!text-red-300" : ""}
            />
          }
        />
      </div>

      {/* Stats */}
      <div className="reveal-up grid grid-cols-1 sm:grid-cols-3 gap-4">
        <PremiumStatBox title="Awaiting Review" value={pendingCount} icon={Clock} color="amber" trend="PENDING" />
        <PremiumStatBox title="Verified Docs" value={approvedCount} icon={CheckCircle} color="emerald" trend="VERIFIED" />
        <PremiumStatBox title="Rejected Documents" value={rejectedCount} icon={XCircle} color="red" trend="FLAGGED" />
      </div>

      {showUpload && createPortal(
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xl transition-all duration-300">
          <div className="animate-fade-in-up w-full max-w-2xl bg-[#111214] border border-white/5 rounded-[40px] p-8 sm:p-10 space-y-8 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[80px] pointer-events-none" />
            
            <button 
              onClick={() => setShowUpload(false)}
              className="absolute top-8 right-8 w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/10 transition-all z-20"
            >
              <X size={20} />
            </button>

            {/* Panel header */}
            <div className="flex items-center gap-4 pb-6 border-b border-white/5 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-inner">
                <UploadCloud size={20} />
              </div>
              <div>
                <span className="block text-sm font-black uppercase tracking-[0.2em] text-white">Upload New Document</span>
                <span className="block text-[10px] font-bold uppercase tracking-widest text-indigo-400/60 mt-0.5">Secure Encryption Enabled</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Doc type */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400/70 mb-3 ml-1">Document Type</label>
                  <div className="relative group">
                    <select value={docType} onChange={e => setDocType(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-xs font-bold text-white outline-none focus:border-indigo-500/50 transition-all appearance-none cursor-pointer uppercase tracking-tight">
                      {DOCUMENT_TYPES.map(t => <option key={t.value} value={t.value} className="bg-[#111214]">{t.label}</option>)}
                    </select>
                    <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 text-white/20 pointer-events-none group-hover:text-indigo-400/50 transition-colors" size={16} />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400/70 mb-3 ml-1">Reference/Name</label>
                  <input type="text" value={description} onChange={e => setDesc(e.target.value)}
                    placeholder="e.g. 2024 Q2 TAX"
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-xs font-bold text-white outline-none focus:border-indigo-500/50 transition-all placeholder-white/10 uppercase tracking-tight" />
                </div>
              </div>

              {/* Drop zone */}
              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-[32px] flex flex-col items-center justify-center gap-4 cursor-pointer transition-all min-h-[200px] overflow-hidden
                  ${dragOver ? 'border-indigo-400 bg-indigo-500/10 scale-[0.99]' :
                    file ? 'border-emerald-500/50 bg-emerald-500/5' :
                      'border-white/10 bg-white/[0.02] hover:border-indigo-500/30 hover:bg-indigo-500/5'}`}
              >
                <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden"
                  onChange={e => setFile(e.target.files[0] || null)} />

                {file ? (
                  <div className="text-center px-6">
                    <div className="w-16 h-16 rounded-[24px] bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4 shadow-2xl shadow-emerald-500/20">
                      <File size={28} className="text-emerald-400" />
                    </div>
                    <div className="text-sm font-bold text-white uppercase tracking-tight truncate max-w-[280px] mb-1.5">{file.name}</div>
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full inline-block">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB · READY FOR UPLOAD
                    </div>
                    <button type="button" onClick={e => { e.stopPropagation(); setFile(null); }}
                      className="mt-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.25em] text-red-400/50 hover:text-red-400 mx-auto transition-all hover:scale-105">
                      <Trash2 size={12} /> Discard File
                    </button>
                  </div>
                ) : (
                  <div className="text-center px-6">
                    <div className="w-16 h-16 rounded-[24px] bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                      <UploadCloud size={28} className="text-indigo-400" />
                    </div>
                    <div className="text-sm font-black uppercase tracking-[0.2em] text-white/80">Drop file or click to browse</div>
                    <div className="text-[10px] font-bold text-white/30 uppercase mt-2 tracking-widest">PDF, JPG, PNG (MAX 5MB)</div>
                  </div>
                )}
              </div>

              <div className="pt-4 flex flex-col sm:flex-row gap-4">
                 <button type="button" onClick={() => setShowUpload(false)}
                   className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all">
                   Cancel Operation
                 </button>
                 <button type="submit" disabled={isPending || !file}
                   className="flex-[2] py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-3 disabled:opacity-40 active:scale-[0.98]">
                   {isPending
                     ? <><Loader2 size={18} className="animate-spin" /> Securing Payload…</>
                     : <><Shield size={18} /> Encrypt & Upload Document</>
                   }
                 </button>
              </div>
            </form>
          </div>
        </div>
      , document.body)}

      {/* ── In Progress — always visible ── */}
      <div className="space-y-8">
        <div className="flex items-center gap-4 px-4">
          <div className="w-10 h-10 flex items-center justify-center bg-amber-500/10 border border-amber-500/20 rounded-[18px] text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.1)]">
            <Clock size={18} />
          </div>
          <div>
            <span className="block text-[11px] font-black uppercase tracking-[0.2em] text-white">In Progress</span>
            <span className="block text-[9px] font-bold uppercase tracking-widest text-amber-500/60 mt-0.5">Awaiting Verification</span>
          </div>
          <div className="h-px flex-1 bg-gradient-to-r from-amber-500/20 to-transparent ml-4" />
        </div>

        {pendingDocs.length === 0 ? (
          <div className="bg-[#111214]/30 border border-white/5 rounded-[40px] py-16 flex flex-col items-center justify-center opacity-20 text-center px-6">
            <RefreshCw size={24} className="mb-4 text-amber-400/50" />
            <div className="text-xs font-black uppercase tracking-[0.2em]">Queue Clear</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
            {pendingDocs.map(doc => <DocCard key={doc.document_id} doc={doc} />)}
          </div>
        )}
      </div>

      {/* ── Tab switcher: Approved / Rejected ── */}
      <div className="space-y-8">
        {/* Tab bar */}
        <div className="flex items-center gap-3 px-2">
          <button
            onClick={() => setDocTab('approved')}
            className={`flex items-center gap-2.5 px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 border ${
              docTab === 'approved'
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                : 'bg-white/[0.02] text-white/40 border-white/5 hover:bg-white/5 hover:text-white/60'
            }`}
          >
            <CheckCircle size={14} />
            Approved
            <span className={`ml-1 px-2 py-0.5 rounded-full text-[9px] font-black ${
              docTab === 'approved'
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'bg-white/5 text-white/30'
            }`}>{approvedCount}</span>
          </button>

          <button
            onClick={() => setDocTab('rejected')}
            className={`flex items-center gap-2.5 px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 border ${
              docTab === 'rejected'
                ? 'bg-red-500/15 text-red-400 border-red-500/30 shadow-[0_0_20px_rgba(239,68,68,0.15)]'
                : 'bg-white/[0.02] text-white/40 border-white/5 hover:bg-white/5 hover:text-white/60'
            }`}
          >
            <XCircle size={14} />
            Rejected
            <span className={`ml-1 px-2 py-0.5 rounded-full text-[9px] font-black ${
              docTab === 'rejected'
                ? 'bg-red-500/20 text-red-400'
                : 'bg-white/5 text-white/30'
            }`}>{rejectedCount}</span>
          </button>
        </div>

        {/* Gradient accent line */}
        <div className={`h-px transition-all duration-500 ${
          docTab === 'approved'
            ? 'bg-gradient-to-r from-emerald-500/40 via-emerald-500/10 to-transparent'
            : 'bg-gradient-to-r from-red-500/40 via-red-500/10 to-transparent'
        }`} />

        {/* Approved content */}
        {docTab === 'approved' && (
          <div className="space-y-6 animate-fade-in-up">
            <div className="flex items-center gap-3 px-4">
              <div className="w-9 h-9 flex items-center justify-center bg-emerald-500/10 border border-emerald-500/20 rounded-[16px] text-emerald-400">
                <Shield size={16} />
              </div>
              <div>
                <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400">Verified Repository</span>
                <span className="block text-[8px] font-bold uppercase tracking-widest text-emerald-500/40 mt-0.5">Authentic & Validated</span>
              </div>
            </div>

            {approvedDocs.length === 0 ? (
              <div className="bg-[#111214]/30 border border-emerald-500/5 rounded-[40px] py-20 flex flex-col items-center justify-center text-center px-6">
                <div className="w-16 h-16 rounded-[24px] bg-emerald-500/5 flex items-center justify-center mb-6">
                  <FileText size={32} className="text-emerald-500/20" />
                </div>
                <div className="text-sm font-black uppercase tracking-[0.2em] text-white/30">Storage Empty</div>
                <p className="text-[10px] font-bold uppercase tracking-widest mt-2 text-white/20">No verified documents found in your repository.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
                {approvedDocs.map(doc => <DocCard key={doc.document_id} doc={doc} />)}
              </div>
            )}
          </div>
        )}

        {/* Rejected content */}
        {docTab === 'rejected' && (
          <div className="space-y-6 animate-fade-in-up">
            <div className="flex items-center gap-3 px-4">
              <div className="w-9 h-9 flex items-center justify-center bg-red-500/10 border border-red-500/20 rounded-[16px] text-red-400">
                <AlertTriangle size={16} />
              </div>
              <div>
                <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-red-400">Needs Revision</span>
                <span className="block text-[8px] font-bold uppercase tracking-widest text-red-500/40 mt-0.5">Rejected Submissions</span>
              </div>
            </div>

            {rejectedDocs.length === 0 ? (
              <div className="bg-[#111214]/30 border border-red-500/5 rounded-[40px] py-20 flex flex-col items-center justify-center text-center px-6">
                <div className="w-16 h-16 rounded-[24px] bg-red-500/5 flex items-center justify-center mb-6">
                  <XCircle size={32} className="text-red-500/20" />
                </div>
                <div className="text-sm font-black uppercase tracking-[0.2em] text-white/30">All Clear</div>
                <p className="text-[10px] font-bold uppercase tracking-widest mt-2 text-white/20">No rejected documents.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
                {rejectedDocs.map(doc => <DocCard key={doc.document_id} doc={doc} />)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
