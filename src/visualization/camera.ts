import type { PerspectiveCamera } from 'three'
import { clamp, view } from './config'

export function progress(scroll: number, height: number) {
  return clamp(scroll / (Math.max(1, height) * view.travel))
}

// Position, angles in radians and vertical field of view in degrees. The two
// identical poses are the reading hold. The lens widens on the way inside.
const poses = [
  // t     x      y      z     yaw  pitch  roll  fov
  [0, 50.1, -5.94, 23.79, 0.94, -0.085, -0.26, 20],
  [0.14, 11, 2, 16, 0.47, 0.1, -0.14, 39],
  [0.235, 0, 0, 3, 0, 0, -0.045, 63],
  [0.34, 0, 0, -8, 0, 0, 0.04, 67],
  [view.aboutStart / view.travel, -0.85, 0.15, -14, 0.71, 0.05, 0.12, 60],
  [view.aboutEnd / view.travel, -0.85, 0.15, -14, 0.71, 0.05, 0.12, 60],
  [0.715, 0, 0, -18, 0, 0, 0, 67],
  [0.815, 0, 0, -24, 0, 0, 0, 54],
  [0.9, 0, 0, -30, 0, 0, 0, 38],
  [1, 0, 0, -35.5, 0, 0, 0, 35],
]

// Shape-preserving cubic interpolation. Flatten only at extrema so that
// passing through a plane does not stop the camera or overshoot the gap.
function tangent(i: number, k: number) {
  const a = poses[i - 1],
    b = poses[i],
    c = poses[i + 1]
  if (!a || !c) return 0
  const left = (b[k] - a[k]) / (b[0] - a[0]),
    right = (c[k] - b[k]) / (c[0] - b[0])
  return left * right <= 0 ? 0 : (2 * left * right) / (left + right)
}

export function cameraAt(
  camera: PerspectiveCamera,
  progress: number,
  panX = 0,
  panY = 0,
  height = 900,
) {
  let i = 0
  while (i < poses.length - 2 && progress > poses[i + 1][0]) i++
  const a = poses[i],
    b = poses[i + 1]
  const dt = b[0] - a[0],
    t = clamp((progress - a[0]) / dt)
  const at = (k: number) =>
    a[k] +
    (b[k] - a[k]) * t * t * (3 - 2 * t) +
    dt * t * (1 - t) * ((1 - t) * tangent(i, k) - t * tangent(i + 1, k))
  const opening = 1 - clamp(progress / poses[1][0])
  const arena = clamp((progress - 0.82) / 0.18)
  const outputs = clamp((progress - 0.715) / 0.1) * (1 - arena)
  const fit = clamp(1.6 / camera.aspect, 0.95, 2)
  // Reserve room above and below the field for navigation and the guide.
  const clearance = clamp(1 + (900 - height) / 1600, 1, 1.25)
  camera.fov =
    at(7) *
    (1 +
      (fit - 1) * opening +
      Math.max(fit - 1, 0) * outputs +
      (Math.max(fit, clearance) - 1) * arena)
  const offset = opening * 1.35 + 0.085 * (1 - arena)
  camera.position.set(at(1) + panX * offset, at(2) + panY * offset, at(3))
  camera.rotation.set(-at(5) + panY * opening * 0.016, at(4) + panX * opening * 0.013, at(6), 'YXZ')
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
