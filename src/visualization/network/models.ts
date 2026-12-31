import { siteUrl } from '../../links'
import { actions, combat, features, type Environment } from '../simulation/environment'
import { sizes } from '../config'
import { createActor, type Actor } from './inference'

export const algorithms = ['IPPO', 'MAPPO'] as const
export type Algorithm = (typeof algorithms)[number]
export type Pair = [Actor, Actor]
export type Models = { MAPPO: Pair; IPPO?: Pair }
const tensors = sizes.slice(1).flatMap((n, i) => [
  [i * 2 + '.weight', [n, sizes[i]]],
  [i * 2 + '.bias', [n]],
])
const count = sizes.slice(1).reduce<number>((sum, n, i) => sum + n * (sizes[i] + 1), 0)

export async function decodePair(
  algorithm: Algorithm,
  manifest: unknown,
  buffer: ArrayBuffer,
  environment: Environment = combat,
): Promise<Pair> {
  const spec = {
    version: 1,
    algorithm,
    environment,
    actors: ['agent_0', 'agent_1'],
    tensors,
    format: 'float32-le',
    activations: ['tanh', 'tanh', 'softmax'],
    features,
    actions,
  }
  const info = manifest as Record<string, unknown>
  if (
    !info ||
    Object.entries(spec).some(
      ([key, value]) => JSON.stringify(info[key]) !== JSON.stringify(value),
    ) ||
    buffer.byteLength !== 2 * count * 4
  )
    throw new Error('Incompatible actor pair')
  const digest = await crypto.subtle.digest('SHA-256', buffer)
  if (
    Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, '0')).join('') !==
    info.sha256
  )
    throw new Error('Mismatched actor data')
  const values = new Float32Array(buffer)
  if (!values.every(Number.isFinite)) throw new Error('Invalid parameters')
  let offset = 0
  const take = (n: number) => {
    const start = offset
    offset += n
    return values.subarray(start, offset)
  }
  const actor = () =>
    createActor(sizes.slice(1).map((n, i) => ({ weights: take(n * sizes[i]), bias: take(n) })))
  return [actor(), actor()]
}
export async function loadModels(
  signal: AbortSignal,
  environment: Environment = combat,
): Promise<Models> {
  async function load(algorithm: Algorithm) {
    const url = siteUrl('models/' + environment.id + '/' + algorithm.toLowerCase())
    const [json, bin] = await Promise.all([
      fetch(url + '.json', { signal }),
      fetch(url + '.bin', { signal }),
    ])
    if (!json.ok || !bin.ok) throw new Error('Actor download failed')
    return decodePair(algorithm, await json.json(), await bin.arrayBuffer(), environment)
  }
  const [MAPPO, IPPO] = await Promise.all([load('MAPPO'), load('IPPO').catch(() => undefined)])
  return { MAPPO, IPPO }
}
