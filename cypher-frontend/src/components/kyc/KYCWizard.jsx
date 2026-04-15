import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle, XCircle, Loader2, RotateCcw, ChevronRight, SendHorizonal, Scan, ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react';
import { toast } from 'react-toastify';
import IDFrontStep from './steps/IDFrontStep';
import IDBackStep from './steps/IDBackStep';
import LivenessSelfieStep from './steps/LivenessSelfieStep';
import { kycApi } from '../../api';

const STEPS = [
  { id: 'id_front', label: 'ID Front' },
  { id: 'id_back',  label: 'ID Back' },
  { id: 'selfie',   label: 'Selfie' },
  { id: 'review',   label: 'Review' },
];

/**
 * KYCWizard — multi-step guided verification wizard.
 * Manages state across all 3 capture steps and submits to the backend.
 *
 * Props:
 *   onComplete() — called after successful submission
 *   onCancel()   — called if user dismisses the wizard
 */
export default function KYCWizard({ onComplete, onCancel }) {
  const [step, setStep] = useState(0); // 0=front, 1=back, 2=selfie, 3=review
  const [images, setImages] = useState({ idFront: null, idBack: null, selfie: null });
  const [selfieConfidence, setSelfieConfidence] = useState(null); // 0–1 float from face-api

  const { mutate: submitKYC, isPending, isSuccess, isError } = useMutation({
    mutationFn: () => kycApi.submit({
      id_front_b64: images.idFront,
      id_back_b64: images.idBack,
      selfie_b64: images.selfie,
    }),
    onSuccess: () => {
      toast.success('KYC verification submitted successfully! You will be notified after admin review.');
      onComplete?.();
    },
    onError: (err) => {
      const msg = err?.response?.data?.detail || 'Submission failed. Please try again.';
      toast.error(msg);
    },
  });

  const handleIDFront = (b64) => { setImages(i => ({ ...i, idFront: b64 })); setStep(1); };
  const handleIDBack  = (b64) => { setImages(i => ({ ...i, idBack: b64 }));  setStep(2); };
  const handleSelfie  = (b64, faceScore) => {
    setImages(i => ({ ...i, selfie: b64 }));
    setSelfieConfidence(faceScore ?? null);
    setStep(3);
  };

  const handleRetakeImage = (key) => {
    setImages(i => ({ ...i, [key]: null }));
    if (key === 'idFront') setStep(0);
    else if (key === 'idBack') setStep(1);
    else if (key === 'selfie') setStep(2);
  };

  // ---- Success screen ----
  if (isSuccess) {
    return (
      <div className="flex flex-col items-center gap-6 py-8 text-center">
        <div className="w-16 h-16 rounded-full bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center">
          <CheckCircle className="h-8 w-8 text-emerald-400" />
        </div>
        <div>
          <h3 className="text-white text-xl font-bold">Verification Submitted!</h3>
          <p className="text-gray-400 text-sm mt-2 max-w-sm">
            Our AI has started processing your documents. An admin will review the results shortly.
            You'll be notified once a decision is made.
          </p>
        </div>
        <button
          onClick={onComplete}
          className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors"
        >
          Close
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-lg mx-auto">
      {/* Step progress indicator */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, idx) => (
          <div key={s.id} className="flex items-center gap-2 flex-1 last:flex-none">
            <div className={`flex items-center gap-1.5 ${idx <= step ? 'text-indigo-400' : 'text-gray-600'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border transition-colors
                ${idx < step ? 'bg-indigo-600 border-indigo-600 text-white'
                : idx === step ? 'border-indigo-500 text-indigo-400'
                : 'border-gray-700 text-gray-600'}`}
              >
                {idx < step ? '✓' : idx + 1}
              </div>
              <span className="text-xs hidden sm:block">{s.label}</span>
            </div>
            {idx < STEPS.length - 1 && (
              <div className={`flex-1 h-px ${idx < step ? 'bg-indigo-600' : 'bg-gray-700'}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      {step === 0 && <IDFrontStep onNext={handleIDFront} />}
      {step === 1 && <IDBackStep  onNext={handleIDBack} />}
      {step === 2 && <LivenessSelfieStep onNext={handleSelfie} />}

      {/* Review step */}
      {step === 3 && (
        <div className="flex flex-col gap-5">
          <div className="bg-gray-800/50 rounded-xl p-4">
            <h3 className="text-white font-semibold mb-4">Review your photos</h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'idFront', label: 'ID Front', b64: images.idFront },
                { key: 'idBack',  label: 'ID Back',  b64: images.idBack },
                { key: 'selfie',  label: 'Selfie',   b64: images.selfie },
              ].map(({ key, label, b64 }) => (
                <div key={key} className="flex flex-col gap-1.5">
                  <div className="relative rounded-xl overflow-hidden bg-black aspect-video">
                    {b64 ? (
                      <img
                        src={`data:image/jpeg;base64,${b64}`}
                        alt={label}
                        className="w-full h-full object-contain"
                        style={key === 'selfie' ? { transform: 'scaleX(-1)' } : {}}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <XCircle className="h-6 w-6 text-red-400" />
                      </div>
                    )}
                  </div>
                  <p className="text-gray-400 text-xs text-center">{label}</p>
                  <button
                    onClick={() => handleRetakeImage(key)}
                    className="flex items-center justify-center gap-1 text-xs text-indigo-400 hover:text-indigo-300"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Retake
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Face confidence badge */}
          {selfieConfidence !== null && (() => {
            const pct   = Math.round(selfieConfidence * 100);
            const high  = pct >= 80;
            const mid   = pct >= 60;
            const low   = !high && !mid;
            const Icon  = high ? ShieldCheck : mid ? ShieldAlert : ShieldX;
            const colorClasses = high
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : mid
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              : 'border-red-500/40 bg-red-500/10 text-red-300';
            return (
              <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${colorClasses}`}>
                <Scan className="h-5 w-5 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-semibold flex items-center gap-1">
                    <Icon className="h-4 w-4" />
                    {high ? 'High confidence face match'
                      : mid ? 'Moderate confidence — admin may request retake'
                      : 'Low confidence — we recommend retaking your selfie'}
                  </p>
                  <p className="text-xs opacity-70 mt-0.5">
                    Browser face detection score
                  </p>
                </div>
                <span className="text-xl font-bold tabular-nums">{pct}%</span>
              </div>
            );
          })()}

          <div className="bg-amber-900/20 border border-amber-500/30 rounded-xl p-3 text-sm text-amber-300">
            By submitting, you consent to AI processing of your identity documents for verification purposes.
            Images are securely stored and never shared with third parties.
          </div>

          <button
            id="kyc-submit-btn"
            onClick={() => submitKYC()}
            disabled={isPending || !images.idFront || !images.idBack || !images.selfie
              || (selfieConfidence !== null && selfieConfidence < 0.4)}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500
                       text-white font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending ? (
              <><Loader2 className="h-4 w-4 animate-spin" />Submitting…</>
            ) : (
              <><SendHorizonal className="h-4 w-4" />Submit for Verification</>
            )}
          </button>

          {selfieConfidence !== null && selfieConfidence < 0.4 && (
            <p className="text-red-400 text-xs text-center">
              Selfie confidence is too low. Please retake your selfie for better results.
            </p>
          )}
        </div>
      )}

      {/* Cancel button */}
      {!isSuccess && (
        <button
          onClick={onCancel}
          className="text-gray-500 hover:text-gray-400 text-sm text-center transition-colors"
        >
          Cancel verification
        </button>
      )}
    </div>
  );
}
