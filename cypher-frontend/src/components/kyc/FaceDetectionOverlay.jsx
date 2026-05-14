/**
 * FaceDetectionOverlay — canvas overlay that runs real-time face detection
 * on a <video> element and draws:
 *   - Animated bounding box with corner brackets
 *   - 68-point facial landmark dots
 *   - Confidence badge
 *
 * Color coding:
 *   🟢 ≥ 70%  — high confidence (green)
 *   🟡 40–69% — moderate confidence (amber)
 *   🔴 < 40%  — low / no face (red, pulsing warning)
 *
 * Props:
 *   videoRef        — React ref pointing to the <video> element
 *   active(bool)    — start/stop the detection loop
 *   onFaceDetected  — called with { score, box, expressions } when face found
 *   onFaceLost      — called when no face is detected
 *   showLandmarks   — whether to draw landmark dots (default: true)
 */

import { useRef, useEffect, useCallback, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { loadModels, detectFace, areModelsLoaded } from '../../utils/faceDetection';

const DETECT_INTERVAL_MS = 100; // throttle to ~10 detections/sec

export default function FaceDetectionOverlay({
  videoRef,
  active,
  onFaceDetected,
  onFaceLost,
  showLandmarks = true,
}) {
  const canvasRef   = useRef(null);
  const rafRef      = useRef(null);
  const lastRunRef  = useRef(0);
  const activeRef   = useRef(active);

  const [modelsReady, setModelsReady] = useState(areModelsLoaded());
  const [loading,     setLoading]     = useState(false);
  const [modelError,  setModelError]  = useState(false);

  // ── Load models ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (modelsReady || loading) return;
    
    setLoading(true);
    setModelError(false);

    loadModels()
      .then(() => {
        setModelsReady(true);
        setLoading(false);
      })
      .catch((err) => {
        console.error('[FaceDetection] model load error', err);
        setModelError(true);
        setLoading(false);
      });
  }, [modelsReady, loading]);

  // Keep activeRef in sync so the rAF loop can read it without stale closure
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  // ── Drawing helper ───────────────────────────────────────────────────────
  const drawDetection = useCallback((detection) => {
    const canvas = canvasRef.current;
    const video  = videoRef?.current;
    if (!canvas || !video) return;

    const vw = video.videoWidth  || video.clientWidth;
    const vh = video.videoHeight || video.clientHeight;
    if (!vw || !vh) return;

    // Match canvas internal resolution to video
    if (canvas.width !== vw)  canvas.width  = vw;
    if (canvas.height !== vh) canvas.height = vh;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, vw, vh);

    if (!detection) return;

    const { _box: rawBox, score } = detection.detection;
    const box = rawBox ?? detection.detection.box;

    // Mirror x-axis to match CSS scaleX(-1) on the video
    const mx = (x, w = 0) => vw - x - w;

    const mirX = mx(box.x, box.width);
    const mirY = box.y;
    const bw   = box.width;
    const bh   = box.height;

    // Colour ramp
    const color =
      score >= 0.7 ? '#22c55e' :
      score >= 0.4 ? '#f59e0b' :
                     '#ef4444';

    const glow = `${color}55`;

    // ── Bounding box ────────────────────────────────────────────────────
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth   = Math.max(1.5, vw / 400);
    ctx.shadowColor = glow;
    ctx.shadowBlur  = 14;
    ctx.strokeRect(mirX, mirY, bw, bh);
    ctx.restore();

    // ── Corner brackets (premium look) ────────────────────────────────
    const cLen = Math.min(bw, bh) * 0.18;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth   = Math.max(2.5, vw / 250);
    ctx.lineCap     = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur  = 8;

    const drawCorner = (ox, oy, dx, dy) => {
      ctx.beginPath();
      ctx.moveTo(ox + dx * cLen, oy);
      ctx.lineTo(ox, oy);
      ctx.lineTo(ox, oy + dy * cLen);
      ctx.stroke();
    };

    drawCorner(mirX,      mirY,      1,  1);  // top-left
    drawCorner(mirX + bw, mirY,     -1,  1);  // top-right
    drawCorner(mirX,      mirY + bh, 1, -1);  // bottom-left
    drawCorner(mirX + bw, mirY + bh,-1, -1);  // bottom-right
    ctx.restore();

    // ── Landmark dots ────────────────────────────────────────────────
    if (showLandmarks && detection.landmarks) {
      const dotR = Math.max(1.2, vw / 600);
      ctx.save();
      ctx.fillStyle   = `${color}cc`;
      ctx.shadowColor = color;
      ctx.shadowBlur  = 4;
      detection.landmarks.positions.forEach((pt) => {
        ctx.beginPath();
        ctx.arc(mx(pt.x), pt.y, dotR, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // ── Confidence badge ────────────────────────────────────────────
    const pct     = (score * 100).toFixed(0);
    const label   = `Face  ${pct}%`;
    const fSize   = Math.max(11, vw / 55);
    const pad     = fSize * 0.55;

    ctx.save();
    ctx.font = `600 ${fSize}px Inter, system-ui, sans-serif`;
    const tw = ctx.measureText(label).width;

    const badgeX = mirX;
    const badgeY = mirY > fSize + pad * 2 + 6
      ? mirY - (fSize + pad * 2 + 4)
      : mirY + bh + 6;
    const badgeW = tw + pad * 2;
    const badgeH = fSize + pad * 2;

    // Badge fill
    ctx.fillStyle = `${color}22`;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 5);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
      ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);
    }

    // Badge text
    ctx.fillStyle = color;
    ctx.fillText(label, badgeX + pad, badgeY + badgeH - pad);
    ctx.restore();
  }, [videoRef, showLandmarks]);

  // ── Detection loop ────────────────────────────────────────────────────
  // Defined inside useEffect to avoid self-referencing useCallback
  useEffect(() => {
    if (!active || !modelsReady) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    let cancelled = false;

    async function loop() {
      if (cancelled) return;

      const now = Date.now();
      if (now - lastRunRef.current >= DETECT_INTERVAL_MS) {
        lastRunRef.current = now;

        const detection = await detectFace(videoRef?.current);
        if (cancelled) return;

        drawDetection(detection);

        if (detection) {
          onFaceDetected?.({
            score: detection.detection.score,
            box:   detection.detection._box ?? detection.detection.box,
            expressions: detection.expressions,
          });
        } else {
          const canvas = canvasRef.current;
          if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
          }
          onFaceLost?.();
        }
      }

      if (!cancelled) {
        rafRef.current = requestAnimationFrame(loop);
      }
    }

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active, modelsReady, videoRef, drawDetection, onFaceDetected, onFaceLost]);

  return (
    <>
      {/* Model loading indicator */}
      {!modelsReady && !modelError && (
        <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/40 backdrop-blur-sm pointer-events-none">
          <div className="flex flex-col items-center gap-2">
            <div className="animate-spin h-6 w-6 border-2 border-indigo-400 border-t-transparent rounded-full" />
            <span className="text-xs text-gray-300">Loading face detection…</span>
          </div>
        </div>
      )}

      {/* Model error banner */}
      {modelError && (
        <div className="absolute bottom-20 left-4 right-4 z-20 flex items-center gap-2
                        px-3 py-2 rounded-xl bg-red-900/70 border border-red-500/40
                        text-red-300 text-xs pointer-events-none">
          <AlertTriangle size={13} className="shrink-0" />
          Face detection unavailable — models failed to load. Camera still works.
        </div>
      )}

      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ zIndex: 10 }}
        aria-hidden="true"
      />
    </>
  );
}
