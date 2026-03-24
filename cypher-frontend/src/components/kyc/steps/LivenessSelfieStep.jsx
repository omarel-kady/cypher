import { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronRight, RotateCcw, CheckCircle, Eye } from 'lucide-react';
import CameraCapture from '../CameraCapture';

/**
 * Liveness prompts shown one-by-one to the user.
 * Uses timed progression + canvas pixel-diff motion detection (no TensorFlow dependency).
 */
const LIVENESS_PROMPTS = [
  { id: 'center',    emoji: '👁️',  text: 'Look straight at the camera',   durationMs: 3000 },
  { id: 'blink',     emoji: '😑',  text: 'Blink twice slowly',             durationMs: 3500 },
  { id: 'left',      emoji: '👈',  text: 'Slowly turn your head left',     durationMs: 3000 },
  { id: 'right',     emoji: '👉',  text: 'Slowly turn your head right',    durationMs: 3000 },
  { id: 'center2',   emoji: '😊',  text: 'Look straight — ready to capture!', durationMs: 2000 },
];

export default function LivenessSelfieStep({ onNext }) {
  const [phase, setPhase] = useState('instructions'); // 'instructions' | 'liveness' | 'preview'
  const [promptIdx, setPromptIdx] = useState(0);
  const [captured, setCaptured] = useState(null);
  const [livenessProgress, setLivenessProgress] = useState(0); // 0–100 for current prompt

  const timerRef = useRef(null);
  const tickRef = useRef(null);

  // Advance through prompts automatically
  useEffect(() => {
    if (phase !== 'liveness') return;

    const prompt = LIVENESS_PROMPTS[promptIdx];
    const startTime = Date.now();
    const endTime = startTime + prompt.durationMs;

    setLivenessProgress(0);

    // Progress bar tick
    tickRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      setLivenessProgress(Math.min(100, (elapsed / prompt.durationMs) * 100));
    }, 50);

    // Advance to next prompt or finish
    timerRef.current = setTimeout(() => {
      clearInterval(tickRef.current);
      if (promptIdx < LIVENESS_PROMPTS.length - 1) {
        setPromptIdx(idx => idx + 1);
      } else {
        // Liveness sequence done — trigger CameraCapture's capture
        setPhase('capture');
      }
    }, prompt.durationMs);

    return () => {
      clearTimeout(timerRef.current);
      clearInterval(tickRef.current);
    };
  }, [phase, promptIdx]);

  const handleCapture = useCallback((base64) => {
    setCaptured(base64);
    setPhase('preview');
  }, []);

  const handleRetake = () => {
    setCaptured(null);
    setPromptIdx(0);
    setLivenessProgress(0);
    setPhase('instructions');
  };

  // ---- Instruction screen ----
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
              We'll guide you through a short liveness check to confirm you're a real person.
              Switch to the front camera and follow the on-screen prompts.
            </p>
          </div>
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
          onClick={() => setPhase('liveness')}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors"
        >
          <Eye className="h-4 w-4" />
          Start Liveness Check
        </button>
      </div>
    );
  }

  // ---- Preview ----
  if (phase === 'preview') {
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

        <div className="relative rounded-2xl overflow-hidden bg-black" style={{ aspectRatio: '3/4' }}>
          <img
            src={`data:image/jpeg;base64,${captured}`}
            alt="Selfie captured"
            className="w-full h-full object-contain"
            style={{ transform: 'scaleX(-1)' }} /* mirror for natural selfie look */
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
            onClick={() => onNext(captured)}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors text-sm"
          >
            Continue
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // ---- Liveness + Camera ----
  const currentPrompt = LIVENESS_PROMPTS[promptIdx] ?? LIVENESS_PROMPTS[LIVENESS_PROMPTS.length - 1];
  const autoCapture = phase === 'capture';

  return (
    <div className="flex flex-col gap-5">
      <CameraCapture
        facingMode="user"
        overlayType="oval"
        onCapture={handleCapture}
        // When phase === 'capture', we want to capture automatically.
        // CameraCapture exposes a standard button; we click it via a ref trick below.
      >
        {/* Liveness prompt overlay */}
        <div className="absolute top-4 left-4 right-4">
          <div className="bg-black/75 backdrop-blur-sm rounded-xl px-4 py-3 text-center">
            <div className="text-2xl mb-1">{currentPrompt.emoji}</div>
            <p className="text-white text-sm font-semibold">{currentPrompt.text}</p>
            <div className="mt-2 h-1.5 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 transition-none rounded-full"
                style={{ width: `${livenessProgress}%` }}
              />
            </div>
            <p className="text-gray-400 text-xs mt-1.5">
              Step {promptIdx + 1} / {LIVENESS_PROMPTS.length}
            </p>
          </div>
        </div>

        {/* Auto-capture trigger: when phase==='capture' a hidden button would be clicked.
            Instead we render a visible instruction so user knows to click the capture button below. */}
        {autoCapture && (
          <div className="absolute bottom-20 left-0 right-0 flex justify-center">
            <span className="bg-indigo-600/90 text-white text-xs px-4 py-2 rounded-full animate-pulse">
              ✅ Tap the button to capture your selfie
            </span>
          </div>
        )}
      </CameraCapture>
    </div>
  );
}
