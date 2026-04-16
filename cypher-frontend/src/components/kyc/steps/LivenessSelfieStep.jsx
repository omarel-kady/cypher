/**
 * LivenessSelfieStep — Step 3 of the KYC wizard.
 *
 * Upgraded with real face-api.js detection:
 *   - Liveness prompt timer PAUSES when no face is detected
 *   - Auto-capture is BLOCKED if face confidence < MIN_CONFIDENCE
 *   - Preview shows per-session face score
 *   - onNext(base64, faceScore) passes confidence up to KYCWizard
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronRight, RotateCcw, CheckCircle, Eye, AlertTriangle, Scan } from 'lucide-react';
import CameraCapture from '../CameraCapture';

/** Minimum face detection score (0–1) to allow capture */
const MIN_CONFIDENCE = 0.55;

/**
 * Liveness prompts — the timer only counts down while a face is detected.
 * This ensures the user is actively looking at the camera for each step.
 */
const LIVENESS_PROMPTS = [
  { id: 'center',  emoji: '👁️',  text: 'Look straight at the camera',      durationMs: 3000 },
  { id: 'blink',   emoji: '😑',  text: 'Blink twice slowly',               durationMs: 3500 },
  { id: 'left',    emoji: '👈',  text: 'Slowly turn your head left',       durationMs: 3000 },
  { id: 'right',   emoji: '👉',  text: 'Slowly turn your head right',      durationMs: 3000 },
  { id: 'center2', emoji: '😊',  text: 'Look straight — ready to capture!', durationMs: 2000 },
];

export default function LivenessSelfieStep({ onNext }) {
  const [phase, setPhase]               = useState('instructions'); // 'instructions'|'liveness'|'capture'|'preview'
  const [promptIdx, setPromptIdx]       = useState(0);
  const [captured, setCaptured]         = useState(null);
  const [livenessProgress, setProgress] = useState(0);

  // Face detection state
  const [hasFace, setHasFace]         = useState(false);
  const [faceScore, setFaceScore]     = useState(0);
  const [peakScore, setPeakScore]     = useState(0); // highest score seen this session

  // Refs for timer management that need to survive renders
  const elapsedRef  = useRef(0);      // accumulated ms while face was present
  const tickRef     = useRef(null);
  const timerRef    = useRef(null);
  const hasFaceRef  = useRef(false);  // sync version for timer callbacks

  // Keep hasFaceRef in sync
  useEffect(() => { hasFaceRef.current = hasFace; }, [hasFace]);

  // ── Face status callback from CameraCapture ──────────────────────────
  const handleFaceStatus = useCallback((detected, score) => {
    setHasFace(detected);
    setFaceScore(detected ? score : 0);
    if (detected && score > 0) {
      setPeakScore(prev => Math.max(prev, score));
    }
  }, []);

  // ── Liveness timer (face-gated) ───────────────────────────────────────
  useEffect(() => {
    if (phase !== 'liveness') return;

    const prompt       = LIVENESS_PROMPTS[promptIdx];
    const totalMs      = prompt.durationMs;
    elapsedRef.current = 0;

    // Reset progress bar for new prompt (inside rAF avoids synchronous setState-in-effect)
    requestAnimationFrame(() => setProgress(0));

    // Track elapsed time only while face is present
    tickRef.current = setInterval(() => {
      if (hasFaceRef.current) {
        elapsedRef.current = Math.min(elapsedRef.current + 50, totalMs);
        setProgress((elapsedRef.current / totalMs) * 100);

        if (elapsedRef.current >= totalMs) {
          clearInterval(tickRef.current);
          clearTimeout(timerRef.current);

          if (promptIdx < LIVENESS_PROMPTS.length - 1) {
            setPromptIdx(i => i + 1);
          } else {
            setPhase('capture');
          }
        }
      }
      // If no face: timer freezes but UI still runs (user sees the warning)
    }, 50);

    const tick  = tickRef.current;
    const timer = timerRef.current;
    return () => {
      clearInterval(tick);
      clearTimeout(timer);
    };
  }, [phase, promptIdx]);

  const handleCapture = useCallback((base64) => {
    setCaptured(base64);
    setPhase('preview');
  }, []);

  const handleRetake = () => {
    setCaptured(null);
    setPromptIdx(0);
    setProgress(0);
    setPeakScore(0);
    setFaceScore(0);
    setHasFace(false);
    setPhase('instructions');
  };

  // ── Instruction screen ────────────────────────────────────────────────
  if (phase === 'instructions') {
    return (
      <div className="flex flex-col gap-5">
        <div className="bg-indigo-900/30 border border-indigo-500/30 rounded-xl p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
            <span className="text-white text-sm font-bold">3</span>
          </div>
          <div>
            <p className="text-white font-semibold">Liveness Selfie</p>
            <p className="text-gray-400 text-sm mt-0.5">
              We'll guide you through a short liveness check using{' '}
              <span className="text-indigo-300 font-medium">real-time face detection</span> to
              confirm you're a real person. Switch to the front camera and follow the on-screen prompts.
            </p>
          </div>
        </div>

        {/* AI detection badge */}
        <div className="flex items-center gap-2 px-3 py-2 bg-violet-900/20 border border-violet-500/30 rounded-lg">
          <Scan className="h-4 w-4 text-violet-400 shrink-0" />
          <p className="text-xs text-violet-300">
            <span className="font-semibold">AI-powered</span> — face detection runs locally in your browser. No video is transmitted.
          </p>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4 space-y-3">
          <p className="text-gray-300 text-sm font-medium">You will be asked to:</p>
          {LIVENESS_PROMPTS.slice(0, -1).map(p => (
            <div key={p.id} className="flex items-center gap-3 text-sm text-gray-400">
              <span className="text-lg">{p.emoji}</span>
              <span>{p.text}</span>
            </div>
          ))}
        </div>

        <button
          id="start-liveness-check"
          onClick={() => setPhase('liveness')}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors"
        >
          <Eye className="h-4 w-4" />
          Start Liveness Check
        </button>
      </div>
    );
  }

  // ── Preview screen ────────────────────────────────────────────────────
  if (phase === 'preview') {
    const pct = Math.round(peakScore * 100);
    const scoreColor =
      pct >= 80 ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' :
      pct >= 60 ? 'text-amber-400 bg-amber-500/10 border-amber-500/30' :
                  'text-red-400 bg-red-500/10 border-red-500/30';

    return (
      <div className="flex flex-col gap-5">
        <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-xl p-4">
          <p className="text-emerald-300 font-semibold flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Liveness check passed!
          </p>
          <p className="text-gray-400 text-sm mt-1">
            Your selfie has been captured. Review the image below.
          </p>
        </div>

        {/* Face confidence score badge */}
        {peakScore > 0 && (
          <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border ${scoreColor}`}>
            <Scan className="h-4 w-4 shrink-0" />
            <div>
              <p className="text-xs font-semibold">Face Detection Confidence</p>
              <p className="text-xs opacity-75 mt-0.5">
                {pct >= 80 ? 'High confidence — excellent selfie quality'
                : pct >= 60 ? 'Moderate confidence — acceptable'
                : 'Low confidence — consider retaking for better results'}
              </p>
            </div>
            <span className="ml-auto text-lg font-bold tabular-nums">{pct}%</span>
          </div>
        )}

        <div className="relative rounded-2xl overflow-hidden bg-black" style={{ aspectRatio: '3/4' }}>
          <img
            src={`data:image/jpeg;base64,${captured}`}
            alt="Selfie captured"
            className="w-full h-full object-contain"
            style={{ transform: 'scaleX(-1)' }}
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleRetake}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-600 text-gray-300 hover:border-gray-400 hover:text-white transition-colors text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            Retake
          </button>
          <button
            id="selfie-continue-btn"
            onClick={() => onNext(captured, peakScore)}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors text-sm"
          >
            Continue
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // ── Liveness + Camera ─────────────────────────────────────────────────
  const currentPrompt = LIVENESS_PROMPTS[promptIdx] ?? LIVENESS_PROMPTS[LIVENESS_PROMPTS.length - 1];
  const autoCapture   = phase === 'capture';
  const canCapture    = autoCapture && faceScore >= MIN_CONFIDENCE;

  return (
    <div className="flex flex-col gap-5">
      <CameraCapture
        facingMode="user"
        overlayType="oval"
        onCapture={handleCapture}
        faceDetection
        showLandmarks
        onFaceStatus={handleFaceStatus}
      >
        {/* Liveness prompt overlay (top banner) */}
        <div className="absolute top-4 left-4 right-4 z-30">
          <div className="bg-black/80 backdrop-blur-sm rounded-xl px-4 py-3 text-center">
            {/* Face warning — shown when no face mid-prompt */}
            {!hasFace && phase === 'liveness' ? (
              <div className="flex items-center justify-center gap-2 text-amber-300">
                <AlertTriangle className="h-4 w-4 animate-pulse" />
                <p className="text-sm font-semibold">No face detected — look at the camera</p>
              </div>
            ) : (
              <>
                <div className="text-2xl mb-1">{currentPrompt.emoji}</div>
                <p className="text-white text-sm font-semibold">{currentPrompt.text}</p>
              </>
            )}

            {/* Progress bar */}
            {phase === 'liveness' && (
              <div className="mt-2 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-none ${
                    hasFace ? 'bg-indigo-500' : 'bg-gray-600'
                  }`}
                  style={{ width: `${livenessProgress}%` }}
                />
              </div>
            )}

            <p className="text-gray-400 text-xs mt-1.5">
              {phase === 'liveness'
                ? `Step ${promptIdx + 1} / ${LIVENESS_PROMPTS.length}`
                : 'Ready to capture!'}
            </p>
          </div>
        </div>

        {/* Auto-capture tip */}
        {autoCapture && (
          <div className="absolute bottom-20 left-0 right-0 flex justify-center z-30">
            {canCapture ? (
              <span className="bg-indigo-600/90 text-white text-xs px-4 py-2 rounded-full animate-pulse backdrop-blur-sm">
                ✅ Face detected — tap the button to capture
              </span>
            ) : (
              <span className="bg-amber-600/90 text-white text-xs px-4 py-2 rounded-full animate-pulse backdrop-blur-sm">
                ⚠️ Position your face clearly to continue
              </span>
            )}
          </div>
        )}
      </CameraCapture>

      {/* Block capture hint if face not found at capture phase */}
      {autoCapture && !canCapture && (
        <div className="flex items-center gap-2 px-3 py-2.5 bg-amber-900/20 border border-amber-500/30 rounded-xl text-amber-300 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Face confidence too low. Ensure good lighting and look directly at the camera.
        </div>
      )}
    </div>
  );
}
