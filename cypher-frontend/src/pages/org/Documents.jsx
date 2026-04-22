import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../../api';
import { toast } from 'react-toastify';
import {
  UploadCloud, FileText, CheckCircle, XCircle, Clock,
  Loader2, AlertTriangle, ChevronDown, ChevronUp, RefreshCw, Bot, Shield, Plus, Search
} from 'lucide-react';
import { PageHeader, EmptyState } from '../../components/common';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { StaggerChildren } from '../../components/animation';
import { motion, AnimatePresence } from 'framer-motion';

// ── Document type options that match the backend enum ──────────────────────
const DOCUMENT_TYPES = [
  { value: 'BUSINESS_REG', label: 'Business Registration / Commercial Register' },
  { value: 'PASSPORT',     label: 'Certificate of Incorporation' },
  { value: 'NATIONAL_ID',  label: 'Tax Certificate' },
  { value: 'OTHER',        label: 'Other Official Document' },
];

function StatusBadge({ status }) {
  switch (status) {
    case 'APPROVED':
      return <span className="flex items-center gap-1.5 text-[9px] font-black text-emerald-400 bg-emerald-900/20 px-3 py-1 rounded-full border border-emerald-500/20 uppercase tracking-widest"><CheckCircle size={10} /> APPROVED</span>;
    case 'REJECTED':
      return <span className="flex items-center gap-1.5 text-[9px] font-black text-red-400 bg-red-900/20 px-3 py-1 rounded-full border border-red-500/20 uppercase tracking-widest"><XCircle size={10} /> REJECTED</span>;
    default:
      return <span className="flex items-center gap-1.5 text-[9px] font-black text-amber-400 bg-amber-900/20 px-3 py-1 rounded-full border border-amber-500/20 uppercase tracking-widest"><Clock size={10} /> PENDING</span>;
  }
}

function AiScoreBadge({ score }) {
  if (!score) return <span className="text-[9px] text-gray-500 font-black uppercase tracking-widest italic flex items-center gap-1"><Bot size={10} /> AI ANALYZING…</span>;
  const map = {
    GOOD:     { cls: 'text-emerald-400 bg-emerald-900/20 border-emerald-500/20', icon: '✅' },
    MODERATE: { cls: 'text-amber-400   bg-amber-900/20   border-amber-500/20',   icon: '⚠️' },
    BAD:      { cls: 'text-red-400     bg-red-900/20     border-red-500/20',     icon: '❌' },
  };
  const s = map[score] ?? map.MODERATE;
  return <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${s.cls}`}>{s.icon} {score}</span>;
}

function DocHistoryCard({ doc }) {
  const [open, setOpen] = useState(false);
  const label = DOCUMENT_TYPES.find(d => d.value === doc.document_type)?.label ?? doc.document_type;

  return (
    <div className="bg-white/[0.02] border border-white/5 rounded-[24px] overflow-hidden transition-all hover:bg-white/[0.04]">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 transition-colors"
      >
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 shrink-0">
            <FileText className="h-5 w-5 text-indigo-400" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-black text-white uppercase tracking-tight truncate">{label}</p>
            <div className="flex items-center gap-3 mt-1.5">
               <p className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">{new Date(doc.submitted_at).toLocaleString()}</p>
               {doc.user_description && (
                  <span className="h-1 w-1 rounded-full bg-zinc-700" />
               )}
               {doc.user_description && (
                 <p className="text-[9px] text-indigo-400/50 font-black uppercase tracking-widest truncate max-w-[200px]">{doc.user_description}</p>
               )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <AiScoreBadge score={doc.ai_analysis_score} />
          <StatusBadge status={doc.verification_status} />
          <div className={`p-1.5 rounded-lg bg-white/5 border border-white/10 transition-transform ${open ? 'rotate-180' : ''}`}>
             <ChevronDown className="h-3 w-3 text-gray-500" />
          </div>
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-6 pb-6 pt-2 space-y-4 border-t border-white/5"
          >
            {doc.verification_status === 'REJECTED' && doc.admin_feedback && (
              <div className="flex items-start gap-4 bg-red-500/5 rounded-2xl p-5 border border-red-500/10">
                <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-red-400 text-[10px] font-black uppercase tracking-[0.2em] mb-1.5">Admin Rejection Feedback</p>
                  <p className="text-sm text-red-300 font-medium leading-relaxed">{doc.admin_feedback}</p>
                </div>
              </div>
            )}
            {doc.verification_status === 'APPROVED' && (
              <div className="flex items-center gap-3 text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-4">
                <CheckCircle className="h-4 w-4" />
                <span className="text-[10px] font-black uppercase tracking-widest">Document verified and approved by system protocol.</span>
              </div>
            )}
            {doc.verification_status === 'PENDING' && (
              <div className="flex items-center gap-3 text-gray-400 bg-white/5 border border-white/5 rounded-2xl p-4">
                <Clock className="h-4 w-4" />
                <span className="text-[10px] font-black uppercase tracking-widest italic">Review in progress. Telemetry will sync upon verification.</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function OrgDocuments() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const [docType, setDocType]       = useState('BUSINESS_REG');
  const [description, setDesc]      = useState('');
  const [file, setFile]             = useState(null);
  const [dragOver, setDragOver]     = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data: documentsData = [], isLoading, refetch } = useQuery({
    queryKey: ['my-org-documents'],
    queryFn: () => usersApi.getMyDocuments().then(r => r.data),
    refetchInterval: 8000, 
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

  const pendingCount  = documentsData.filter(d => d.verification_status === 'PENDING').length;
  const approvedCount = documentsData.filter(d => d.verification_status === 'APPROVED').length;
  const rejectedCount = documentsData.filter(d => d.verification_status === 'REJECTED').length;

  const filteredDocs = documentsData.filter(d => {
    if (statusFilter === 'ALL') return true;
    return d.verification_status === statusFilter;
  });

  if (isLoading) {
    return (
        <div className="space-y-10">
            <PremiumShimmer h="80px" className="rounded-2xl" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} h="140px" className="rounded-3xl" />)}
            </div>
            <PremiumShimmer h="600px" className="rounded-[48px]" />
        </div>
    );
  }

  return (
    <div className="pb-20 space-y-10 leading-none">
      <PageHeader
        title="Compliance Registry"
        subtitle="Secure document repository for organizational verification and legal compliance."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <PremiumStatBox 
            title="Awaiting Review" 
            value={pendingCount} 
            icon={Clock} 
            color="amber" 
            trend="PENDING" 
            onClick={() => setStatusFilter('PENDING')}
          />
          <PremiumStatBox 
            title="Verified Docs" 
            value={approvedCount} 
            icon={CheckCircle} 
            color="emerald" 
            trend="VERIFIED" 
            onClick={() => setStatusFilter('APPROVED')}
          />
          <PremiumStatBox 
            title="Rejected Vectors" 
            value={rejectedCount} 
            icon={XCircle} 
            color="red" 
            trend="FLAGGED" 
            onClick={() => setStatusFilter('REJECTED')}
          />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
        <div className="lg:col-span-2 space-y-6">
            <PremiumCard title="Initialize Upload" icon={Plus}>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2.5">
                        <label className="block text-[9px] font-black text-indigo-400 uppercase tracking-widest ml-3">Document Type</label>
                        <select
                            value={docType}
                            onChange={e => setDocType(e.target.value)}
                            className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-[11px] text-white font-black outline-none focus:border-indigo-500/50 transition-all appearance-none cursor-pointer"
                        >
                            {DOCUMENT_TYPES.map(t => (
                            <option key={t.value} value={t.value} className="bg-[#0f1113]">{t.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2.5">
                        <label className="block text-[9px] font-black text-indigo-400 uppercase tracking-widest ml-3">Description</label>
                        <input
                            type="text"
                            value={description}
                            onChange={e => setDesc(e.target.value)}
                            placeholder="REASON FOR SUBMISSION…"
                            className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-[11px] text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder-zinc-700"
                        />
                    </div>

                    <div
                        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`border-2 border-dashed rounded-[32px] p-8 flex flex-col items-center justify-center gap-4 cursor-pointer transition-all min-h-[220px] shadow-inner
                        ${dragOver ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/5 bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/10'}
                        ${file ? 'border-emerald-500/40 bg-emerald-500/5' : ''}`}
                    >
                        <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={e => setFile(e.target.files[0] || null)} />
                        
                        {file ? (
                          <div className="text-center group">
                             <div className="w-16 h-16 rounded-[24px] bg-emerald-500/20 flex items-center justify-center mx-auto mb-4 border border-emerald-500/20 shadow-lg shadow-emerald-500/10">
                                <FileText className="h-8 w-8 text-emerald-400" />
                             </div>
                             <p className="text-xs font-black text-white uppercase tracking-tight max-w-[200px] truncate">{file.name}</p>
                             <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mt-1.5 italic">{(file.size / (1024 * 1024)).toFixed(2)} MB • READY</p>
                          </div>
                        ) : (
                          <div className="text-center">
                             <div className="w-16 h-16 rounded-[24px] bg-indigo-500/10 flex items-center justify-center mx-auto mb-4 border border-white/5">
                                <UploadCloud className="h-8 w-8 text-indigo-400 opacity-50" />
                             </div>
                             <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] mb-1">Secure Dropzone</p>
                             <p className="text-[8px] text-gray-600 font-bold uppercase tracking-widest">DRAG OR TAP TO INITIALIZE</p>
                          </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={isPending || !file}
                        className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[24px] text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-4 disabled:opacity-50"
                    >
                        {isPending ? <> <Loader2 className="h-5 w-5 animate-spin" /> ANALYZING_SOURCE…</> : <> <Shield size={18} /> TRANSMIT_NODE</>}
                    </button>
                </form>
            </PremiumCard>
        </div>

        <div className="lg:col-span-3 space-y-6">
            <PremiumCard title="Submitted Repositories" icon={RefreshCw} actions={
                <button onClick={() => setStatusFilter('ALL')} className="text-[9px] font-black text-indigo-400 uppercase tracking-widest hover:text-white transition-colors">RESET_LAYER</button>
            }>
                <div className="space-y-4">
                    {filteredDocs.length === 0 ? (
                        <div className="py-20">
                            <EmptyState 
                                icon={FileText} 
                                title={statusFilter !== 'ALL' ? "NO MATCHING NODES" : "No documents detected"} 
                                description="Initialization required. Upload structural verification data to populate the registry."
                                action={statusFilter !== 'ALL' && <button onClick={() => setStatusFilter('ALL')} className="mt-6 px-10 py-4 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em]">CLEAR_FILTERS</button>}
                            />
                        </div>
                    ) : (
                        <StaggerChildren className="space-y-3">
                            {filteredDocs.map(doc => <DocHistoryCard key={doc.document_id} doc={doc} />)}
                        </StaggerChildren>
                    )}
                </div>
            </PremiumCard>
        </div>
      </div>
    </div>
  );
}
