import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import PublicLayout from '../../layouts/PublicLayout'
import CyberGlobeCanvas from '../../components/three/CyberGlobeCanvas'
import { globalCameraTarget } from '../../components/three/cameraTarget'

import HeroSection        from '../../components/landing/HeroSection'
import StatsSection       from '../../components/landing/StatsSection'
import HowItWorksSection  from '../../components/landing/HowItWorksSection'
import FeaturesSection    from '../../components/landing/FeaturesSection'
import TestimonialsSection from '../../components/landing/TestimonialsSection'

// Camera waypoints aligned with each page section.
// The globe center sits at world y = -4; camera always looks at [0,-4,0].
const WAYPOINTS = [
  { x: 0,    y: 1.2,  z: 9   },  // Hero   — globe arc peeks from bottom
  { x: 0,    y: -1,   z: 5.2 },  // Stats  — zoom into the network
  { x: 2.8,  y: -2,   z: 5.5 },  // Steps  — orbit to darker side
  { x: -0.5, y: -2.5, z: 4   },  // Split  — close tunnel feel
  { x: 0,    y: 1.2,  z: 9   },  // CTA    — zoom back out, full globe
]

function lerp(a, b, t) { return a + (b - a) * t }

export default function Home() {
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger)

    // Reset camera to hero position on mount
    globalCameraTarget.x = WAYPOINTS[0].x
    globalCameraTarget.y = WAYPOINTS[0].y
    globalCameraTarget.z = WAYPOINTS[0].z

    // Single ScrollTrigger mapped to full page scroll progress.
    // Divides the 0–1 progress into 4 equal segments (one per section transition).
    const st = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: ({ progress }) => {
        const t4 = Math.min(progress * 4, 3.9999) // clamp to [0, 4)
        const i  = Math.floor(t4)                  // waypoint index
        const frac = t4 - i                        // 0..1 within segment

        const from = WAYPOINTS[i]
        const to   = WAYPOINTS[i + 1]

        // Smooth step for nicer easing
        const ease = frac * frac * (3 - 2 * frac)

        globalCameraTarget.x = lerp(from.x, to.x, ease)
        globalCameraTarget.y = lerp(from.y, to.y, ease)
        globalCameraTarget.z = lerp(from.z, to.z, ease)
      },
    })

    return () => {
      st.kill()
      // Reset so other pages' scroll doesn't linger
      ScrollTrigger.clearMatchMedia()
    }
  }, [])

  return (
    <PublicLayout>
      {/* Fixed 3D background — pointer-events:none so it never blocks clicks */}
      <CyberGlobeCanvas />

      {/* Scrollable content — sits above the canvas via z-index from position:relative */}
      <div className="relative" style={{ zIndex: 10 }}>
        <HeroSection />

        {/* Semi-transparent backdrop starts here so the globe shows behind content */}
        <div
          style={{
            background: 'linear-gradient(to bottom, transparent 0%, rgba(8,9,10,0.55) 8%, rgba(8,9,10,0.82) 100%)',
          }}
        >
          <StatsSection />
          <HowItWorksSection />
          <FeaturesSection />
          <TestimonialsSection />
        </div>
      </div>
    </PublicLayout>
  )
}
