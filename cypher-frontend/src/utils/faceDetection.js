/**
 * faceDetection.js — Singleton model loader & detection utilities
 * Uses @vladmandic/face-api (TensorFlow.js, runs fully in-browser).
 *
 * Models loaded from CDN, cached after first load.
 * Provides: loadModels(), detectFace(videoEl)
 */

import * as faceapi from '@vladmandic/face-api';

// ---------------------------------------------------------------------------
// Model source — served from /public/models (no CDN latency)
// Fallback to CDN if local files fail
// ---------------------------------------------------------------------------
const LOCAL_MODEL_URL = '/models';
const CDN_MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

let modelsLoaded = false;
let loadingPromise = null;

/**
 * Load all required face-api models (idempotent — safe to call multiple times).
 * Returns a promise that resolves when all models are ready.
 */
export async function loadModels() {
  if (modelsLoaded) return;
  if (loadingPromise) return loadingPromise;

  const tryLoad = async (url) => {
    console.log(`[FaceDetection] Attempting to load models from: ${url}`);
    return Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(url),
      faceapi.nets.faceLandmark68TinyNet.loadFromUri(url),
      faceapi.nets.faceRecognitionNet.loadFromUri(url),
    ]);
  };

  loadingPromise = tryLoad(LOCAL_MODEL_URL)
    .catch((err) => {
      console.warn('[FaceDetection] Local models failed to load, trying CDN fallback...', err);
      return tryLoad(CDN_MODEL_URL);
    })
    .then(() => {
      console.log('[FaceDetection] Models loaded successfully');
      modelsLoaded = true;
    })
    .catch((err) => {
      console.error('[FaceDetection] All model sources failed', err);
      loadingPromise = null; // allow retry
      throw err;
    });

  return loadingPromise;
}

export function areModelsLoaded() {
  return modelsLoaded;
}

/**
 * Detect the primary face in a video element.
 *
 * @param {HTMLVideoElement} videoEl
 * @returns {faceapi.WithFaceExpressions<faceapi.WithFaceLandmarks<...>> | null}
 */
export async function detectFace(videoEl) {
  if (!modelsLoaded || !videoEl) return null;
  if (videoEl.readyState < 2) return null; // not enough data yet

  const options = new faceapi.TinyFaceDetectorOptions({
    inputSize: 224,
    scoreThreshold: 0.35,
  });

  try {
    const detection = await faceapi
      .detectSingleFace(videoEl, options)
      .withFaceLandmarks(true)
      .withFaceDescriptor();
    return detection ?? null;
  } catch {
    return null;
  }
}

export { faceapi };
