import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, XCircle, Loader2, User, Calendar, Shield } from 'lucide-react';
import { toast } from 'react-toastify';
import { adminApi } from '../../api';
import ValidationTable from './ValidationTable';

/**
 * KYCReportCard — full detail view of a KYC verification report.
 * Used in the admin panel to review and approve/reject submissions.
 *
 * Props:
 *   report: AdminKYCReportDetail — the full report object from GET /kyc/admin/{id}
 *   onClose() — called after a successful review or when user dismisses
 */
export default function KYCReportCard({ report, onClose }) {
  const queryClient = useQueryClient();
  const [modal, setModal] = useState(null);   // 'approve' | 'reject' | null
  const [feedback, setFeedback] = useState('');
  const [override, setOverride] = useState('');

  const hasFails = (report.validation_results || []).some(r => r.status === 'FAIL');

  const { mutate: submitReview, isPending } = useMutation({
    mutationFn: (payload) => adminApi.reviewKYCReport(report.report_id, payload),
    onSuccess: (_, vars) => {
      toast.success(`KYC report ${vars.approved ? 'approved ✅' : 'rejected ❌'} successfully.`);
      queryClient.invalidateQueries({ queryKey: ['kyc-queue'] });
      onClose?.();
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Review failed'),
  });

  const handleApprove = () => {
    submitReview({
      approved: true,
      admin_feedback: feedback || null,
      override_reason: hasFails ? override : null,
    });
    setModal(null);
  };

  const handleReject = () => {
    if (!feedback.trim()) {
      toast.warning('Please provide feedback explaining the rejection reason.');
      return;
    }
    submitReview({ approved: false, admin_feedback: feedback, override_reason: null });
    setModal(null);
  };

  const BASE_URL = 'http://localhost:8000'; // adjust for production

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">KYC Report Card</h2>
          <div className="flex items-center gap-4 mt-1 text-sm text-gray-400">
            <span className="flex items-center gap-1">
              <User className="h-3.5 w-3.5" />
              {report.user_full_name} · {report.user_email}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {new Date(report.submitted_at).toLocaleString()}
            </span>
            <span className={`px-2 py-0.5 rounded-full text-xs font-bold
              ${report.overall_status === 'PENDING_ADMIN_REVIEW' ? 'bg-amber-900/40 text-amber-300 border border-amber-500/30'
              : report.overall_status === 'APPROVED' ? 'bg-emerald-900/40 text-emerald-300 border border-emerald-500/30'
              : 'bg-red-900/40 text-red-300 border border-red-500/30'}`}>
              {report.overall_status}
            </span>
          </div>
        </div>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors">
          <XCircle className="h-5 w-5" />
        </button>
      </div>

      {/* Images */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'ID Front', url: report.id_front_url },
          { label: 'ID Back',  url: report.id_back_url },
          { label: 'Selfie',   url: report.selfie_url, mirror: true },
        ].map(({ label, url, mirror }) => (
          <div key={label} className="flex flex-col gap-2">
            <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">{label}</p>
            <div className="rounded-xl overflow-hidden bg-gray-900 border border-gray-700 aspect-video flex items-center justify-center">
              {url ? (
                <img
                  src={`${BASE_URL}${url}`}
                  alt={label}
                  className="w-full h-full object-contain"
                  style={mirror ? { transform: 'scaleX(-1)' } : {}}
                />
              ) : (
                <span className="text-gray-600 text-xs italic">No image</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Face match confidence */}
      {report.face_match_confidence != null && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-gray-800/50 border border-gray-700">
          <Shield className={`h-6 w-6 ${report.face_match_confidence >= 85 ? 'text-emerald-400' : 'text-red-400'}`} />
          <div className="flex-1">
            <p className="text-white text-sm font-semibold">Facial Match Confidence</p>
            <div className="flex items-center gap-3 mt-1">
              <div className="flex-1 bg-gray-700 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${report.face_match_confidence >= 85 ? 'bg-emerald-500' : 'bg-red-500'}`}
                  style={{ width: `${report.face_match_confidence}%` }}
                />
              </div>
              <span className={`text-sm font-bold ${report.face_match_confidence >= 85 ? 'text-emerald-400' : 'text-red-400'}`}>
                {report.face_match_confidence.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Validation table */}
      <div>
        <h3 className="text-white font-semibold mb-3">Validation Results</h3>
        <ValidationTable results={report.validation_results} />
      </div>

      {/* OCR extracted data (collapsible) */}
      {report.ocr_extracted_data && (
        <details className="bg-gray-800/40 rounded-xl border border-gray-700 overflow-hidden">
          <summary className="px-5 py-3 text-gray-300 text-sm font-medium cursor-pointer hover:text-white">
            Raw OCR Extracted Data
          </summary>
          <div className="px-5 pb-4 grid grid-cols-2 gap-x-6 gap-y-2">
            {Object.entries(report.ocr_extracted_data).map(([key, val]) => val && (
              <div key={key} className="flex justify-between text-xs py-1 border-b border-gray-700/50">
                <span className="text-gray-500 capitalize">{key.replace(/_/g, ' ')}</span>
                <span className="text-gray-200 font-mono">{String(val)}</span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Admin actions */}
      {report.overall_status === 'PENDING_ADMIN_REVIEW' && (
        <div className="flex gap-3 pt-2 border-t border-gray-800">
          <button
            onClick={() => { setFeedback(''); setOverride(''); setModal('approve'); }}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors"
          >
            <CheckCircle className="h-4 w-4" />
            Approve
          </button>
          <button
            onClick={() => { setFeedback(''); setModal('reject'); }}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold transition-colors"
          >
            <XCircle className="h-4 w-4" />
            Reject
          </button>
        </div>
      )}

      {/* Approve modal */}
      {modal === 'approve' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <h3 className="text-white font-bold text-lg">Approve KYC Verification</h3>
            {hasFails && (
              <div className="bg-amber-900/30 border border-amber-500/30 rounded-xl p-3 text-sm text-amber-300">
                ⚠️ This report has <strong>FAIL</strong> flags. Please provide an override reason.
              </div>
            )}
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                {hasFails ? 'Override reason (required)' : 'Optional admin note'}
              </label>
              <textarea
                value={hasFails ? override : feedback}
                onChange={(e) => hasFails ? setOverride(e.target.value) : setFeedback(e.target.value)}
                rows={3}
                placeholder={hasFails ? 'Explain why you are approving despite FAIL flags...' : 'Optional note for the user...'}
                className="w-full bg-gray-800 border border-gray-600 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setModal(null)} className="flex-1 py-2 rounded-xl border border-gray-600 text-gray-300 hover:text-white transition-colors text-sm">
                Cancel
              </button>
              <button
                onClick={handleApprove}
                disabled={isPending || (hasFails && !override.trim())}
                className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
              >
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                Confirm Approval
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject modal */}
      {modal === 'reject' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <h3 className="text-white font-bold text-lg">Reject KYC Verification</h3>
            <p className="text-gray-400 text-sm">This feedback will be shown to the user so they can correct and resubmit.</p>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Rejection reason (required)</label>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                rows={3}
                placeholder="e.g. ID image is blurry, document appears expired, face does not match ID photo..."
                className="w-full bg-gray-800 border border-gray-600 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500 resize-none"
              />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setModal(null)} className="flex-1 py-2 rounded-xl border border-gray-600 text-gray-300 hover:text-white transition-colors text-sm">
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={isPending || !feedback.trim()}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
              >
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
