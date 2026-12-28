import { sizes } from '../config'

type Activation = (value: number) => number
export interface Layer {
  // Row major, one row per destination, including every incoming weight.
  weights: Float32Array
  bias: Float32Array
  activation: Activation
}

export interface Actor {
  readonly layers: Layer[]
  readonly values: Float32Array[]
  readonly contributions: Float32Array[]
  forward(input: Float32Array): number
}

export function createActor(layers: Layer[]): Actor {
  if (
    layers.length !== sizes.length - 1 ||
    layers.some(
      ({ weights, bias }, i) =>
        bias.length !== sizes[i + 1] || weights.length !== sizes[i] * sizes[i + 1],
    )
  )
    throw new RangeError('Unexpected actor dimensions')

  const values = sizes.map((size) => new Float32Array(size))
  const contributions = layers.map((layer) => new Float32Array(layer.weights.length))
  return {
    layers,
    values,
    contributions,
    forward(input) {
      if (input.length !== sizes[0]) throw new RangeError('Unexpected observation size')
      values[0].set(input)
      for (let l = 0; l < layers.length; l++) {
        const { weights, bias, activation } = layers[l]
        const prev = values[l],
          next = values[l + 1],
          magnitude = contributions[l]
        let index = 0
        for (let j = 0; j < next.length; j++) {
          let sum = bias[j]
          for (let i = 0; i < prev.length; i++, index++) {
            const product = prev[i] * weights[index]
            sum += product
            magnitude[index] = Math.abs(product)
          }
          next[j] = activation(sum)
        }
      }
      const output = values[3]
      let best = 0
      for (let i = 1; i < output.length; i++) if (output[i] > output[best]) best = i
      return best
    },
  }
}

// Keep the previous indices unless a challenger beats them by at least 14%.
// A short insertion list avoids sorting or allocating per destination.
export function strongest(
  row: Float32Array,
  selected: Int16Array,
  scratch = new Int16Array(selected.length),
) {
  scratch.fill(-1)
  for (let i = 0; i < row.length; i++) {
    const score = row[i] * (selected.includes(i) ? 1.14 : 1)
    for (let slot = 0; slot < scratch.length; slot++) {
      const current = scratch[slot]
      if (current !== -1 && score <= row[current] * (selected.includes(current) ? 1.14 : 1))
        continue
      for (let j = scratch.length - 1; j > slot; j--) scratch[j] = scratch[j - 1]
      scratch[slot] = i
      break
    }
  }
  selected.set(scratch)
}
