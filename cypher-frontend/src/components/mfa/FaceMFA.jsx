/**
 * FaceMFA — Face ID verification step shown during login when mfa_method = "FACE_ID".
 *
 * Flow:
 *   1. Opens front camera with face detection overlay
 *   2. Fetches the user's KYC selfie from the server (session-token protected)
 *   3. Computes 128-d face descriptors for both images using face-api.js
 *   4. If euclidean distance < MATCH_THRESHOLD → auto-calls onSuccess()
 *   5. onSuccess sends { session_token, face_passed: true } to /auth/login/2fa
 *
 * Props:
 *   sessionToken   — MFA session token from the login response
 *   onSuccess()    — called when face is verified; parent handles the API call
 *   onCancel()     — called when user clicks "Use another method"
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { ScanFace, Loader2, CheckCircle2, XCircle, Camera, AlertTriangle, RotateCcw } from 'lucide-react';
import { loadModels, areModelsLoaded, faceapi } from '../../utils/faceDetection';
import { authApi } from '../../api';

/** Euclidean distance threshold: 0 = identical, ~0.6+ = different person */
const MATCH_THRESHOLD = 0.5;

/** Frames that must consecutively confirm a match before accepting */
const CONFIRM_FRAMES = 3;

// ── Phase enum ───────────────────────────────────────────────────────────────
const Phase = {
  LOADING_MODELS: 'loading_models',
  LOADING_SELFIE: 'loading_selfie',
  SCANNING:       'scanning',
  MATCHED:        'matched',
  NO_MATCH:       'no_match',
  ERROR:          'error',
};

export default function FaceMFA({ sessionToken, onSuccess, onCancel }) {
  const videoRef        = useRef(null);
  const streamRef       = useRef(null);
  const rafRef          = useRef(null);
  const canvasRef       = useRef(null);
  const confirmCount    = useRef(0);
  const activePhasRef   = useRef(Phase.LOADING_MODELS);

  const [phase, setPhase]           = useState(Phase.LOADING_MODELS);
  const [error, setError]           = useState(null);
  const [refDescriptor, setRefDesc] = useState(null); // Float32Array from KYC selfie
  const [score, setScore]           = useState(null);

  const setPhaseSync = (p) => {
    activePhasRef.current = p;
    setPhase(p);
  };

  // ── 1. Load face-api models ───────────────────────────────────────────────
  useEffect(() => {
    if (areModelsLoaded()) {
      setPhaseSync(Phase.LOADING_SELFIE);
      return;
    }
    loadModels()
      .then(() => setPhaseSync(Phase.LOADING_SELFIE))
      .catch((e) => {
        setError('Failed to load face detection models. Please refresh and try again.');
        setPhaseSync(Phase.ERROR);
      });
  }, []);

  // ── 2. Fetch KYC reference selfie and compute its descriptor ─────────────
  useEffect(() => {
    if (phase !== Phase.LOADING_SELFIE) return;

    (async () => {
      try {
        const res = await authApi.getFaceMfaSelfie(sessionToken);
        const b64 = res.data.selfie_b64;

        // Load reference image into an offscreen <img> then compute descriptor
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = `data:image/jpeg;base64,${b64}`;
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });

        const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.35 });
        const refDetection = await faceapi
          .detectSingleFace(img, options)
          .withFaceLandmarks(true)
          .withFaceDescriptor();

        if (!refDetection) {
          setError('Could not detect a face in your reference selfie. Please contact support.');
          setPhaseSync(Phase.ERROR);
          return;
        }

        setRefDesc(refDetection.descriptor);
        setPhaseSync(Phase.SCANNING);
      } catch (e) {
        setError('Failed to load identity reference. Please try again.');
        setPhaseSync(Phase.ERROR);
      }
    })();
  }, [phase, sessionToken]);

  // ── 3. Start camera when SCANNING ─────────────────────────────────────────
  useEffect(() => {
    if (phase !== Phase.SCANNING) return;
    let mounted = true;

    navigator.mediaDevices?.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    }).then((stream) => {
      if (!mounted) { stream.getTracks().forEach(t => t.stop()); return; }
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    }).catch(() => {
      if (mounted) {
        setError('Camera access denied. Please allow camera access and try again.');
        setPhaseSync(Phase.ERROR);
      }
    });

    return () => {
      mounted = false;
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, [phase]);

  // ── 4. Real-time face comparison loop ─────────────────────────────────────
  const compareLoop = useCallback(async () => {
    if (activePhasRef.current !== Phase.SCANNING) return;

    const video = videoRef.current;
    if (!video || video.readyState < 2 || !refDescriptor) {
      rafRef.current = requestAnimationFrame(compareLoop);
      return;
    }

    const options  = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.35 });
    const detection = await faceapi
      .detectSingleFace(video, options)
      .withFaceLandmarks(true)
      .withFaceDescriptor()
      .catch(() => null);

    if (detection) {
      const dist = faceapi.euclideanDistance(refDescriptor, detection.descriptor);
      const pct  = Math.round(Math.max(0, 1 - dist / MATCH_THRESHOLD) * 100);
      setScore(pct);
      drawOverlay(detection, pct);

      if (dist < MATCH_THRESHOLD) {
        confirmCount.current += 1;
        if (confirmCount.current >= CONFIRM_FRAMES) {
          setPhaseSync(Phase.MATCHED);
          streamRef.current?.getTracks().forEach(t => t.stop());
          cancelAnimationFrame(rafRef.current);
          setTimeout(() => onSuccess(), 800); // brief "matched!" display
          return;
        }
      } else {
        confirmCount.current = 0;
      }
    } else {
      setScore(null);
      clearCanvas();
    }

    rafRef.current = requestAnimationFrame(compareLoop);
  }, [refDescriptor, onSuccess]);

  useEffect(() => {
    if (phase === Phase.SCANNING && refDescriptor) {
      rafRef.current = requestAnimationFrame(compareLoop);
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, refDescriptor, compareLoop]);

  // ── Canvas helpers ────────────────────────────────────────────────────────
  const clearCanvas = () => {
    const c = canvasRef.current;
    if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height);
  };

  const drawOverlay = (detection, pct) => {
    const canvas = canvasRef.current;
    const video  = videoRef.current;
    if (!canvas || !video) return;
    const vw = video.videoWidth || video.clientWidth;
    const vh = video.videoHeight || video.clientHeight;
    if (!vw || !vh) return;
    if (canvas.width !== vw) canvas.width = vw;
    if (canvas.height !== vh) canvas.height = vh;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, vw, vh);

    const { _box: raw } = detection.detection;
    const box  = raw ?? detection.detection.box;
    const mirX = vw - box.x - box.width;

    const color = pct >= 80 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';
    const cLen  = Math.min(box.width, box.height) * 0.18;

    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.shadowColor = color; ctx.shadowBlur = 8;

    const corner = (ox, oy, dx, dy) => {
      ctx.beginPath();
      ctx.moveTo(ox + dx * cLen, oy); ctx.lineTo(ox, oy); ctx.lineTo(ox, oy + dy * cLen);
      ctx.stroke();
    };
    corner(mirX, box.y, 1, 1);
    corner(mirX + box.width, box.y, -1, 1);
    corner(mirX, box.y + box.height, 1, -1);
    corner(mirX + box.width, box.y + box.height, -1, -1);
    ctx.restore();
  };

  // ── Retry ─────────────────────────────────────────────────────────────────
  const retry = () => {
    confirmCount.current = 0;
    setScore(null);
    setError(null);
    setPhaseSync(Phase.SCANNING);
  };

  // ── UI ────────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col items-center gap-6 w-full">

      {/* Header */}
      <div className="text-center">
        <div className="mx-auto h-12 w-12 bg-indigo-600 rounded-xl flex items-center justify-center mb-3">
          <ScanFace className="h-6 w-6 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-white">Face ID Verification</h2>
        <p className="text-sm text-gray-400 mt-1">
          {phase === Phase.LOADING_MODELS && 'Loading face detection models…'}
          {phase === Phase.LOADING_SELFIE && 'Loading your identity reference…'}
          {phase === Phase.SCANNING && 'Look directly at the camera'}
          {phase === Phase.MATCHED  && 'Identity confirmed!'}
          {phase === Phase.NO_MATCH && 'Face not recognised'}
          {phase === Phase.ERROR    && 'Something went wrong'}
        </p>
      </div>

      {/* Camera view */}
      {(phase === Phase.SCANNING || phase === Phase.MATCHED) && (
        <div className="relative w-full max-w-sm rounded-2xl overflow-hidden bg-black aspect-video">
          <video
            ref={videoRef}
            autoPlay playsInline muted
            className="w-full h-full object-cover"
            style={{ transform: 'scaleX(-1)' }}
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ zIndex: 10 }}
          />

          {/* Score badge */}
          {score !== null && phase === Phase.SCANNING && (
            <div className={`absolute top-3 right-3 z-20 flex items-center gap-1.5 px-2.5 py-1
              rounded-full text-xs font-semibold backdrop-blur-sm border transition-colors
              ${score >= 80
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : score >= 50
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 animate-pulse'
                : 'bg-red-500/20 border-red-500/50 text-red-300 animate-pulse'
              }`}>
              <ScanFace className="h-3.5 w-3.5" />
              {score}% match
            </div>
          )}

          {/* No face indicator */}
          {score === null && phase === Phase.SCANNING && (
            <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-2.5 py-1
              rounded-full text-xs font-semibold bg-gray-800/80 border border-gray-600 text-gray-400 animate-pulse backdrop-blur-sm">
              <Camera className="h-3.5 w-3.5" />
              No face detected
            </div>
          )}

          {/* Matched overlay */}
          {phase === Phase.MATCHED && (
            <div className="absolute inset-0 flex items-center justify-center bg-emerald-900/60 backdrop-blur-sm z-20">
              <div className="flex flex-col items-center gap-2">
                <CheckCircle2 className="h-14 w-14 text-emerald-400" />
                <p className="text-emerald-300 font-semibold">Identity Verified!</p>
              </div>
            </div>
          )}

          {/* Oval guide */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 75" preserveAspectRatio="none">
            <defs>
              <mask id="face-oval-mask">
                <rect width="100" height="75" fill="white" />
                <ellipse cx="50" cy="37.5" rx="28" ry="33" fill="black" />
              </mask>
            </defs>
            <rect width="100" height="75" fill="rgba(0,0,0,0.5)" mask="url(#face-oval-mask)" />
            <ellipse cx="50" cy="37.5" rx="28" ry="33" fill="none"
              stroke={score && score >= 80 ? '#22c55e' : '#6366f1'} strokeWidth="0.6" strokeDasharray="4 2" />
          </svg>
        </div>
      )}

      {/* Loading states */}
      {(phase === Phase.LOADING_MODELS || phase === Phase.LOADING_SELFIE) && (
        <div className="flex flex-col items-center gap-3 py-6">
          <Loader2 className="h-10 w-10 text-indigo-400 animate-spin" />
          <p className="text-gray-400 text-sm">
            {phase === Phase.LOADING_MODELS ? 'Preparing face detection…' : 'Loading identity reference…'}
          </p>
        </div>
      )}

      {/* Error state */}
      {phase === Phase.ERROR && (
        <div className="flex flex-col items-center gap-4 py-4">
          <div className="flex items-center gap-2 text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-sm max-w-sm text-center">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            {error}
          </div>
          <button
            onClick={retry}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
        </div>
      )}

      {/* Hint text */}
      {phase === Phase.SCANNING && (
        <div className="flex flex-col items-center gap-2 text-sm text-gray-400 text-center">
          <p>Position your face inside the oval frame</p>
          <p className="text-xs text-gray-500">
            Comparison runs locally in your browser — no data is transmitted
          </p>
        </div>
      )}

      {/* Cancel link */}
      {phase !== Phase.MATCHED && (
        <button
          onClick={onCancel}
          className="text-sm text-gray-500 hover:text-gray-300 transition-colors"
        >
          Use a different login method
        </button>
      )}
    </div>
  );
}
