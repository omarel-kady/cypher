import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GLOBE_CENTER } from './cameraTarget'

const RADIUS = 2.8

// Fibonacci sphere — evenly distributes N points on a sphere surface
function fibonacciSphere(count, radius) {
  const pts = []
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = golden * i
    pts.push([r * Math.cos(theta) * radius, y * radius, r * Math.sin(theta) * radius])
  }
  return pts
}

function DataNodes({ count }) {
  const positions = useMemo(() => fibonacciSphere(count, RADIUS + 0.06), [count])
  const nodeGeo = useMemo(() => new THREE.SphereGeometry(0.028, 4, 4), [])
  const nodeMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#00F0FF' }),
    []
  )
  return (
    <>
      {positions.map((pos, i) => (
        <mesh key={i} position={pos} geometry={nodeGeo} material={nodeMat} />
      ))}
    </>
  )
}

// Pre-generated at module level so Math.random() never fires during render
const MAX_BEAMS = 14
const _beamData = Array.from({ length: MAX_BEAMS }, (_, i) => {
  const theta = (i / MAX_BEAMS) * Math.PI * 2
  const phi   = (i * 1.618 % 1) * Math.PI   // deterministic spread
  return {
    pos: [
      RADIUS * 0.6 * Math.sin(phi) * Math.cos(theta),
      RADIUS * 0.6 * Math.cos(phi),
      RADIUS * 0.6 * Math.sin(phi) * Math.sin(theta),
    ],
    rot: [phi * 0.5, theta, phi],
    len: 0.8 + (i % 5) * 0.24,
    color: i % 3 === 0 ? '#4F46E5' : '#00F0FF',
    opacity: 0.1 + (i % 4) * 0.05,
  }
})

function LightBeams({ count }) {
  const beams = _beamData.slice(0, count)

  return (
    <>
      {beams.map((b, i) => (
        <mesh key={i} position={b.pos} rotation={b.rot}>
          <cylinderGeometry args={[0.008, 0.008, b.len, 4]} />
          <meshBasicMaterial color={b.color} transparent opacity={b.opacity} />
        </mesh>
      ))}
    </>
  )
}

export default function CyberEarth() {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768
  const segs = isMobile ? 32 : 64
  const nodeCount = isMobile ? 30 : 80
  const beamCount = isMobile ? 0 : 14

  const groupRef  = useRef()
  const shieldRef = useRef()

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (groupRef.current)  groupRef.current.rotation.y += 0.0007
    if (shieldRef.current) {
      shieldRef.current.material.opacity = Math.sin(t * 0.9) * 0.04 + 0.07
    }
  })

  return (
    <group position={GLOBE_CENTER}>
      {/* Slow-spinning inner group */}
      <group ref={groupRef}>
        {/* Dark base sphere */}
        <mesh>
          <sphereGeometry args={[RADIUS, segs, segs]} />
          <meshBasicMaterial color="#030c1a" />
        </mesh>

        {/* Cyan wireframe overlay */}
        <mesh>
          <sphereGeometry args={[RADIUS + 0.012, segs, segs]} />
          <meshBasicMaterial color="#00C8E0" wireframe transparent opacity={0.14} />
        </mesh>

        {/* Indigo secondary wireframe (coarser) */}
        <mesh>
          <sphereGeometry args={[RADIUS + 0.02, segs / 2, segs / 4]} />
          <meshBasicMaterial color="#4F46E5" wireframe transparent opacity={0.07} />
        </mesh>

        <DataNodes count={nodeCount} />
        {beamCount > 0 && <LightBeams count={beamCount} />}
      </group>

      {/* Energy shield — pulses independently */}
      <mesh ref={shieldRef}>
        <sphereGeometry args={[RADIUS * 1.13, segs / 2, segs / 2]} />
        <meshBasicMaterial
          color="#00F0FF"
          transparent
          opacity={0.07}
          side={THREE.FrontSide}
        />
      </mesh>

      {/* Shield outer ring wireframe */}
      <mesh>
        <sphereGeometry args={[RADIUS * 1.13, 18, 9]} />
        <meshBasicMaterial color="#4F46E5" wireframe transparent opacity={0.06} />
      </mesh>

      {/* Atmospheric glow ring at equator */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[RADIUS * 1.05, 0.04, 8, 80]} />
        <meshBasicMaterial color="#00F0FF" transparent opacity={0.18} />
      </mesh>
    </group>
  )
}
