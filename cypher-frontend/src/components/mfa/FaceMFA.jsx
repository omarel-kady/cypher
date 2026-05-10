/**
 * FaceMFA — Face ID verification step shown during login when mfa_method = "FACE_ID".
 *
 * Flow:
 *   1. Opens front camera
 *   2. Auto-countdown then captures a single JPEG frame
 *   3. Calls onSuccess(base64Frame) — parent sends it to POST /auth/login/2fa
 *   4. Server does the face comparison against the stored KYC selfie
 *
 * Props:
 *   sessionToken   — MFA session token (unused here, kept for API compat)
 *   onSuccess(b64) — called with the captured base64 JPEG frame
 *   onCancel()     — called when user clicks "Use a different login method"
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { ScanFace, Loader2, Camera, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';

const Phase = {
  CAMERA_INIT: 'camera_init',
  READY:       'ready',
  CAPTURING:   'capturing',
  ERROR:       'error',
};

const COUNTDOWN_SECONDS = 3;

export default function FaceMFA({ onSuccess, onCancel }) {
  const videoRef     = useRef(null);
  const canvasRef    = useRef(null);
  const streamRef    = useRef(null);
  const capturedRef  = useRef(false);   // guard against double-capture

  const [phase, setPhase]         = useState(Phase.CAMERA_INIT);
  const [error, setError]         = useState(null);
  const [countdown, setCountdown] = useState(null);

  // ── Start camera ────────────────────────────────────────────────────────────
  const startCamera = useCallback(() => {
    capturedRef.current = false;
    setPhase(Phase.CAMERA_INIT);
    setError(null);

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
      .then((stream) => {
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setPhase(Phase.READY);
      })
      .catch(() => {
        setError('Camera access denied. Please allow camera access and try again.');
        setPhase(Phase.ERROR);
      });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    startCamera();
    return () => streamRef.current?.getTracks().forEach((t) => t.stop());
  }, [startCamera]);

  const handleError = useCallback((msg) => {
    setError(msg);
    setPhase(Phase.ERROR);
  }, []);

  // ── Capture a JPEG frame from the video ─────────────────────────────────────
  const capture = useCallback(() => {
    if (capturedRef.current) return;
    capturedRef.current = true;

    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) { handleError('Capture failed — no video element'); return; }

    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext('2d').drawImage(video, 0, 0);

    const b64 = canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
    if (!b64) { handleError('Could not capture image'); return; }

    setPhase(Phase.CAPTURING);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    onSuccess(b64);
  }, [handleError, onSuccess]);

  // ── Auto-countdown once camera is ready ─────────────────────────────────────
  useEffect(() => {
    if (phase !== Phase.READY) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCountdown(COUNTDOWN_SECONDS);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) { clearInterval(timer); return null; }
        return prev - 1;
      });
    }, 1000);

    // after countdown fires capture
    const captureTimer = setTimeout(() => capture(), COUNTDOWN_SECONDS * 1000);

    return () => { clearInterval(timer); clearTimeout(captureTimer); };
  }, [phase, capture]);

  const retry = () => startCamera();

  // ── UI ──────────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col items-center gap-3 w-full">

      {/* Compact header */}
      <div className="flex items-center gap-2.5">
        <div className="h-7 w-7 bg-indigo-600 rounded-lg flex items-center justify-center shrink-0">
          <ScanFace className="h-4 w-4 text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white leading-tight">Face ID Verification</p>
          <p className="text-xs text-gray-500">
            {phase === Phase.CAMERA_INIT && 'Starting camera…'}
            {phase === Phase.READY      && (countdown ? `Hold still — capturing in ${countdown}s` : 'Capturing…')}
            {phase === Phase.CAPTURING  && 'Verifying identity…'}
            {phase === Phase.ERROR      && 'Something went wrong'}
          </p>
        </div>
      </div>

      {/* Camera view — compact square */}
      {(phase === Phase.CAMERA_INIT || phase === Phase.READY) && (
        <div className="relative rounded-xl overflow-hidden bg-black" style={{ width: '100%', maxWidth: 260, aspectRatio: '4/3' }}>
          <video
            ref={videoRef}
            autoPlay playsInline muted
            className="w-full h-full object-cover"
            style={{ transform: 'scaleX(-1)' }}
          />

          {/* Countdown badge */}
          {countdown !== null && (
            <div className="absolute top-2 right-2 z-20 w-7 h-7 rounded-full flex items-center justify-center
              text-sm font-bold bg-indigo-600/90 border border-indigo-400 text-white">
              {countdown}
            </div>
          )}

          {/* Oval guide */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 75" preserveAspectRatio="none">
            <defs>
              <mask id="face-oval">
                <rect width="100" height="75" fill="white" />
                <ellipse cx="50" cy="37.5" rx="28" ry="33" fill="black" />
              </mask>
            </defs>
            <rect width="100" height="75" fill="rgba(0,0,0,0.45)" mask="url(#face-oval)" />
            <ellipse cx="50" cy="37.5" rx="28" ry="33"
              fill="none" stroke="#6366f1" strokeWidth="0.8" strokeDasharray="4 2" />
          </svg>

          {/* Init overlay */}
          {phase === Phase.CAMERA_INIT && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
              <Loader2 className="h-6 w-6 text-indigo-400 animate-spin" />
            </div>
          )}
        </div>
      )}

      {/* Capturing spinner */}
      {phase === Phase.CAPTURING && (
        <div className="flex items-center gap-2 py-2">
          <Loader2 className="h-5 w-5 text-indigo-400 animate-spin" />
          <span className="text-xs text-gray-400">Verifying…</span>
        </div>
      )}

      {/* Error state */}
      {phase === Phase.ERROR && (
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2 text-xs max-w-[260px] text-center">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </div>
          <button onClick={retry} className="flex items-center gap-1.5 btn btn-primary text-xs">
            <RotateCcw className="h-3 w-3" /> Try again
          </button>
        </div>
      )}

      {/* Action row */}
      {phase === Phase.READY && (
        <div className="flex items-center gap-3">
          <p className="text-xs text-gray-500">Face inside the oval</p>
          <button onClick={capture} className="flex items-center gap-1.5 btn btn-primary text-xs">
            <Camera className="h-3 w-3" /> Capture Now
          </button>
        </div>
      )}

      {/* Cancel */}
      {phase !== Phase.CAPTURING && (
        <button onClick={onCancel} className="text-xs text-gray-600 hover:text-gray-400 transition-colors">
          Use a different method
        </button>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
