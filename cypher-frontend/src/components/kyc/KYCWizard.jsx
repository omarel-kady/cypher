import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle, XCircle, Loader2, RotateCcw, SendHorizonal } from 'lucide-react';
import { toast } from 'react-toastify';
import IDFrontStep from './steps/IDFrontStep';
import IDBackStep from './steps/IDBackStep';
import LivenessSelfieStep from './steps/LivenessSelfieStep';
import { kycApi } from '../../api';
import Stepper, { Step } from '../Stepper';

/**
 * KYCWizard — multi-step guided verification wizard powered by the Stepper component.
 *
 * Steps:
 *   1. ID Front capture
 *   2. ID Back capture
 *   3. Selfie / liveness capture
 *   4. Review & submit
 *
 * Props:
 *   onComplete() — called after successful submission
 *   onCancel()   — called if user dismisses the wizard
 */
export default function KYCWizard({ onComplete, onCancel }) {
  const [images, setImages] = useState({ idFront: null, idBack: null, selfie: null });
  // Track which stepper step (1-based) we are on so inner capture components can
  // auto-advance the stepper via the `onNext` callback they expect.
  const [stepperStep, setStepperStep] = useState(1);

  const { mutate: submitKYC, isPending, isSuccess } = useMutation({
    mutationFn: () =>
      kycApi.submit({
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

  const handleIDFront = (b64) => {
    setImages((i) => ({ ...i, idFront: b64 }));
    setStepperStep(2);
  };
  const handleIDBack = (b64) => {
    setImages((i) => ({ ...i, idBack: b64 }));
    setStepperStep(3);
  };
  const handleSelfie = (b64) => {
    setImages((i) => ({ ...i, selfie: b64 }));
    setStepperStep(4);
  };

  const handleRetakeImage = (key) => {
    setImages((i) => ({ ...i, [key]: null }));
    if (key === 'idFront') setStepperStep(1);
    else if (key === 'idBack') setStepperStep(2);
    else if (key === 'selfie') setStepperStep(3);
  };

  // ---- Success screen ----
  if (isSuccess) {
    return (
      <div className="flex flex-col items-center gap-6 py-10 text-center px-8">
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
    <Stepper
      initialStep={stepperStep}
      // Disable automatic next — each step advances when capture completes
      disableStepIndicators={false}
      backButtonText="Back"
      nextButtonText="Continue"
      onStepChange={(s) => setStepperStep(s)}
      onFinalStepCompleted={() => {}}
      // Hide the built-in footer nav — we drive navigation from inside each step
      footerClassName="kyc-hidden-footer"
    >
      {/* ── Step 1: ID Front ────────────────────────────────────── */}
      <Step>
        <div className="space-y-3">
          <div className="mb-1">
            <h3 className="text-white font-semibold text-base">Front of your ID</h3>
            <p className="text-gray-400 text-sm mt-0.5">
              Place your government-issued ID flat and make sure all four corners are visible.
            </p>
          </div>
          <IDFrontStep onNext={handleIDFront} />
          {onCancel && (
            <button
              onClick={onCancel}
              className="text-gray-500 hover:text-gray-400 text-sm text-center transition-colors w-full mt-2"
            >
              Cancel verification
            </button>
          )}
        </div>
      </Step>

      {/* ── Step 2: ID Back ─────────────────────────────────────── */}
      <Step>
        <div className="space-y-3">
          <div className="mb-1">
            <h3 className="text-white font-semibold text-base">Back of your ID</h3>
            <p className="text-gray-400 text-sm mt-0.5">
              Flip your ID and capture the back side clearly.
            </p>
          </div>
          <IDBackStep onNext={handleIDBack} />
        </div>
      </Step>

      {/* ── Step 3: Selfie ──────────────────────────────────────── */}
      <Step>
        <div className="space-y-3">
          <div className="mb-1">
            <h3 className="text-white font-semibold text-base">Live selfie</h3>
            <p className="text-gray-400 text-sm mt-0.5">
              Look directly at the camera. Make sure your face is well-lit and unobstructed.
            </p>
          </div>
          <LivenessSelfieStep onNext={handleSelfie} />
        </div>
      </Step>

      {/* ── Step 4: Review & Submit ──────────────────────────────── */}
      <Step>
        <div className="flex flex-col gap-4">
          {/* Image grid */}
          <div>
            <h3 className="text-white font-semibold mb-3 text-sm uppercase tracking-widest opacity-60">
              Review your photos
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'idFront', label: 'ID Front', b64: images.idFront },
                { key: 'idBack',  label: 'ID Back',  b64: images.idBack  },
                { key: 'selfie',  label: 'Selfie',   b64: images.selfie  },
              ].map(({ key, label, b64 }) => (
                <div key={key} className="flex flex-col gap-1.5">
                  <div className="relative rounded-xl overflow-hidden bg-black aspect-video border border-white/5">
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
                    className="flex items-center justify-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Retake
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Consent notice */}
          <div className="bg-amber-900/20 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-300 leading-relaxed">
            By submitting, you consent to AI processing of your identity documents for verification
            purposes. Images are securely stored and never shared with third parties.
          </div>

          {/* Submit button */}
          <button
            onClick={() => submitKYC()}
            disabled={isPending || !images.idFront || !images.idBack || !images.selfie}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500
                       text-white font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending ? (
              <><Loader2 className="h-4 w-4 animate-spin" />Submitting…</>
            ) : (
              <><SendHorizonal className="h-4 w-4" />Submit for Verification</>
            )}
          </button>
        </div>
      </Step>
    </Stepper>
  );
}
