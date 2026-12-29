export class Dwell {
  candidate = -1
  selected = -1
  private x = 0
  private y = 0
  private since = 0
  clear() {
    this.candidate = this.selected = -1
  }
  update(hit: number, x: number, y: number, now: number) {
    const movement = Math.hypot(x - this.x, y - this.y)
    if (this.candidate >= 0 && movement <= 5) {
      if (now - this.since >= 450) this.selected = this.candidate
    } else if (hit !== this.selected || hit < 0) {
      this.clear()
      this.candidate = hit
      this.since = now
      this.x = x
      this.y = y
    } else {
      this.x = x
      this.y = y
    }
    return this.candidate
  }
}

export function pointerController(signal: AbortSignal, schedule: () => void) {
  const cursor = { x: 0, y: 0 },
    pan = { x: 0, y: 0 },
    dwell = new Dwell()
  let moved = -Infinity,
    active = false
  function leave() {
    active = false
    moved = -Infinity
    dwell.clear()
    schedule()
  }
  function move(e: PointerEvent) {
    if (
      !(e.target instanceof Element) ||
      e.target.closest('header,footer,button,a,select,h1,.copy,dialog,.board,[data-route]')
    )
      return leave()
    active = true
    moved = performance.now()
    cursor.x = (2 * e.clientX) / innerWidth - 1
    cursor.y = 1 - (2 * e.clientY) / innerHeight
    schedule()
  }
  window.addEventListener('pointermove', move, { passive: true, signal })
  document.addEventListener('pointerleave', leave, { signal })
  window.addEventListener('blur', leave, { signal })
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') leave()
    },
    { signal },
  )
  return {
    pan,
    dwell,
    leave,
    read(dt: number, now: number) {
      // Freeze the camera as soon as a candidate is under the pointer. Only
      // actual cursor travel can dismiss it, independent of mesh drift.
      if (dwell.candidate < 0) {
        const live = now - moved < 2800
        const blend = 1 - Math.exp(-dt * 3)
        pan.x += ((live ? cursor.x : 0) - pan.x) * blend
        pan.y += ((live ? cursor.y : 0) - pan.y) * blend
      }
      return active ? cursor : undefined
    },
    inspect(hit: number, now: number) {
      return dwell.update(hit, (cursor.x * innerWidth) / 2, (cursor.y * innerHeight) / 2, now)
    },
  }
}
