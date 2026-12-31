export const sizes = [109, 128, 128, 7] as const
export const view = {
  background: '#07090c',
  signal: '#53e5ed',
  silver: '#c0cfdf',
  keyLight: [-0.4, 0.8, 0.45],
  spacing: 10,
  radius: 0.227,
  drift: 0.024,
  incoming: 3,
  pixelRatio: 1.6,
  maxPixels: 2304 * 1440,
  reducedPixels: 1280 * 720,
  // Stable reading spans in viewport heights, also used for native anchors.
  aboutStart: 1.3,
  aboutEnd: 1.78,
  demoStart: 2.33,
  demoEnd: 3.08,
  projects: [
    [3.64, 4.29],
    [4.67, 5.32],
    [5.7, 6.35],
  ],
  contact: 7.04,
  travel: 7.44,
}
export function clamp(value: number, low = 0, high = 1) {
  return Math.min(high, Math.max(low, value))
}
export function smooth(from: number, to: number, value: number) {
  const t = clamp((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}

// Bound the multisampled drawing buffer, including on high-DPI displays.
// A sustained run below 40 fps lowers the budget once for this scene. Isolated
// stalls, pausing and switching tabs shouldn't cause resolution changes.
export class RenderBudget {
  private slowFrames = 0
  private pixels: number = view.maxPixels

  ratio(width: number, height: number, dpr: number) {
    return Math.min(dpr, view.pixelRatio, Math.sqrt(this.pixels / (width * height)))
  }

  observe(dt: number) {
    if (this.pixels === view.reducedPixels) return false
    this.slowFrames = dt > 0.025 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1)
    if (this.slowFrames < 24) return false
    this.pixels = view.reducedPixels
    return true
  }
}
