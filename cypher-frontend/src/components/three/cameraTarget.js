// Global mutable object — GSAP writes here, R3F useFrame reads here.
// Keeping this outside the React tree avoids stale closures and re-render overhead.
export const globalCameraTarget = { x: 0, y: 1.2, z: 9 }

// Globe center in world space (must stay in sync with CyberEarth position prop)
export const GLOBE_CENTER = [0, -4, 0]
