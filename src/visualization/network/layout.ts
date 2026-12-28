import { sizes, view } from '../config'

export const neurons = sizes.flatMap((count, layer) =>
  Array.from({ length: count }, (_, index) => {
    const output = layer === 3
    const rows = [14, 16, 16, 2][layer]
    const col = Math.floor(index / rows)
    const row = index % rows
    const partial = layer === 0 && col === 7
    return {
      layer,
      index,
      x: (col - (output ? 1.5 : 3.5)) * (output ? 2.6 : 1.28),
      y: ((rows - 1) / 2 - row - (partial ? 2.5 : 0)) * [0.8, 0.71, 0.71, 2.5][layer],
      z: -view.spacing * layer,
      radius: view.radius * (output ? 2.65 : 1),
    }
  }),
)
export const offsets = sizes.map((_, l) => sizes.slice(0, l).reduce<number>((n, x) => n + x, 0))
