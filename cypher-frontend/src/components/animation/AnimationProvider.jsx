/* ═══════════════════════════════════════════════════════════
   AnimationProvider — Global animation context
   ═══════════════════════════════════════════════════════════
   Manages the initial page-loader lifecycle so child
   components know when the app has "booted" and content
   can begin animating in.
   ─────────────────────────────────────────────────────────── */

import { createContext, useContext, useState, useCallback } from 'react';

const AnimationContext = createContext({
  loaderDone: false,
  markLoaderDone: () => {},
});

/**
 * useAnimation — consume the global animation state.
 * `loaderDone` flips to true once the PageLoader has finished
 * its exit animation, signalling that content can begin its
 * entrance animations (stagger, scroll-reveal, etc.).
 */
export function useAnimation() {
  return useContext(AnimationContext);
}

/**
 * AnimationProvider — wrap this around your <App /> tree.
 *
 * It doesn't render any visible DOM by itself — it just
 * provides context so PageLoader, ScrollReveal, StaggerChildren
 * etc. can coordinate with each other.
 */
export default function AnimationProvider({ children }) {
  const [loaderDone, setLoaderDone] = useState(false);

  const markLoaderDone = useCallback(() => {
    setLoaderDone(true);
  }, []);

  return (
    <AnimationContext.Provider value={{ loaderDone, markLoaderDone }}>
      {children}
    </AnimationContext.Provider>
  );
}
