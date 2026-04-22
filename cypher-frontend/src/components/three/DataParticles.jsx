import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'

const COUNT = 1800

// Pre-generated positions at module level — deterministic, never re-allocates
const _positions = (() => {
  const arr = new Float32Array(COUNT * 3)
  // Seeded-style deterministic spread using golden ratio
  for (let i = 0; i < COUNT; i++) {
    const r = 6 + ((i * 1.618) % 18)
    const theta = (i / COUNT) * Math.PI * 200
    const phi = Math.acos(1 - (2 * (i + 0.5)) / COUNT)
    arr[i * 3]     = r * Math.sin(phi) * Math.cos(theta)
    arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
    arr[i * 3 + 2] = r * Math.cos(phi)
  }
  return arr
})()

export default function DataParticles() {
  const ref = useRef()
  // useMemo must be called unconditionally — guard is applied to the render output only
  const positions = useMemo(() => _positions, [])

  useFrame(() => {
    if (ref.current) {
      ref.current.rotation.y += 0.0003
      ref.current.rotation.x += 0.0001
    }
  })

  // Skip rendering on mobile to preserve battery and frame rate
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768
  if (isMobile) return null

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#1a3a5c"
        size={0.07}
        transparent
        opacity={0.65}
        sizeAttenuation
      />
    </points>
  )
}
