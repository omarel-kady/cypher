/**
 * faceDetection.js — Singleton model loader & detection utilities
 * Uses @vladmandic/face-api (TensorFlow.js, runs fully in-browser).
 *
 * Models loaded from CDN, cached after first load.
 * Provides: loadModels(), detectFace(videoEl)
 */

import * as faceapi from '@vladmandic/face-api';

// ---------------------------------------------------------------------------
// Model source — versioned CDN ensures consistent weights
// ---------------------------------------------------------------------------
const MODEL_URL =
  'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/model/';

let modelsLoaded = false;
let loadingPromise = null;

/**
 * Load all required face-api models (idempotent — safe to call multiple times).
 * Returns a promise that resolves when all models are ready.
 */
export async function loadModels() {
  if (modelsLoaded) return;
  if (loadingPromise) return loadingPromise;

  loadingPromise = Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
    faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
  ])
    .then(() => {
      modelsLoaded = true;
    })
    .catch((err) => {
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
      .withFaceExpressions();
    return detection ?? null;
  } catch {
    return null;
  }
}

export { faceapi };
