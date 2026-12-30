export class Dwell {
  candidate = -1
  selected = -1
  private since = 0

  clear() {
    this.candidate = this.selected = -1
  }

  update(hit: number, now: number) {
    if (hit !== this.candidate) {
      this.candidate = hit
      this.selected = -1
      this.since = now
    } else if (now - this.since >= 125) {
      this.selected = hit
    }
  }
}

export function pointerController(signal: AbortSignal, schedule: () => void) {
  const cursor = { x: 0, y: 0 },
    pan = { x: 0, y: 0 },
    dwell = new Dwell()
  let inside = false,
    inspectable = false

  function dismiss() {
    inspectable = false
    dwell.clear()
    schedule()
  }
  function leave() {
    inside = false
    dismiss()
  }
  function move(e: PointerEvent) {
    inside = true
    cursor.x = (2 * e.clientX) / innerWidth - 1
    cursor.y = 1 - (2 * e.clientY) / innerHeight
    inspectable =
      e.target instanceof Element &&
      !e.target.closest('header,footer,button,a,select,input,h1,.copy,dialog,.board,[data-route]')
    if (!inspectable) dwell.clear()
    schedule()
  }
  window.addEventListener('pointermove', move, { passive: true, signal })
  document.addEventListener('pointerleave', leave, { signal })
  window.addEventListener('blur', leave, { signal })
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') dismiss()
    },
    { signal },
  )
  return {
    dwell,
    dismiss,
    get cursor() {
      return inspectable ? cursor : undefined
    },
    follow(dt: number) {
      const blend = 1 - Math.exp(-dt * (inside ? 4.2 : 3))
      pan.x += ((inside ? cursor.x : 0) - pan.x) * blend
      pan.y += ((inside ? cursor.y : 0) - pan.y) * blend
      return pan
    },
  }
}
