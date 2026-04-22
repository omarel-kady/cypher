/* ═══════════════════════════════════════════════════════════
   SkeletonImage — Shimmer skeleton while image loads
   ═══════════════════════════════════════════════════════════
   Wraps an <img> with a CSS shimmer placeholder.
   Once the image fires `onLoad`, the shimmer disappears
   and the image fades in smoothly.

   Props:
     src           — image source URL
     alt           — alt text
     className     — forwarded to outer wrapper
     style         — forwarded to outer wrapper
     aspectRatio   — CSS aspect-ratio value           (default: '16 / 9')
     borderRadius  — border-radius for the container  (default: 12)
     imgClassName  — className for the <img>
     imgStyle      — style for the <img>
   ─────────────────────────────────────────────────────────── */

import { useState } from 'react';

export default function SkeletonImage({
  src,
  alt = '',
  className = '',
  style = {},
  aspectRatio = '16 / 9',
  borderRadius = 12,
  imgClassName = '',
  imgStyle = {},
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className={`skeleton-image-wrapper ${className}`}
      style={{
        position: 'relative',
        overflow: 'hidden',
        aspectRatio,
        borderRadius,
        background: loaded ? 'transparent' : 'var(--surface, #191a1b)',
        ...style,
      }}
    >
      {/* Shimmer overlay — hidden once image loads */}
      {!loaded && (
        <div
          className="skeleton-shimmer"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
          }}
        />
      )}

      {/* Actual image — fades in on load */}
      <img
        src={src}
        alt={alt}
        className={imgClassName}
        onLoad={() => setLoaded(true)}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: 'inherit',
          opacity: loaded ? 1 : 0,
          transition: 'opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
          ...imgStyle,
        }}
      />
    </div>
  );
}
