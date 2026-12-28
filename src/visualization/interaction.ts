import { Vector3, type PerspectiveCamera } from 'three'
import { clamp, view } from './config'
import { bounds } from './simulation/environment'

export function pointerController() {
  const cursor = { x: 0, y: 0 }
  const pan = { x: 0, y: 0 }
  const point = new Vector3()
  let moved = -Infinity
  let card = false,
    overText = false
  function leave() {
    moved = -Infinity
  }
  function move(e: PointerEvent) {
    const el = e.target
    if (!(el instanceof Element) || el.closest('header,button,select,a,footer')) return leave()
    card = !!el.closest('article')
    overText = !!el.closest('h1,p,.reading>div')
    moved = performance.now()
    cursor.x = (e.clientX / innerWidth) * 2 - 1
    cursor.y = 1 - (e.clientY / innerHeight) * 2
  }
  window.addEventListener('pointermove', move, { passive: true })
  document.addEventListener('pointerleave', leave)
  window.addEventListener('blur', leave)
  return {
    pan,
    read(dt: number) {
      const live = performance.now() - moved < 2800
      const blend = 1 - Math.exp(-dt * 3)
      pan.x += ((live ? cursor.x : 0) - pan.x) * blend
      pan.y += ((live ? cursor.y : 0) - pan.y) * blend
      return live ? cursor : undefined
    },
    get overText() {
      return overText
    },
    get card() {
      return card
    },
    target(camera: PerspectiveCamera, progress: number) {
      if (progress > 0.86) {
        point.set(cursor.x, cursor.y, 0).unproject(camera).sub(camera.position)
        point.multiplyScalar((view.arenaDepth - camera.position.z) / point.z).add(camera.position)
        point.x = clamp(point.x, -bounds.x, bounds.x)
        point.y = clamp(point.y, -bounds.y, bounds.y)
      } else point.set(cursor.x * bounds.x, cursor.y * bounds.y, 0)
      return point
    },
    dispose() {
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
      window.removeEventListener('blur', leave)
    },
  }
}
