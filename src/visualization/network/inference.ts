import { sizes } from '../config'

export interface Layer {
  // Row major, one row per destination, including every incoming weight.
  weights: Float32Array
  bias: Float32Array
}

export interface Actor {
  readonly layers: Layer[]
  readonly values: Float32Array[]
  readonly contributions: Float32Array[]
  readonly logits: Float32Array
  action: number
  revision: number
  forward(input: Float32Array, uniform?: number): number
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
  const logits = new Float32Array(sizes[3])
  return {
    logits,
    action: 0,
    revision: 0,
    layers,
    values,
    contributions,
    forward(input, uniform = Math.random()) {
      if (input.length !== sizes[0]) throw new RangeError('Unexpected observation size')
      values[0].set(input)
      for (let l = 0; l < layers.length; l++) {
        const { weights, bias } = layers[l]
        const prev = values[l],
          next = l === 2 ? logits : values[l + 1],
          products = contributions[l]
        let index = 0
        for (let j = 0; j < next.length; j++) {
          let sum = bias[j]
          for (let i = 0; i < prev.length; i++, index++) {
            const product = prev[i] * weights[index]
            sum += product
            products[index] = product
          }
          next[j] = l === 2 ? sum : Math.tanh(sum)
        }
      }
      const output = values[3]
      const peak = Math.max(...logits)
      let total = 0
      for (let i = 0; i < output.length; i++) {
        output[i] = Math.exp(logits[i] - peak)
        total += output[i]
      }
      for (let i = 0; i < output.length; i++) output[i] /= total
      this.revision++
      this.action = sample(output, uniform)
      return this.action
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
    const score = Math.abs(row[i]) * (selected.includes(i) ? 1.14 : 1)
    for (let slot = 0; slot < scratch.length; slot++) {
      const current = scratch[slot]
      if (
        current !== -1 &&
        score <= Math.abs(row[current]) * (selected.includes(current) ? 1.14 : 1)
      )
        continue
      for (let j = scratch.length - 1; j > slot; j--) scratch[j] = scratch[j - 1]
      scratch[slot] = i
      break
    }
  }
  selected.set(scratch)
}

export function sample(probabilities: Float32Array, uniform: number) {
  if (!(uniform >= 0 && uniform < 1)) throw new RangeError('Invalid draw')
  let total = 0
  for (const p of probabilities) total += p
  let cumulative = 0
  for (let i = 0; i < probabilities.length - 1; i++) {
    cumulative += probabilities[i] / total
    if (uniform < cumulative) return i
  }
  return probabilities.length - 1
}
