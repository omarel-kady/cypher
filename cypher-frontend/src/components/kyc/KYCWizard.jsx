/**
 * KYCWizard — Full identity verification wizard (Desktop-First).
 *
 * Desktop layout: split two-column (content left, panel right)
 * Selfie step: camera LEFT, instructions RIGHT — fixed, no scroll
 *
 * Steps:
 *   0. Introduction
 *   1. Personal Info   — nationality, gender, name on ID, DOB, ID number, address
 *   2. Egyptian ID Confirm (EG only)
 *   3. Document Upload — upload front + back of ID (drag & drop / browse)
 *   4. Face Liveness   — camera LEFT, instructions RIGHT
 *   5. Confirm & Submit
 *
 * Props:
 *   onComplete() — called after successful submission
 *   onCancel()   — called if user dismisses the wizard
 */
import { useState, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import './kyc.css';
import {
  Shield, ScanFace, CheckCircle, Loader2, RotateCcw,
  ArrowRight, ArrowLeft, Lock, Eye, CreditCard, ChevronRight,
  Upload, FileCheck, UserCheck, Camera,
} from 'lucide-react';
import { toast } from 'react-toastify';
import LivenessSelfieStep      from './steps/LivenessSelfieStep';
import IDUploadStep            from './steps/IDUploadStep';
import PersonalInfoStep        from './steps/PersonalInfoStep';
import EgyptianIDConfirmStep   from './steps/EgyptianIDConfirmStep';
import { kycApi }              from '../../api';
import { NATIONALITY_LIST }    from './nationalityConfig';

/* ── Step indicator ──────────────────────────────────────────────── */
const STEP_LABELS = [
  { icon: Eye,        label: 'Intro' },
  { icon: UserCheck,  label: 'Identity' },
  { icon: Upload,     label: 'Documents' },
  { icon: ScanFace,   label: 'Face Scan' },
  { icon: CheckCircle, label: 'Confirm' },
];

function StepBar({ current, total }) {
  const labels = STEP_LABELS.slice(0, total);
  return (
    <div className="kyc-step-bar">
      {labels.map(({ icon: Icon, label }, i) => {
        const isActive = i === current;
        const isDone   = i < current;
        return (
          <div key={i} className={`kyc-step-bar__item ${isActive ? 'kyc-step-bar__item--active' : ''} ${isDone ? 'kyc-step-bar__item--done' : ''}`}>
            <div className="kyc-step-bar__dot">
              {isDone ? <CheckCircle size={14} /> : <Icon size={14} />}
            </div>
            <span className="kyc-step-bar__label">{label}</span>
            {i < labels.length - 1 && <div className="kyc-step-bar__line" />}
          </div>
        );
      })}
    </div>
  );
}

/* ── Back button ─────────────────────────────────────────────────── */
function BackBtn({ onClick }) {
  return (
    <button onClick={onClick} className="kyc-back-btn">
      <ArrowLeft size={14} />
      Back
    </button>
  );
}

/* ── Step 0: Introduction ────────────────────────────────────────── */
function IntroStep({ onNext, onCancel }) {
  const features = [
    { icon: Upload,     text: 'Upload a high-quality scan or photo of your ID (PDF, JPG, PNG)' },
    { icon: ScanFace,   text: 'Quick face liveness check to prevent impersonation' },
    { icon: Lock,       text: 'All data is encrypted end-to-end and never shared' },
    { icon: UserCheck,  text: 'Your details are cross-validated against the document' },
  ];

  return (
    <div className="kyc-intro">
      <div className="kyc-intro__icon-wrap">
        <ScanFace size={32} color="#818cf8" />
      </div>

      <div className="kyc-intro__text">
        <h2 className="kyc-intro__title">Identity Verification</h2>
        <p className="kyc-intro__desc">
          Verify your identity to unlock paid bug bounty programs.
          Designed for desktop — upload a clear scan for the best results.
        </p>
      </div>

      <div className="kyc-intro__features">
        {features.map(({ icon: Icon, text }) => (
          <div key={text} className="kyc-intro__feature">
            <div className="kyc-intro__feature-icon">
              <Icon size={15} color="#818cf8" />
            </div>
            <span>{text}</span>
          </div>
        ))}
      </div>

      <button onClick={onNext} className="kyc-primary-btn kyc-primary-btn--lg">
        <ScanFace size={17} />
        Start Verification
        <ArrowRight size={15} />
      </button>

      {onCancel && (
        <button onClick={onCancel} className="kyc-link-btn">
          Maybe later
        </button>
      )}
    </div>
  );
}

/* ── Step 3: Document Upload (Front + Back combined) ─────────────── */
function DocumentUploadStep({ idFront, idBack, onFrontChange, onBackChange, onNext, onBack }) {
  const canContinue = idFront && idBack;

  return (
    <div className="kyc-doc-upload">
      <BackBtn onClick={onBack} />

      <div className="kyc-section-banner">
        <div className="kyc-section-banner__icon">
          <Upload size={16} color="#fff" />
        </div>
        <div>
          <p className="kyc-section-banner__title">Upload ID Document</p>
          <p className="kyc-section-banner__desc">
            Upload clear scans or photos of both sides of your ID.
            <strong className="text-indigo-300"> PDF files recommended</strong> for best OCR accuracy.
          </p>
        </div>
      </div>

      <div className="kyc-doc-upload__grid">
        <IDUploadStep
          side="front"
          label="ID Front"
          value={idFront}
          onCapture={onFrontChange}
        />
        <IDUploadStep
          side="back"
          label="ID Back"
          value={idBack}
          onCapture={onBackChange}
        />
      </div>

      <button
        type="button"
        onClick={onNext}
        disabled={!canContinue}
        className="kyc-primary-btn"
      >
        <FileCheck size={15} />
        Continue to Face Scan
        <ChevronRight size={15} />
      </button>
    </div>
  );
}

/* ── Step 4: Face Liveness — Split Layout ────────────────────────── */
function FaceScanStep({ onCapture, onBack }) {
  const [previewData, setPreviewData] = useState(null);
  const livenessRef = useRef(null);

  const handlePreviewChange = (data) => {
    setPreviewData(data);
  };

  const handleRetake = () => {
    setPreviewData(null);
    // Force remount of LivenessSelfieStep to reset its state
    livenessRef.current = Date.now();
  };

  const [key, setKey] = useState(0);

  const handleRetakeClick = () => {
    setPreviewData(null);
    setKey(k => k + 1); // remount LivenessSelfieStep
  };

  return (
    <div className="kyc-face-split">
      {/* LEFT — Camera */}
      <div className="kyc-face-split__camera">
        <LivenessSelfieStep
          key={key}
          onNext={onCapture}
          onPreviewChange={handlePreviewChange}
        />
      </div>

      {/* RIGHT — Instructions / Actions */}
      <div className="kyc-face-split__info">
        <BackBtn onClick={onBack} />

        <div className="kyc-face-split__info-header">
          <div className="kyc-face-split__info-icon">
            <ScanFace size={24} color="#818cf8" />
          </div>
          <h3>Face Verification</h3>
          <p>
            {previewData
              ? 'Your selfie looks great! Continue to the final step or retake if needed.'
              : 'Follow the on-screen prompts on the left to complete liveness detection.'}
          </p>
        </div>

        {!previewData && (
          <>
            <div className="kyc-face-split__tips">
              <h4>Tips for a good scan:</h4>
              <ul>
                <li>
                  <Eye size={14} />
                  <span>Ensure good, even lighting on your face</span>
                </li>
                <li>
                  <Camera size={14} />
                  <span>Remove glasses, hats, or face coverings</span>
                </li>
                <li>
                  <ScanFace size={14} />
                  <span>Keep your face centred in the oval frame</span>
                </li>
                <li>
                  <UserCheck size={14} />
                  <span>Follow each prompt — look, blink, turn</span>
                </li>
              </ul>
            </div>

            <div className="kyc-face-split__security">
              <Lock size={14} />
              <div>
                <p className="font-semibold">Privacy Guaranteed</p>
                <p>Face detection runs locally in your browser. No video is transmitted to our servers — only the final selfie snapshot.</p>
              </div>
            </div>
          </>
        )}

        {/* Show Continue + Retake buttons when selfie is captured */}
        {previewData && (
          <div className="flex flex-col gap-3" style={{ marginTop: 'auto' }}>
            <div className="kyc-face-split__security" style={{ marginBottom: 8 }}>
              <Lock size={14} />
              <div>
                <p className="font-semibold">Privacy Guaranteed</p>
                <p>Only the final snapshot is sent. No video is stored or transmitted.</p>
              </div>
            </div>

            <button
              id="selfie-continue-btn"
              onClick={() => onCapture(previewData.captured, previewData.peakScore)}
              className="flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm text-white w-full"
              style={{
                background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
                boxShadow: '0 4px 16px rgba(99,102,241,0.35)',
              }}
            >
              <ChevronRight size={15} />
              Continue to Confirmation
            </button>

            <button
              onClick={handleRetakeClick}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium transition-colors w-full"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)' }}
            >
              <RotateCcw size={13} />
              Retake Selfie
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Step 5: Confirm & Submit ────────────────────────────────────── */
function ConfirmStep({ personalInfo, idFront, idBack, selfie, peakScore, onRetake, onSubmit, isPending }) {
  const pct  = Math.round((peakScore ?? 0) * 100);
  const good = pct >= 70;

  const countryLabel = NATIONALITY_LIST.find(n => n.code === personalInfo?.nationality)?.label ?? personalInfo?.nationality;
  const maskedId = personalInfo?.id_number
    ? personalInfo.id_number.slice(0, -4).replace(/./g, '•') + personalInfo.id_number.slice(-4)
    : '—';

  return (
    <div className="kyc-confirm">
      {/* Success banner */}
      <div className="kyc-confirm__banner">
        <CheckCircle size={18} color="#34d399" />
        <div>
          <p className="kyc-confirm__banner-title">All steps complete</p>
          <p className="kyc-confirm__banner-desc">Review your details before submitting</p>
        </div>
      </div>

      <div className="kyc-confirm__grid">
        {/* LEFT — Identity info */}
        <div className="kyc-confirm__info">
          <h4 className="kyc-confirm__section-title">Identity Details</h4>

          <div className="kyc-confirm__row">
            <span>Full Name (on ID)</span>
            <span className="font-medium text-white">{personalInfo?.full_name_on_id || '—'}</span>
          </div>
          <div className="kyc-confirm__row">
            <span>Nationality</span>
            <span className="font-medium text-white">{countryLabel}</span>
          </div>
          <div className="kyc-confirm__row">
            <span>Gender</span>
            <span className="font-medium text-white">{personalInfo?.gender || '—'}</span>
          </div>
          <div className="kyc-confirm__row">
            <span>Date of Birth</span>
            <span className="font-medium text-white">{personalInfo?.date_of_birth || '—'}</span>
          </div>
          <div className="kyc-confirm__row">
            <span>Document Type</span>
            <span className="font-medium text-white">{personalInfo?.id_type?.replace('_', ' ')}</span>
          </div>
          <div className="kyc-confirm__row">
            <span>ID Number</span>
            <span className="font-medium text-white font-mono">{maskedId}</span>
          </div>
          {personalInfo?.address && (
            <div className="kyc-confirm__row">
              <span>Address</span>
              <span className="font-medium text-white">{personalInfo.address}</span>
            </div>
          )}
          {personalInfo?.full_name_arabic && (
            <div className="kyc-confirm__row">
              <span>Arabic Name</span>
              <span className="font-medium text-white" dir="rtl">{personalInfo.full_name_arabic}</span>
            </div>
          )}

          {/* Face confidence */}
          {pct > 0 && (
            <div className={`kyc-confirm__face-score ${good ? 'kyc-confirm__face-score--good' : 'kyc-confirm__face-score--warn'}`}>
              <ScanFace size={14} />
              <span>Face Confidence: <strong>{pct}%</strong></span>
            </div>
          )}
        </div>

        {/* RIGHT — Document previews + Selfie */}
        <div className="kyc-confirm__previews">
          <h4 className="kyc-confirm__section-title">Documents</h4>

          {(idFront || idBack) && (
            <div className="kyc-confirm__doc-thumbs">
              {idFront && (
                <div className="kyc-confirm__thumb">
                  <p>Front</p>
                  <div className="kyc-confirm__thumb-img">
                    <img src={`data:image/jpeg;base64,${idFront}`} alt="ID front" />
                    <CheckCircle size={14} className="kyc-confirm__thumb-check" />
                  </div>
                </div>
              )}
              {idBack && (
                <div className="kyc-confirm__thumb">
                  <p>Back</p>
                  <div className="kyc-confirm__thumb-img">
                    <img src={`data:image/jpeg;base64,${idBack}`} alt="ID back" />
                    <CheckCircle size={14} className="kyc-confirm__thumb-check" />
                  </div>
                </div>
              )}
            </div>
          )}

          <h4 className="kyc-confirm__section-title" style={{ marginTop: 16 }}>Selfie</h4>
          <div className="kyc-confirm__selfie-wrap">
            <img
              src={`data:image/jpeg;base64,${selfie}`}
              alt="Selfie"
              style={{ transform: 'scaleX(-1)' }}
            />
          </div>
        </div>
      </div>

      {!good && pct > 0 && (
        <div className="kyc-warn-banner">
          <Shield size={14} />
          Low confidence ({pct}%). Consider retaking in better lighting.
        </div>
      )}

      <p className="kyc-confirm__consent">
        By submitting, you consent to storing your identity data for verification.
        Your data is encrypted and never shared.
      </p>

      <div className="kyc-confirm__actions">
        <button onClick={onRetake} disabled={isPending} className="kyc-upload-btn--outline">
          <RotateCcw size={14} />
          Retake selfie
        </button>
        <button onClick={onSubmit} disabled={isPending} className="kyc-primary-btn kyc-primary-btn--flex">
          {isPending ? (
            <><Loader2 size={15} className="animate-spin" /> Submitting…</>
          ) : (
            <><CheckCircle size={15} /> Submit Verification</>
          )}
        </button>
      </div>
    </div>
  );
}

/* ── Success screen ──────────────────────────────────────────────── */
function SuccessScreen({ onComplete }) {
  return (
    <div className="kyc-success">
      <div className="kyc-success__icon">
        <CheckCircle size={32} color="#34d399" />
      </div>
      <h3>Verification Submitted!</h3>
      <p>
        Your documents and biometric data are being processed. An admin will review and
        activate your account shortly. You'll be notified once approved.
      </p>
      <button onClick={onComplete} className="kyc-primary-btn">
        Done
      </button>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   MAIN WIZARD
   ══════════════════════════════════════════════════════════════════════ */
export default function KYCWizard({ onComplete, onCancel }) {
  const [step,         setStep]         = useState(0);
  const [personalInfo, setPersonalInfo] = useState(null);
  const [idFront,      setIdFront]      = useState(null); // base64
  const [idBack,       setIdBack]       = useState(null); // base64
  const [selfie,       setSelfie]       = useState(null); // base64
  const [peakScore,    setPeakScore]    = useState(0);

  const isEgyptian = personalInfo?.nationality === 'EG' && personalInfo?.id_type === 'NATIONAL_ID';

  // Map logical step → step bar index
  const stepBarIndex =
    step === 0 ? 0 :
    step <= 2  ? 1 :
    step === 3 ? 2 :
    step === 4 ? 3 : 4;

  const submittingRef = useRef(false);

  const { mutate: submitKYC, isPending, isSuccess } = useMutation({
    mutationFn: () => kycApi.submit({
      selfie_b64:       selfie,
      id_front_b64:     idFront,
      id_back_b64:      idBack,
      nationality:      personalInfo?.nationality,
      id_number:        personalInfo?.id_number,
      id_type:          personalInfo?.id_type,
      date_of_birth:    personalInfo?.date_of_birth,
      gender:           personalInfo?.gender,
      full_name_on_id:  personalInfo?.full_name_on_id,
      address:          personalInfo?.address,
      city:             personalInfo?.city,
      full_name_arabic: personalInfo?.full_name_arabic,
      liveness_score:   peakScore,
    }),
    onSuccess: () => {
      submittingRef.current = false;
      toast.success('Verification submitted! You will be notified after admin review.');
      onComplete?.();
    },
    onError: (err) => {
      submittingRef.current = false;
      const msg = err?.response?.data?.detail || 'Submission failed. Please try again.';
      toast.error(msg);
    },
  });

  const handleKycSubmit = () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    submitKYC();
  };

  const handlePersonalInfoNext = (info) => {
    setPersonalInfo(info);
    if (info.nationality === 'EG' && info.id_type === 'NATIONAL_ID') {
      setStep(2);
    } else {
      setStep(3);
    }
  };

  const handleFaceCaptured = (b64, score) => {
    setSelfie(b64);
    setPeakScore(score ?? 0);
    setStep(5);
  };

  const handleRetakeSelfie = () => {
    setSelfie(null);
    setPeakScore(0);
    setStep(4);
  };

  if (isSuccess) return <SuccessScreen onComplete={onComplete} />;

  return (
    <div className="kyc-wizard">
      <StepBar current={stepBarIndex} total={5} />

      <div className="kyc-wizard__body">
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
            <BackBtn onClick={() => setStep(1)} />
            <div className="kyc-section-banner" style={{ marginBottom: 16 }}>
              <div className="kyc-section-banner__icon">
                <Shield size={16} color="#fff" />
              </div>
              <div>
                <p className="kyc-section-banner__title">ID Verification</p>
                <p className="kyc-section-banner__desc">
                  We decoded your National ID — please confirm the details.
                </p>
              </div>
            </div>
            <EgyptianIDConfirmStep
              idNumber={personalInfo.id_number}
              enteredDob={personalInfo.date_of_birth}
              enteredGender={personalInfo.gender}
              nationality={personalInfo.nationality}
              onNext={() => setStep(3)}
              onBack={() => setStep(1)}
            />
          </>
        )}

        {/* ── Step 3: Document Upload ── */}
        {step === 3 && (
          <DocumentUploadStep
            idFront={idFront}
            idBack={idBack}
            onFrontChange={setIdFront}
            onBackChange={setIdBack}
            onNext={() => setStep(4)}
            onBack={() => setStep(isEgyptian ? 2 : 1)}
          />
        )}

        {/* ── Step 4: Face Liveness (split layout) ── */}
        {step === 4 && (
          <FaceScanStep
            onCapture={handleFaceCaptured}
            onBack={() => setStep(3)}
          />
        )}

        {/* ── Step 5: Confirm & Submit ── */}
        {step === 5 && selfie && (
          <>
            <BackBtn onClick={handleRetakeSelfie} />
            <ConfirmStep
              personalInfo={personalInfo}
              idFront={idFront}
              idBack={idBack}
              selfie={selfie}
              peakScore={peakScore}
              onRetake={handleRetakeSelfie}
              onSubmit={handleKycSubmit}
              isPending={isPending}
            />
          </>
        )}
      </div>
    </div>
  );
}
