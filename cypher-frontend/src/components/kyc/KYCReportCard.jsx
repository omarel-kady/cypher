import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, XCircle, Loader2, User, Calendar, Shield, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { adminApi, apiBaseUrl } from '../../api';
import ValidationTable from './ValidationTable';

const BASE_URL = apiBaseUrl;

function resolveImageUrl(url) {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `${BASE_URL}${url}`;
}

const statusStyle = (s) => {
  if (s === 'APPROVED')            return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
  if (s === 'PENDING_ADMIN_REVIEW') return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  return 'bg-red-500/15 text-red-400 border-red-500/30';
};

export default function KYCReportCard({ report, onClose }) {
  const queryClient = useQueryClient();
  const [modal,    setModal]    = useState(null);
  const [feedback, setFeedback] = useState('');
  const [override, setOverride] = useState('');

  const hasFails = (report.validation_results || []).some(r => r.status === 'FAIL');
  const isPending = report.overall_status === 'PENDING_ADMIN_REVIEW';
  const faceConf  = report.face_match_confidence ?? null;

  const { mutate: submitReview, isPending: submitting } = useMutation({
    mutationFn: (payload) => adminApi.reviewKYCReport(report.report_id, payload),
    onSuccess: (_, vars) => {
      toast.success(`KYC ${vars.approved ? 'approved' : 'rejected'}`);
      queryClient.invalidateQueries({ queryKey: ['kyc-queue'] });
      onClose?.();
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Review failed'),
  });

  const handleApprove = () => {
    submitReview({ approved: true, admin_feedback: feedback || null, override_reason: hasFails ? override : null });
    setModal(null);
  };

  const handleReject = () => {
    if (!feedback.trim()) { toast.warning('Please provide a rejection reason.'); return; }
    submitReview({ approved: false, admin_feedback: feedback });
    setModal(null);
  };

  return (
    <>
      {/* ── Header bar ── */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/5 bg-white/[0.02]">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/30 flex items-center justify-center shrink-0">
            <Shield size={14} className="text-indigo-400" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {report.user_full_name}
              <span className="text-gray-500 font-normal ml-2 text-xs">{report.user_email}</span>
            </p>
            <p className="text-[11px] text-gray-500 flex items-center gap-1">
              <Calendar size={10} />
              {new Date(report.submitted_at).toLocaleString()}
            </p>
          </div>
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${statusStyle(report.overall_status)}`}>
            {report.overall_status.replace(/_/g, ' ')}
          </span>
        </div>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors shrink-0 ml-4">
          <X size={16} />
        </button>
      </div>

      {/* ── Body: two columns ── */}
      <div className="flex gap-0 overflow-hidden" style={{ maxHeight: 'calc(90vh - 56px)' }}>

        {/* Left — ID photos */}
        <div className="w-80 shrink-0 border-r border-white/5 p-4 space-y-3 overflow-y-auto">
          {[
            { label: 'ID Front', url: report.id_front_url },
            { label: 'ID Back',  url: report.id_back_url  },
            { label: 'Selfie',   url: report.selfie_url, mirror: true },
          ].map(({ label, url, mirror }) => (
            <div key={label}>
              <p className="text-xs text-gray-500 mb-1">{label}</p>
              <div className="rounded-xl overflow-hidden bg-black/40 border border-white/5 aspect-video flex items-center justify-center">
                {url ? (
                  <img
                    src={resolveImageUrl(url)}
                    alt={label}
                    className="w-full h-full object-contain"
                    style={mirror ? { transform: 'scaleX(-1)' } : {}}
                  />
                ) : (
                  <span className="text-gray-600 text-xs">No image</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Right — scores, validation, actions */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">

            {/* Face match */}
            {faceConf != null && (
              <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${faceConf >= 85 ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
                <Shield size={15} className={faceConf >= 85 ? 'text-emerald-400 shrink-0' : 'text-red-400 shrink-0'} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-xs font-semibold text-white">Facial Match Confidence</p>
                    <span className={`text-xs font-bold ${faceConf >= 85 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {faceConf.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${faceConf >= 85 ? 'bg-emerald-500' : 'bg-red-500'}`}
                      style={{ width: `${Math.min(faceConf, 100)}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1">Threshold: 85%</p>
                </div>
              </div>
            )}

            {/* Validation table */}
            <div>
              <p className="text-xs text-gray-500 mb-2">Validation Results</p>
              <ValidationTable results={report.validation_results} />
            </div>

            {/* OCR data */}
            {report.ocr_extracted_data && (
              <details className="bg-white/[0.02] rounded-xl border border-white/5 overflow-hidden">
                <summary className="px-4 py-2.5 text-xs text-gray-400 cursor-pointer hover:text-white transition-colors">
                  Raw OCR Extracted Data
                </summary>
                <div className="px-4 pb-3 grid grid-cols-2 gap-x-4 gap-y-1">
                  {Object.entries(report.ocr_extracted_data).map(([key, val]) => val && (
                    <div key={key} className="flex justify-between text-[11px] py-1 border-b border-white/5">
                      <span className="text-gray-500 capitalize">{key.replace(/_/g, ' ')}</span>
                      <span className="text-gray-200 font-mono">{String(val)}</span>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>

          {/* Action buttons — pinned to bottom */}
          {isPending && (
            <div className="flex gap-3 p-4 border-t border-white/5 bg-white/[0.01] shrink-0">
              <button
                onClick={() => { setFeedback(''); setOverride(''); setModal('approve'); }}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
              >
                <CheckCircle size={14} /> Approve
              </button>
              <button
                onClick={() => { setFeedback(''); setModal('reject'); }}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors"
              >
                <XCircle size={14} /> Reject
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Modals via portal ── */}
      {modal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0f1011] border border-white/10 rounded-2xl p-5 w-full max-w-md space-y-4 shadow-2xl">

            {modal === 'approve' && (
              <>
                <div className="text-center space-y-1">
                  <CheckCircle size={20} className="text-emerald-400 mx-auto" />
                  <p className="text-sm font-semibold text-white">Approve KYC</p>
                </div>
                {hasFails && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                    ⚠️ This report has FAIL flags — provide an override reason.
                  </div>
                )}
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-500 ml-1">{hasFails ? 'Override reason (required)' : 'Optional note for the user'}</label>
                  <textarea
                    value={hasFails ? override : feedback}
                    onChange={(e) => hasFails ? setOverride(e.target.value) : setFeedback(e.target.value)}
                    rows={3}
                    placeholder={hasFails ? 'Explain why you are approving despite FAIL flags…' : 'Optional note…'}
                    className="input w-full resize-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setModal(null)} className="btn btn-secondary text-xs">Cancel</button>
                  <button
                    onClick={handleApprove}
                    disabled={submitting || (hasFails && !override.trim())}
                    className="btn text-xs bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600 flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {submitting ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle size={13} />}
                    Confirm
                  </button>
                </div>
              </>
            )}

            {modal === 'reject' && (
              <>
                <div className="text-center space-y-1">
                  <XCircle size={20} className="text-red-400 mx-auto" />
                  <p className="text-sm font-semibold text-white">Reject KYC</p>
                  <p className="text-xs text-gray-500">This reason will be shown to the user so they can resubmit.</p>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-500 ml-1">Rejection reason (required)</label>
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows={3}
                    placeholder="e.g. ID image is blurry, face does not match ID photo…"
                    className="input w-full resize-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setModal(null)} className="btn btn-secondary text-xs">Cancel</button>
                  <button
                    onClick={handleReject}
                    disabled={submitting || !feedback.trim()}
                    className="btn btn-danger text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {submitting ? <Loader2 size={13} className="animate-spin" /> : <XCircle size={13} />}
                    Reject
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
