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
  // Stable reading spans in viewport heights, also used for native anchors.
  aboutStart: 1.3,
  aboutEnd: 2.1,
  demoStart: 2.9,
  demoEnd: 3.72,
  projects: [
    [4.28, 5.06],
    [5.48, 6.26],
    [6.68, 7.46],
  ],
  contact: 8.15,
  travel: 8.55,
}
export function clamp(value: number, low = 0, high = 1) {
  return Math.min(high, Math.max(low, value))
}
export function smooth(from: number, to: number, value: number) {
  const t = clamp((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}
