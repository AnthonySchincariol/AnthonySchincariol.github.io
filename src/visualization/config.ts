export const sizes = [107, 128, 128, 8] as const
export const view = {
  background: '#070a0e',
  signal: '#4de4f2',
  silver: '#b7c8da',
  keyLight: [-0.4, 0.8, 0.45],
  spacing: 10,
  radius: 0.227,
  drift: 0.031,
  incoming: 3,
  activation: 1.15,
  pixelRatio: 1.6,
  // Distances in viewport heights, relative to the top of the homepage.
  travel: 4,
  aboutStart: 1.63,
  aboutEnd: 2.54,
  arenaDepth: -55,
  speed: 1,
}

export function clamp(value: number, low = 0, high = 1) {
  return Math.min(high, Math.max(low, value))
}

export function smooth(from: number, to: number, value: number) {
  const t = clamp((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}

export const directions = Array.from({ length: sizes[3] }, (_, i) => ({
  x: Math.cos((i * Math.PI) / 4),
  y: Math.sin((i * Math.PI) / 4),
}))
