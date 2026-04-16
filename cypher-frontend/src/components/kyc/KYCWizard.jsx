/**
 * KYCWizard — Face ID biometric enrollment wizard.
 *
 * Steps:
 *   1. Introduction  — explains what Face ID is and how it's used
 *   2. Face Capture  — liveness check + selfie via LivenessSelfieStep
 *   3. Confirm       — preview the captured face and submit
 *
 * Props:
 *   onComplete() — called after successful submission
 *   onCancel()   — called if user dismisses the wizard
 */
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Shield, ScanFace, CheckCircle, Loader2, RotateCcw,
  ArrowRight, Lock, Zap, Eye, UserCheck,
} from 'lucide-react';
import { toast } from 'react-toastify';
import LivenessSelfieStep from './steps/LivenessSelfieStep';
import { kycApi } from '../../api';

/* ── Step indicator ──────────────────────────────────────────────────── */
function StepDots({ current, total }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          style={{
            width:  i === current ? 24 : 8,
            height: 8,
            borderRadius: 4,
            background: i === current
              ? '#6366f1'
              : i < current
                ? 'rgba(99,102,241,0.4)'
                : 'rgba(255,255,255,0.1)',
            transition: 'width 0.3s, background 0.3s',
          }}
        />
      ))}
    </div>
  );
}

/* ── Step 1: Introduction ────────────────────────────────────────────── */
function IntroStep({ onNext, onCancel }) {
  const features = [
    { icon: Lock,      text: 'Secure biometric login — no password needed' },
    { icon: Eye,       text: 'Real-time liveness detection prevents spoofing' },
    { icon: Zap,       text: 'One-time setup, instant future access'         },
    { icon: UserCheck, text: 'Your face data stays encrypted on our servers' },
  ];

  return (
    <div className="flex flex-col gap-5">

      {/* Icon */}
      <div className="flex justify-center">
        <div
          style={{
            width: 72, height: 72, borderRadius: 20,
            background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(79,70,229,0.3))',
            border: '1px solid rgba(99,102,241,0.35)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 32px rgba(99,102,241,0.25)',
          }}
        >
          <ScanFace size={32} color="#818cf8" />
        </div>
      </div>

      {/* Heading */}
      <div className="text-center">
        <h2 className="text-white text-xl font-bold mb-1">Set Up Face ID</h2>
        <p className="text-gray-400 text-sm leading-relaxed">
          Enable biometric authentication using your face. Takes about 30 seconds.
        </p>
      </div>

      {/* Feature list */}
      <div className="flex flex-col gap-2.5">
        {features.map(({ icon: Icon, text }) => (
          <div
            key={text}
            className="flex items-center gap-3 px-4 py-3 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
          >
            <div
              style={{
                width: 32, height: 32, borderRadius: 9, flexShrink: 0,
                background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.28)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Icon size={15} color="#818cf8" />
            </div>
            <span className="text-sm text-gray-300">{text}</span>
          </div>
        ))}
      </div>

      {/* CTA */}
      <button
        onClick={onNext}
        className="flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm text-white"
        style={{
          background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
          boxShadow: '0 4px 20px rgba(99,102,241,0.35)',
        }}
      >
        <ScanFace size={16} />
        Start Face Enrollment
        <ArrowRight size={15} />
      </button>

      {onCancel && (
        <button
          onClick={onCancel}
          className="text-sm text-center transition-colors"
          style={{ color: 'rgba(255,255,255,0.3)' }}
          onMouseEnter={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.55)')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.3)')}
        >
          Maybe later
        </button>
      )}
    </div>
  );
}

/* ── Step 3: Confirm & Enroll ────────────────────────────────────────── */
function ConfirmStep({ selfie, peakScore, onRetake, onSubmit, isPending }) {
  const pct   = Math.round((peakScore ?? 0) * 100);
  const good  = pct >= 70;

  return (
    <div className="flex flex-col gap-5">

      {/* Header */}
      <div
        className="flex items-center gap-3 rounded-xl px-4 py-3"
        style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}
      >
        <CheckCircle size={18} color="#34d399" />
        <div>
          <p className="text-sm font-semibold text-white">Liveness check passed</p>
          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>
            Review your photo before enrolling
          </p>
        </div>
      </div>

      {/* Selfie preview */}
      <div
        className="relative overflow-hidden rounded-2xl"
        style={{ aspectRatio: '3/4', background: '#0a0b0d', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <img
          src={`data:image/jpeg;base64,${selfie}`}
          alt="Your Face ID photo"
          className="w-full h-full object-contain"
          style={{ transform: 'scaleX(-1)' }}
        />

        {/* Score badge */}
        {pct > 0 && (
          <div
            className="absolute bottom-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{
              background: good ? 'rgba(16,185,129,0.85)' : 'rgba(245,158,11,0.85)',
              backdropFilter: 'blur(8px)',
              color: '#fff',
            }}
          >
            <ScanFace size={12} />
            {pct}% confidence
          </div>
        )}
      </div>

      {/* Low confidence warning */}
      {!good && pct > 0 && (
        <div
          className="flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm"
          style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', color: '#fbbf24' }}
        >
          <Shield size={15} className="shrink-0" />
          Low confidence ({pct}%). Consider retaking in better lighting.
        </div>
      )}

      {/* Consent */}
      <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.3)' }}>
        By enrolling, you consent to storing your facial biometric data for secure
        authentication. Your data is encrypted and never shared.
      </p>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={onRetake}
          disabled={isPending}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors disabled:opacity-40"
          style={{ border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.6)', background: 'rgba(255,255,255,0.04)' }}
        >
          <RotateCcw size={14} />
          Retake
        </button>

        <button
          onClick={onSubmit}
          disabled={isPending}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
          style={{
            background: isPending ? 'rgba(99,102,241,0.45)' : 'linear-gradient(135deg, #6366f1, #4f46e5)',
            boxShadow: isPending ? 'none' : '0 4px 20px rgba(99,102,241,0.3)',
          }}
        >
          {isPending ? (
            <><Loader2 size={15} className="animate-spin" /> Enrolling…</>
          ) : (
            <><UserCheck size={15} /> Enroll Face ID</>
          )}
        </button>
      </div>
    </div>
  );
}

/* ── Success screen ──────────────────────────────────────────────────── */
function SuccessScreen({ onComplete }) {
  return (
    <div className="flex flex-col items-center gap-6 py-8 text-center px-4">
      <div
        style={{
          width: 72, height: 72, borderRadius: '50%',
          background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 32px rgba(16,185,129,0.2)',
        }}
      >
        <CheckCircle size={32} color="#34d399" />
      </div>
      <div>
        <h3 className="text-white text-xl font-bold mb-2">Face ID Submitted!</h3>
        <p className="text-gray-400 text-sm leading-relaxed max-w-xs">
          Your biometric data is being processed. An admin will review and activate
          your Face ID shortly. You'll be notified once approved.
        </p>
      </div>
      <button
        onClick={onComplete}
        className="px-8 py-2.5 rounded-xl text-sm font-semibold text-white"
        style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)', boxShadow: '0 4px 20px rgba(99,102,241,0.3)' }}
      >
        Done
      </button>
    </div>
  );
}

/* ── Main component ──────────────────────────────────────────────────── */
export default function KYCWizard({ onComplete, onCancel }) {
  const [step,      setStep]      = useState(0);   // 0=intro 1=face 2=confirm
  const [selfie,    setSelfie]    = useState(null);
  const [peakScore, setPeakScore] = useState(0);

  const { mutate: submitKYC, isPending, isSuccess } = useMutation({
    mutationFn: () => kycApi.submit({ selfie_b64: selfie }),
    onSuccess: () => {
      toast.success('Face ID submitted! You will be notified after admin review.');
      onComplete?.();
    },
    onError: (err) => {
      const msg = err?.response?.data?.detail || 'Submission failed. Please try again.';
      toast.error(msg);
    },
  });

  const handleFaceCaptured = (b64, score) => {
    setSelfie(b64);
    setPeakScore(score ?? 0);
    setStep(2);
  };

  const handleRetake = () => {
    setSelfie(null);
    setPeakScore(0);
    setStep(1);
  };

  if (isSuccess) return <SuccessScreen onComplete={onComplete} />;

  return (
    <div>
      <StepDots current={step} total={3} />

      {step === 0 && (
        <IntroStep onNext={() => setStep(1)} onCancel={onCancel} />
      )}

      {step === 1 && (
        <div className="flex flex-col gap-3">
          <div className="mb-1">
            <h3 className="text-white font-semibold text-base flex items-center gap-2">
              <ScanFace size={18} color="#818cf8" />
              Face Scan
            </h3>
            <p className="text-gray-400 text-sm mt-0.5">
              Follow the on-screen prompts. Make sure your face is well-lit and centred.
            </p>
          </div>
          <LivenessSelfieStep onNext={handleFaceCaptured} />
        </div>
      )}

      {step === 2 && selfie && (
        <ConfirmStep
          selfie={selfie}
          peakScore={peakScore}
          onRetake={handleRetake}
          onSubmit={() => submitKYC()}
          isPending={isPending}
        />
      )}
    </div>
  );
}
