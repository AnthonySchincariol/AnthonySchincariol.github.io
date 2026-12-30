import type { PerspectiveCamera } from 'three'
import { clamp, smooth, view } from './config'

export function progress(scroll: number, height: number) {
  return clamp(scroll / (Math.max(1, height) * view.travel))
}

// Scroll in viewport heights, xyz, yaw/pitch/roll, vertical FOV, brightness.
// Repeated poses give each section a reversible reading interval.
const poses = [
  [0, 50.1, -5.94, 23.79, 0.94, -0.085, -0.26, 20, 1],
  [0.44, 11, 2, 16, 0.47, 0.1, -0.14, 39, 1],
  [0.74, 0, 0, 3, 0, 0, -0.045, 63, 1],
  [1.07, 0, 0, -8, 0, 0, 0.04, 67, 1],
  ...[view.aboutStart, view.aboutEnd].map((y) => [y, -0.85, 0.15, -14, 0.71, 0.05, 0.12, 60, 0.86]),
  [2.01, 0, 0, -18, 0, 0, 0, 67, 1],
  [2.17, 0, 0, -21.1, 0, -0.025, 0, 73, 1],
  ...[view.demoStart, view.demoEnd].map((y) => [y, 0, 0, -21.55, 0, -0.03, 0, 75, 1]),
  // Clear the second hidden plane on the left before turning back.
  [3.33, -8, -3, -21, -0.86, -0.23, 0.025, 65, 0.65],
  ...view.projects[0].map((y) => [y, -17, -6, -14, -1.43, -0.26, 0.08, 53, 0.21]),
  ...view.projects[1].map((y) => [y, -27, -9, -3, -1.19, -0.28, 0.15, 41, 0.19]),
  ...view.projects[2].map((y) => [y, -40, -10, 13, -0.96, -0.21, 0.19, 33, 0.23]),
  ...[view.contact, view.travel].map((y) => [y, -63, -11, 36, -0.925, -0.135, 0.16, 26, 0.94]),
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
  fraction: number,
  panX = 0,
  panY = 0,
  height = 900,
) {
  const progress = fraction * view.travel
  let i = 0
  while (i < poses.length - 2 && progress > poses[i + 1][0]) i++
  const a = poses[i],
    b = poses[i + 1]
  const dt = b[0] - a[0],
    t = clamp((progress - a[0]) / dt)
  const at = (k: number) =>
    t < 1e-8
      ? a[k]
      : t > 1 - 1e-8
        ? b[k]
        : a[k] +
          (b[k] - a[k]) * t * t * (3 - 2 * t) +
          dt * t * (1 - t) * ((1 - t) * tangent(i, k) - t * tangent(i + 1, k))
  const opening = 1 - clamp(progress / poses[1][0])
  const fit = clamp(1.6 / camera.aspect, 0.94, 2)
  const ending = clamp((progress - view.projects[2][1]) / (view.contact - view.projects[2][1]))
  const demo = clamp(1 - Math.max(0, view.demoStart - progress, progress - view.demoEnd) * 4)
  camera.fov =
    at(7) * (1 + (fit - 1) * (opening + ending) + demo * clamp((800 - height) / 1600, 0, 0.12))
  const parallax = smooth(0, 1, opening)
  const offset = parallax * 1.35 + 0.06 * (1 - demo)
  camera.position.set(at(1) + panX * offset, at(2) + panY * offset, at(3))
  camera.rotation.set(
    -at(5) + panY * parallax * 0.016,
    at(4) + panX * parallax * 0.013,
    at(6),
    'YXZ',
  )
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return at(8)
}

// Measure the existing curve once per click, with the current pointer offset
// and lens. Interpolate scroll coordinates only, so every frame (including an
// interrupted one) still uses exactly the same cameraAt pose as manual scroll.
export function navigationPath(
  camera: PerspectiveCamera,
  from: number,
  to: number,
  pan: { x: number; y: number },
  height: number,
) {
  const sample = camera.clone()
  const position = camera.position.clone()
  const rotation = camera.quaternion.clone()
  let fov = camera.fov
  const boundaries = poses
    .map(([y]) => y)
    .filter((y) => y > Math.min(from, to) && y < Math.max(from, to))
  if (to < from) boundaries.reverse()
  const arcs: { from: number; to: number; start: number; length: number }[] = []
  let total = 0
  let start = from
  for (const end of [...boundaries, to]) {
    let previous = start
    for (let i = 1; i <= 64; i++) {
      const y = start + (end - start) * (i / 64)
      cameraAt(sample, y / view.travel, pan.x, pan.y, height)
      // Weight angular and zoom changes at the scale of one layer spacing.
      const length = Math.hypot(
        position.distanceTo(sample.position),
        rotation.angleTo(sample.quaternion) * view.spacing,
        (((sample.fov - fov) * Math.PI) / 180) * view.spacing,
      )
      // Skip stationary samples, including quaternion roundoff at equal poses.
      if (length > 1e-6) {
        arcs.push({ from: previous, to: y, start: total, length })
        total += length
      }
      position.copy(sample.position)
      rotation.copy(sample.quaternion)
      fov = sample.fov
      previous = y
    }
    start = end
  }
  return (fraction: number) => {
    if (fraction <= 0) return from
    if (fraction >= 1) return to
    const distance = fraction * total
    const arc = arcs.find((a) => a.start + a.length >= distance)
    return arc ? arc.from + (arc.to - arc.from) * ((distance - arc.start) / arc.length) : to
  }
}

export function inspectionCamera(camera: PerspectiveCamera) {
  camera.position.set(-50, 7, 21)
  camera.lookAt(0, 0, -12)
  camera.fov = (2 * Math.atan(Math.max(0.145, 0.29 / camera.aspect)) * 180) / Math.PI
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
