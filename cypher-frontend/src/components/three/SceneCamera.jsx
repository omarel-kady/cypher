import { useFrame } from '@react-three/fiber'
import { globalCameraTarget, GLOBE_CENTER } from './cameraTarget'

// Reads globalCameraTarget each frame and lerps the R3F camera toward it.
// This runs inside the Canvas, so no prop-drilling across React roots is needed.
export default function SceneCamera() {
  useFrame(({ camera }) => {
    camera.position.x += (globalCameraTarget.x - camera.position.x) * 0.04
    camera.position.y += (globalCameraTarget.y - camera.position.y) * 0.04
    camera.position.z += (globalCameraTarget.z - camera.position.z) * 0.04
    camera.lookAt(...GLOBE_CENTER)
  })
  return null
}
