import { Canvas } from '@react-three/fiber'
import CyberEarth from './CyberEarth'
import DataParticles from './DataParticles'
import SceneCamera from './SceneCamera'

export default function CyberGlobeCanvas() {
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.5) : 1

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1,
        pointerEvents: 'none',
        // CSS fallback gradient — visible when WebGL fails to load
        background: 'radial-gradient(ellipse at 50% 110%, #0d2137 0%, #0B0F19 55%, #08090a 100%)',
      }}
    >
      <Canvas
        camera={{ position: [0, 1.2, 9], fov: 55 }}
        gl={{
          alpha: true,          // transparent canvas background — CSS gradient shows through
          antialias: true,
          powerPreference: 'high-performance',
        }}
        dpr={dpr}
        style={{ width: '100%', height: '100%' }}
      >
        <SceneCamera />
        <CyberEarth />
        <DataParticles />
      </Canvas>
    </div>
  )
}
