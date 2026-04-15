import { useRef, useEffect, useState, useCallback } from 'react';
import { Camera, CameraOff, RefreshCw, ZapOff, ScanFace } from 'lucide-react';
import { compressImageToBase64 } from '../../utils/imageCompression';
import FaceDetectionOverlay from './FaceDetectionOverlay';

/**
 * CameraCapture — base WebRTC camera component.
 *
 * Props:
 *   facingMode    "environment" (back camera, default) | "user" (front/selfie)
 *   overlayType   "rect" | "oval"
 *   onCapture(base64: string)               — called with compressed base64 on snapshot
 *   onFaceStatus(hasFace, score)            — called each detection cycle (only when faceDetection=true)
 *   faceDetection (bool, default false)     — enable real-time face detection overlay
 *   showLandmarks (bool, default true)      — show 68-point landmark dots
 *   children                                — optional overlay UI rendered on top of the video feed
 */
export default function CameraCapture({
  facingMode = 'environment',
  overlayType = 'rect',
  onCapture,
  children,
  faceDetection = false,
  onFaceStatus,
  showLandmarks = true,
}) {
  const videoRef  = useRef(null);
  const streamRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [hasFace, setHasFace] = useState(false);
  const [error, setError] = useState(null);
  const [capturing, setCapturing] = useState(false);

  // Start camera
  useEffect(() => {
    let mounted = true;

    async function startCamera() {
      setError(null);
      setReady(false);

      if (!navigator.mediaDevices?.getUserMedia) {
        setError('camera_unavailable');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (!mounted) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setReady(true);
      } catch (err) {
        if (mounted) {
          setError(err.name === 'NotAllowedError' ? 'permission_denied' : 'camera_error');
        }
      }
    }

    startCamera();

    return () => {
      mounted = false;
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, [facingMode]);

  const handleCapture = useCallback(async () => {
    if (!videoRef.current || !ready || capturing) return;
    setCapturing(true);
    try {
      const base64 = await compressImageToBase64(videoRef.current);
      onCapture?.(base64);
    } catch (err) {
      setError('compression_error');
    } finally {
      setCapturing(false);
    }
  }, [ready, capturing, onCapture]);

  const handleFaceDetected = useCallback(({ score }) => {
    setHasFace(true);
    onFaceStatus?.(true, score);
  }, [onFaceStatus]);

  const handleFaceLost = useCallback(() => {
    setHasFace(false);
    onFaceStatus?.(false, 0);
  }, [onFaceStatus]);

  // Error states
  if (error === 'camera_unavailable') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-8 bg-gray-900 rounded-2xl border border-gray-700 text-center">
        <ZapOff className="h-12 w-12 text-gray-500" />
        <div>
          <p className="text-white font-semibold">Camera not available</p>
          <p className="text-gray-400 text-sm mt-1">
            Your browser doesn't support camera access. Please use a modern browser (Chrome, Firefox, Safari 14+).
          </p>
        </div>
      </div>
    );
  }

  if (error === 'permission_denied') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-8 bg-gray-900 rounded-2xl border border-red-800/40 text-center">
        <CameraOff className="h-12 w-12 text-red-400" />
        <div>
          <p className="text-white font-semibold">Camera access denied</p>
          <p className="text-gray-400 text-sm mt-1">
            Please allow camera access in your browser settings and refresh this page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full rounded-2xl overflow-hidden bg-black" style={{ aspectRatio: '4/3' }}>
      {/* Live video feed */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover"
        style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
      />

      {/* Real-time face detection canvas overlay */}
      {faceDetection && (
        <FaceDetectionOverlay
          videoRef={videoRef}
          active={ready}
          onFaceDetected={handleFaceDetected}
          onFaceLost={handleFaceLost}
          showLandmarks={showLandmarks}
        />
      )}

      {/* Face status indicator pill */}
      {faceDetection && ready && (
        <div
          className={`absolute top-3 right-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold
            transition-all duration-300 backdrop-blur-sm
            ${hasFace
              ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-300'
              : 'bg-red-500/20 border border-red-500/50 text-red-300 animate-pulse'
            }`}
        >
          <ScanFace className="h-3.5 w-3.5" />
          {hasFace ? 'Face detected' : 'No face'}
        </div>
      )}

      {/* Loading overlay */}
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full" />
            <span className="text-gray-400 text-sm">Starting camera…</span>
          </div>
        </div>
      )}

      {/* Guide overlay — SVG mask */}
      {ready && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 75"
          preserveAspectRatio="none"
        >
          <defs>
            <mask id={`guide-mask-${overlayType}`}>
              <rect width="100" height="75" fill="white" />
              {overlayType === 'rect' ? (
                <rect x="10" y="8" width="80" height="59" rx="3" fill="black" />
              ) : (
                <ellipse cx="50" cy="37.5" rx="30" ry="34" fill="black" />
              )}
            </mask>
          </defs>
          {/* Dim the area outside the guide frame */}
          <rect
            width="100"
            height="75"
            fill="rgba(0,0,0,0.55)"
            mask={`url(#guide-mask-${overlayType})`}
          />
          {/* Guide frame border */}
          {overlayType === 'rect' ? (
            <rect
              x="10" y="8" width="80" height="59" rx="3"
              fill="none" stroke="#6366f1" strokeWidth="0.5"
              strokeDasharray="4 2"
            />
          ) : (
            <ellipse
              cx="50" cy="37.5" rx="30" ry="34"
              fill="none" stroke="#6366f1" strokeWidth="0.5"
              strokeDasharray="4 2"
            />
          )}
        </svg>
      )}

      {/* Custom children overlay (instruction text, liveness prompts, etc.) */}
      {ready && children}

      {/* Capture button */}
      {ready && (
        <div className="absolute bottom-4 left-0 right-0 flex justify-center">
          <button
            onClick={handleCapture}
            disabled={capturing}
            className="w-16 h-16 rounded-full bg-white border-4 border-indigo-500 flex items-center justify-center
                       shadow-xl hover:scale-105 active:scale-95 transition-transform disabled:opacity-50"
            title="Capture photo"
          >
            {capturing ? (
              <div className="animate-spin h-6 w-6 border-2 border-indigo-500 border-t-transparent rounded-full" />
            ) : (
              <Camera className="h-7 w-7 text-indigo-600" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
