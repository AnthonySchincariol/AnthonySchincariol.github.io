import { sizes, view } from '../config'

// Four north-up sensor tiles, with the scalar strip above them. The centre
// seam leaves a clear camera path even at maximum drift and expansion.
export const neurons = sizes.flatMap((count, layer) =>
  Array.from({ length: count }, (_, index) => {
    const cell = index - 9
    let x = (Math.floor(index / 16) - 3.5) * 1.28
    let y = (7.5 - (index % 16)) * 0.71
    if (layer === 0) {
      x = cell < 0 ? (index - 4) * 1.1 : (Math.floor(cell / 25) % 2 ? 0.68 : -4.68) + (cell % 5)
      y = cell < 0 ? 5.55 : (cell < 50 ? 4.5 : -0.61) - Math.floor((cell % 25) / 5) * 0.97
    } else if (layer === 3) {
      x = 0
      y = (3 - index) * 1.36
    }
    return {
      layer,
      index,
      x,
      y,
      z: -view.spacing * layer,
      radius: layer === 3 ? 0.49 : view.radius,
    }
  }),
)
export const offsets = sizes.map((_, l) => sizes.slice(0, l).reduce<number>((n, x) => n + x, 0))
