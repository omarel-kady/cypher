/* ═══════════════════════════════════════════════════════════
   PageLoader — Full-screen initial loading overlay
   ═══════════════════════════════════════════════════════════
   Displays a branded Cypher shield animation while the app
   hydrates, then smoothly fades out.  Only shows on the
   very first mount — route changes use the existing
   AnimatePresence page transitions in the layouts.
   ─────────────────────────────────────────────────────────── */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield } from 'lucide-react';
import { useAnimation } from './AnimationProvider';
import GradientText from './GradientText';

/** Minimum time the loader stays visible (ms).
 *  Keeps the entrance feeling intentional, not a flash. */
const MIN_DISPLAY_MS = 1200;

export default function PageLoader() {
  const [visible, setVisible] = useState(true);
  const { markLoaderDone } = useAnimation();

  useEffect(() => {
    /* Wait for the DOM to be ready AND a minimum display time. */
    const timer = setTimeout(() => {
      setVisible(false);
    }, MIN_DISPLAY_MS);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence
      onExitComplete={() => {
        /* Once the fade-out finishes, tell the rest of the app
           that content animations can begin. */
        markLoaderDone();
      }}
    >
      {visible && (
        <motion.div
          key="page-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--bg, #08090a)',
            /* Prevent interaction while loader is active */
            pointerEvents: 'all',
          }}
        >
          {/* ── Animated logo orb ── */}
          <div style={{ position: 'relative', width: '50vmin', height: '50vmin', maxWidth: 450, maxHeight: 450 }}>

            {/* Outer rotating gradient ring */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, ease: 'linear', repeat: Infinity }}
              style={{
                position: 'absolute',
                inset: -12,
                borderRadius: '50%',
                background:
                  'conic-gradient(from 0deg, #5e6ad2, #7170ff, #a78bfa, #ec4899, #5e6ad2)',
                filter: 'blur(12px)',
                opacity: 0.55,
              }}
            />

            {/* Dark inner circle (masks the ring) */}
            <div
              style={{
                position: 'absolute',
                inset: 4,
                borderRadius: '50%',
                background: 'var(--bg, #08090a)',
                zIndex: 1,
              }}
            />

            {/* Pulsing shield icon */}
            <motion.div
              animate={{ scale: [0.85, 1, 0.85] }}
              transition={{
                duration: 1.6,
                ease: 'easeInOut',
                repeat: Infinity,
              }}
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 2,
              }}
            >
              <div
                style={{
                  width: '120%',
                  height: '120%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <img src="/cypher-logo.png" alt="Cypher Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </div>
            </motion.div>
          </div>

          {/* ── Brand text below orb ── */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            style={{
              position: 'absolute',
              bottom: '15%',
            }}
          >
            <GradientText
                colors={["#5227FF", "#FF9FFC", "#B497CF"]}
                animationSpeed={4}
                style={{
                  fontSize: 'clamp(28px, 6vw, 48px)',
                  fontWeight: 900,
                  letterSpacing: '0.24em',
                  textTransform: 'uppercase',
                  fontFamily: "'Inter', system-ui, sans-serif",
                }}
            >
              CYPHER
            </GradientText>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
