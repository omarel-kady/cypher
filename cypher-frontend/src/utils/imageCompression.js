/**
 * Client-side image compression utility using HTML5 Canvas API.
 * No external dependencies — uses the browser's native JPEG encoder.
 *
 * Usage:
 *   const base64 = await compressImageToBase64(videoElement);
 *   // base64 is a raw base64 string (no data URL prefix)
 */

const MAX_WIDTH = 800;
const MAX_HEIGHT = 600;
const JPEG_QUALITY = 0.80;          // 0–1; 0.80 keeps good quality while staying small
const MAX_BYTES_PER_IMAGE = 1_500_000; // 1.5 MB per image (backend enforces same limit)

/**
 * Capture a frame from a <video> element and return it as a base64 JPEG string.
 *
 * @param {HTMLVideoElement} videoEl  - Live video element from WebRTC stream
 * @param {number} [maxWidth]        - Max output width (default 800)
 * @param {number} [maxHeight]       - Max output height (default 600)
 * @param {number} [quality]         - JPEG quality 0–1 (default 0.80)
 * @returns {Promise<string>}        - Raw base64 string (no "data:image/..." prefix)
 * @throws {Error}                   - If compressed image exceeds size limit
 */
export async function compressImageToBase64(
  videoEl,
  maxWidth = MAX_WIDTH,
  maxHeight = MAX_HEIGHT,
  quality = JPEG_QUALITY
) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  // Preserve aspect ratio
  const vw = videoEl.videoWidth || videoEl.clientWidth;
  const vh = videoEl.videoHeight || videoEl.clientHeight;
  const scale = Math.min(maxWidth / vw, maxHeight / vh, 1);
  canvas.width = Math.round(vw * scale);
  canvas.height = Math.round(vh * scale);

  // Mirror selfie horizontally if needed (front camera is typically mirrored in preview)
  ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

  // Convert to JPEG data URL then strip the prefix
  const dataURL = canvas.toDataURL('image/jpeg', quality);
  const base64 = dataURL.split(',')[1];

  // Guard against size limit
  const rawBytes = Math.ceil((base64.length * 3) / 4); // approximate decoded size
  if (rawBytes > MAX_BYTES_PER_IMAGE) {
    // Try again at lower quality
    const lowerURL = canvas.toDataURL('image/jpeg', 0.60);
    const lowerB64 = lowerURL.split(',')[1];
    const lowerBytes = Math.ceil((lowerB64.length * 3) / 4);
    if (lowerBytes > MAX_BYTES_PER_IMAGE) {
      throw new Error(
        `Compressed image is still too large (${(lowerBytes / 1024 / 1024).toFixed(1)} MB). ` +
        'Please use a device with a lower-resolution camera.'
      );
    }
    return lowerB64;
  }

  return base64;
}

/**
 * Estimate the base64 size in bytes for display purposes.
 * @param {string} base64 - Raw base64 string
 * @returns {number} Approximate decoded byte count
 */
export function estimateBase64Bytes(base64) {
  return Math.ceil((base64.length * 3) / 4);
}
