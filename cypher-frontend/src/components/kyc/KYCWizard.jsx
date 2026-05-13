/**
 * KYCWizard — Full identity verification wizard.
 *
 * Steps:
 *   0. Introduction
 *   1. Personal Info   — nationality + ID number (dynamic per country)
 *   2. ID Front        — photo of front of ID / license
 *   3. ID Back         — photo of back of ID / license
 *   4. Face Liveness   — real-time liveness check + selfie
 *   5. Confirm         — review everything, then submit
 *
 * Props:
 *   onComplete() — called after successful submission
 *   onCancel()   — called if user dismisses the wizard
 */
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Shield, ScanFace, CheckCircle, Loader2, RotateCcw,
  ArrowRight, ArrowLeft, Lock, Eye, CreditCard, ChevronRight,
} from 'lucide-react';
import { toast } from 'react-toastify';
import LivenessSelfieStep      from './steps/LivenessSelfieStep';
import IDFrontStep              from './steps/IDFrontStep';
import IDBackStep               from './steps/IDBackStep';
import PersonalInfoStep         from './steps/PersonalInfoStep';
import EgyptianIDConfirmStep    from './steps/EgyptianIDConfirmStep';
import { kycApi }        from '../../api';
import { NATIONALITY_LIST } from './nationalityConfig';

/* ── Step indicator dots ─────────────────────────────────────────────── */
function StepDots({ current, total }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-5">
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          style={{
            width:  i === current ? 20 : 7,
            height: 7,
            borderRadius: 4,
            background: i === current
              ? '#6366f1'
              : i < current
                ? 'rgba(99,102,241,0.45)'
                : 'rgba(255,255,255,0.1)',
            transition: 'width 0.3s, background 0.3s',
          }}
        />
      ))}
    </div>
  );
}

/* ── Back button ─────────────────────────────────────────────────────── */
function BackBtn({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors mb-3"
    >
      <ArrowLeft size={13} />
      Back
    </button>
  );
}

/* ── Step 0: Introduction ────────────────────────────────────────────── */
function IntroStep({ onNext, onCancel }) {
  const features = [
    { icon: CreditCard, text: 'Upload front & back of your national ID or license' },
    { icon: Eye,        text: 'Real-time liveness selfie — prevents spoofing'      },
    { icon: Lock,       text: 'Your data is encrypted end-to-end'                 },
    { icon: ScanFace,   text: 'One-time setup — takes about 2 minutes'            },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-center">
        <div style={{
          width: 64, height: 64, borderRadius: 18,
          background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(79,70,229,0.3))',
          border: '1px solid rgba(99,102,241,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 28px rgba(99,102,241,0.25)',
        }}>
          <ScanFace size={28} color="#818cf8" />
        </div>
      </div>

      <div className="text-center">
        <h2 className="text-white text-lg font-bold mb-1">Identity Verification</h2>
        <p className="text-gray-400 text-xs leading-relaxed">
          Verify your identity to unlock paid bug bounty programs.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {features.map(({ icon: Icon, text }) => (
          <div
            key={text}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
          >
            <div style={{
              width: 28, height: 28, borderRadius: 8, flexShrink: 0,
              background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.28)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon size={13} color="#818cf8" />
            </div>
            <span className="text-xs text-gray-300">{text}</span>
          </div>
        ))}
      </div>

      <button
        onClick={onNext}
        className="flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm text-white"
        style={{
          background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
          boxShadow: '0 4px 16px rgba(99,102,241,0.35)',
        }}
      >
        <ScanFace size={15} />
        Start Verification
        <ArrowRight size={14} />
      </button>

      {onCancel && (
        <button
          onClick={onCancel}
          className="text-xs text-center text-gray-600 hover:text-gray-400 transition-colors"
        >
          Maybe later
        </button>
      )}
    </div>
  );
}

/* ── Step 5: Confirm & Submit ────────────────────────────────────────── */
function ConfirmStep({ personalInfo, idFront, idBack, selfie, peakScore, onRetake, onSubmit, isPending }) {
  const pct  = Math.round((peakScore ?? 0) * 100);
  const good = pct >= 70;

  const countryLabel = NATIONALITY_LIST.find(n => n.code === personalInfo?.nationality)?.label ?? personalInfo?.nationality;
  const maskedId = personalInfo?.id_number
    ? personalInfo.id_number.slice(0, -4).replace(/./g, '•') + personalInfo.id_number.slice(-4)
    : '—';

  return (
    <div className="flex flex-col gap-4">
      {/* Liveness passed */}
      <div
        className="flex items-center gap-3 rounded-xl px-3 py-2.5"
        style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}
      >
        <CheckCircle size={16} color="#34d399" />
        <div>
          <p className="text-xs font-semibold text-white">All steps complete</p>
          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>Review your details before submitting</p>
        </div>
      </div>

      {/* Personal info summary */}
      <div
        className="rounded-xl px-4 py-3 space-y-1.5"
        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Identity</p>
        <div className="flex justify-between text-xs">
          <span className="text-gray-400">Nationality</span>
          <span className="text-white font-medium">{countryLabel}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-gray-400">Date of birth</span>
          <span className="text-white font-medium">{personalInfo?.date_of_birth || '—'}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-gray-400">Document type</span>
          <span className="text-white font-medium">{personalInfo?.id_type?.replace('_', ' ')}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-gray-400">ID number</span>
          <span className="text-white font-medium font-mono">{maskedId}</span>
        </div>
      </div>

      {/* ID document thumbnails */}
      {(idFront || idBack) && (
        <div className="grid grid-cols-2 gap-2">
          {idFront && (
            <div className="flex flex-col gap-1">
              <p className="text-xs text-gray-500 text-center">Front</p>
              <div className="relative rounded-xl overflow-hidden bg-black" style={{ aspectRatio: '4/3' }}>
                <img src={`data:image/jpeg;base64,${idFront}`} alt="ID front" className="w-full h-full object-contain" />
                <div className="absolute top-1.5 right-1.5 bg-emerald-600 rounded-full p-0.5">
                  <CheckCircle size={12} color="#fff" />
                </div>
              </div>
            </div>
          )}
          {idBack && (
            <div className="flex flex-col gap-1">
              <p className="text-xs text-gray-500 text-center">Back</p>
              <div className="relative rounded-xl overflow-hidden bg-black" style={{ aspectRatio: '4/3' }}>
                <img src={`data:image/jpeg;base64,${idBack}`} alt="ID back" className="w-full h-full object-contain" />
                <div className="absolute top-1.5 right-1.5 bg-emerald-600 rounded-full p-0.5">
                  <CheckCircle size={12} color="#fff" />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Selfie preview */}
      <div
        className="relative overflow-hidden rounded-2xl"
        style={{ aspectRatio: '3/4', background: '#0a0b0d', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <img
          src={`data:image/jpeg;base64,${selfie}`}
          alt="Selfie"
          className="w-full h-full object-contain"
          style={{ transform: 'scaleX(-1)' }}
        />
        {pct > 0 && (
          <div
            className="absolute bottom-2 right-2 flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold"
            style={{
              background: good ? 'rgba(16,185,129,0.85)' : 'rgba(245,158,11,0.85)',
              backdropFilter: 'blur(8px)', color: '#fff',
            }}
          >
            <ScanFace size={11} />
            {pct}%
          </div>
        )}
      </div>

      {!good && pct > 0 && (
        <div
          className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs"
          style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', color: '#fbbf24' }}
        >
          <Shield size={13} className="shrink-0" />
          Low confidence ({pct}%). Consider retaking in better lighting.
        </div>
      )}

      <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.28)' }}>
        By submitting, you consent to storing your identity data for verification.
        Your data is encrypted and never shared.
      </p>

      <div className="flex gap-3">
        <button
          onClick={onRetake}
          disabled={isPending}
          className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors disabled:opacity-40"
          style={{ border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.6)', background: 'rgba(255,255,255,0.04)' }}
        >
          <RotateCcw size={13} />
          Retake selfie
        </button>
        <button
          onClick={onSubmit}
          disabled={isPending}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
          style={{
            background: isPending ? 'rgba(99,102,241,0.45)' : 'linear-gradient(135deg, #6366f1, #4f46e5)',
            boxShadow: isPending ? 'none' : '0 4px 16px rgba(99,102,241,0.3)',
          }}
        >
          {isPending ? (
            <><Loader2 size={14} className="animate-spin" /> Submitting…</>
          ) : (
            <><CheckCircle size={14} /> Submit Verification</>
          )}
        </button>
      </div>
    </div>
  );
}

/* ── Success screen ──────────────────────────────────────────────────── */
function SuccessScreen({ onComplete }) {
  return (
    <div className="flex flex-col items-center gap-5 py-6 text-center px-4">
      <div style={{
        width: 64, height: 64, borderRadius: '50%',
        background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.35)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 0 28px rgba(16,185,129,0.2)',
      }}>
        <CheckCircle size={28} color="#34d399" />
      </div>
      <div>
        <h3 className="text-white text-lg font-bold mb-1.5">Verification Submitted!</h3>
        <p className="text-gray-400 text-xs leading-relaxed max-w-xs">
          Your documents and biometric data are being processed. An admin will review and
          activate your account shortly. You'll be notified once approved.
        </p>
      </div>
      <button
        onClick={onComplete}
        className="px-7 py-2.5 rounded-xl text-sm font-semibold text-white"
        style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)', boxShadow: '0 4px 16px rgba(99,102,241,0.3)' }}
      >
        Done
      </button>
    </div>
  );
}

/* ── Main component ──────────────────────────────────────────────────── */
export default function KYCWizard({ onComplete, onCancel }) {
  const [step,         setStep]         = useState(0);
  const [personalInfo, setPersonalInfo] = useState(null);  // { nationality, id_number, id_type, date_of_birth }
  const [idFront,      setIdFront]      = useState(null);  // base64
  const [idBack,       setIdBack]       = useState(null);  // base64
  const [selfie,       setSelfie]       = useState(null);  // base64
  const [peakScore,    setPeakScore]    = useState(0);

  // EG users get an extra confirm step → 7 dots, others → 6
  const isEgyptian = personalInfo?.nationality === 'EG' && personalInfo?.id_type === 'NATIONAL_ID';
  const TOTAL_STEPS = isEgyptian ? 7 : 6;

  const { mutate: submitKYC, isPending, isSuccess } = useMutation({
    mutationFn: () => kycApi.submit({
      selfie_b64:     selfie,
      id_front_b64:   idFront,
      id_back_b64:    idBack,
      nationality:    personalInfo?.nationality,
      id_number:      personalInfo?.id_number,
      id_type:        personalInfo?.id_type,
      date_of_birth:  personalInfo?.date_of_birth,
    }),
    onSuccess: () => {
      toast.success('Verification submitted! You will be notified after admin review.');
      onComplete?.();
    },
    onError: (err) => {
      const msg = err?.response?.data?.detail || 'Submission failed. Please try again.';
      toast.error(msg);
    },
  });

  const handlePersonalInfoNext = (info) => {
    setPersonalInfo(info);
    // EG national ID users get an extra structural confirm step
    if (info.nationality === 'EG' && info.id_type === 'NATIONAL_ID') {
      setStep(2);
    } else {
      setStep(3);
    }
  };

  const handleFaceCaptured = (b64, score) => {
    setSelfie(b64);
    setPeakScore(score ?? 0);
    setStep(6);
  };

  const handleRetakeSelfie = () => {
    setSelfie(null);
    setPeakScore(0);
    setStep(5);
  };

  if (isSuccess) return <SuccessScreen onComplete={onComplete} />;

  return (
    <div className="max-h-[85vh] overflow-y-auto p-4">
      <StepDots current={step} total={TOTAL_STEPS} />

      {/* ── Step 0: Intro ── */}
      {step === 0 && (
        <IntroStep onNext={() => setStep(1)} onCancel={onCancel} />
      )}

      {/* ── Step 1: Personal Info ── */}
      {step === 1 && (
        <>
          <BackBtn onClick={() => setStep(0)} />
          <PersonalInfoStep onNext={handlePersonalInfoNext} />
        </>
      )}

      {/* ── Step 2: Egyptian ID Confirm (EG only) ── */}
      {step === 2 && personalInfo && (
        <>
          <div className="mb-3">
            <h3 className="text-white font-semibold text-sm flex items-center gap-2">
              <Shield size={15} color="#818cf8" />
              ID Verification
            </h3>
            <p className="text-gray-400 text-xs mt-0.5">
              We decoded your National ID — please confirm the details.
            </p>
          </div>
          <EgyptianIDConfirmStep
            idNumber={personalInfo.id_number}
            enteredDob={personalInfo.date_of_birth}
            onNext={() => setStep(3)}
            onBack={() => setStep(1)}
          />
        </>
      )}

      {/* ── Step 3: ID Front ── */}
      {step === 3 && (
        <>
          <BackBtn onClick={() => setStep(isEgyptian ? 2 : 1)} />
          <IDFrontStep
            onNext={(b64) => { setIdFront(b64); setStep(4); }}
          />
        </>
      )}

      {/* ── Step 4: ID Back ── */}
      {step === 4 && (
        <>
          <BackBtn onClick={() => setStep(3)} />
          <IDBackStep
            onNext={(b64) => { setIdBack(b64); setStep(5); }}
          />
        </>
      )}

      {/* ── Step 5: Face Liveness ── */}
      {step === 5 && (
        <div className="flex flex-col gap-3">
          <BackBtn onClick={() => setStep(4)} />
          <div className="mb-1">
            <h3 className="text-white font-semibold text-sm flex items-center gap-2">
              <ScanFace size={16} color="#818cf8" />
              Face Scan
            </h3>
            <p className="text-gray-400 text-xs mt-0.5">
              Follow the on-screen prompts. Make sure your face is well-lit and centred.
            </p>
          </div>
          <LivenessSelfieStep onNext={handleFaceCaptured} />
        </div>
      )}

      {/* ── Step 6: Confirm & Submit ── */}
      {step === 6 && selfie && (
        <>
          <BackBtn onClick={handleRetakeSelfie} />
          <ConfirmStep
            personalInfo={personalInfo}
            idFront={idFront}
            idBack={idBack}
            selfie={selfie}
            peakScore={peakScore}
            onRetake={handleRetakeSelfie}
            onSubmit={() => submitKYC()}
            isPending={isPending}
          />
        </>
      )}
    </div>
  );
}
