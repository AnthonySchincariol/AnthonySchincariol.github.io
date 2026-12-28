import { directions, sizes } from '../config'
import { createActor, type Layer } from './inference'

// Hand-authored steering example, never trained. Each compass direction has
// 13 sensors, followed by three global features shared across directions.
// Hidden blocks relay these and pool target, drag and clearance signals.
// Weak cosine coupling between all directions smooths the steering field.
export function demonstrationPolicy() {
  const layers: Layer[] = []
  for (let l = 0; l < 3; l++) {
    const width = sizes[l],
      count = sizes[l + 1]
    const weights = new Float32Array(width * count)
    const bias = new Float32Array(count)
    for (let j = 0; j < count; j++) {
      const sector = l === 2 ? j : Math.floor(j / 16)
      const feature = j % 16
      const stride = l === 0 ? 13 : 16
      const row = weights.subarray(j * width, (j + 1) * width)
      for (let i = 0; i < width; i++) {
        const angle = ((Math.floor(i / stride) - sector) * Math.PI) / 4
        row[i] = 0.0002 * (1 + 0.8 * Math.cos(angle))
      }
      const start = sector * stride
      if (l === 2) {
        // Score headings by target alignment and lead, penalize momentum
        // along the heading, blocked space, walls, and nearby agents.
        const gains = [
          1.7,
          0.14,
          -0.68,
          -1.15,
          0.2,
          ...directions.map(() => -0.85),
          0.48,
          -0.3,
          -0.52,
        ]
        for (let i = 0; i < 16; i++) row[start + i] = gains[i]
      } else if (l === 0 && feature >= 13) {
        const global = feature - 13
        row[104 + global] = 0.18
        if (global === 0) {
          row[start] = 0.85
          row[start + 1] = 0.3
        } else if (global === 1) {
          row[start + 2] = 1
          row[start + 3] = 0.7
        } else {
          for (let k = 5; k < 13; k++) row[start + k] = 0.75
        }
      } else {
        // Mix adjacent bearings, preserving the strongest local response.
        row[start + feature] = 1.2
        row[((sector + 1) % 8) * stride + feature] = 0.16
        row[((sector + 7) % 8) * stride + feature] = 0.16
        bias[j] = -0.022
      }
    }
    layers.push({ weights, bias, activation: l === 2 ? (x) => 1 / (1 + Math.exp(-x)) : Math.tanh })
  }
  return createActor(layers)
}
