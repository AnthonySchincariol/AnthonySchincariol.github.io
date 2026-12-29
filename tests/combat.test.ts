import { readFileSync } from 'node:fs'
import { webcrypto } from 'node:crypto'
import { it, expect, beforeAll, afterAll, vi } from 'vitest'
import {
  decodePair,
  algorithms,
  type Algorithm,
  type Models,
} from '../src/visualization/network/models'
import { createActor, sample } from '../src/visualization/network/inference'
import { observe, spawn, step, type State } from '../src/visualization/simulation/environment'
import { Playback } from '../src/visualization/simulation/playback'
import { neurons } from '../src/visualization/network/layout'

const files = (algorithm: Algorithm) => {
  const base = 'public/models/enemy-movement/' + algorithm.toLowerCase()
  return {
    manifest: JSON.parse(readFileSync(base + '.json', 'utf8')) as Record<string, unknown>,
    buffer: new Uint8Array(readFileSync(base + '.bin')).buffer,
  }
}
async function load(algorithm: Algorithm) {
  const { manifest, buffer } = files(algorithm)
  return decodePair(algorithm, manifest, buffer)
}
let models: Required<Models>
beforeAll(async () => {
  vi.stubGlobal('crypto', webcrypto)
  models = { MAPPO: await load('MAPPO'), IPPO: await load('IPPO') }
})
afterAll(() => vi.unstubAllGlobals())

it('loads four distinct actors, checks all weights, biases and layer counts', () => {
  const actors = Object.values(models).flat()
  expect(new Set(actors.map((a) => a.layers[0].weights[0])).size).toBe(4)
  expect(neurons).toHaveLength(372)
  for (const a of actors) {
    expect(a.values.map((v) => v.length)).toEqual([109, 128, 128, 7])
    expect(a.values.map((_, i) => neurons.filter((n) => n.layer === i).length)).toEqual([
      109, 128, 128, 7,
    ])
    const edges = a.layers.reduce((sum, l) => sum + l.weights.length, 0)
    expect(edges).toBe(31232)
    expect(edges + a.layers.reduce((sum, l) => sum + l.bias.length, 0)).toBe(31495)
    expect(() => a.forward(new Float32Array(107))).toThrow(RangeError)
  }
  expect(() => createActor([])).toThrow(RangeError)
})

it('rejects incompatible metadata, corrupt, truncated and mixed assets', async () => {
  const { buffer, manifest } = files('MAPPO')
  for (const key of Object.keys(manifest)) {
    await expect(decodePair('MAPPO', { ...manifest, [key]: [] }, buffer)).rejects.toThrow()
  }
  for (const data of [
    buffer.slice(0, -4),
    files('IPPO').buffer,
    new ArrayBuffer(buffer.byteLength),
  ]) {
    await expect(decodePair('MAPPO', manifest, data)).rejects.toThrow()
  }
})
interface Reference {
  initial: State
  observation: number[]
  index: number
  actors: Record<
    Algorithm,
    {
      first: number[]
      second: number[]
      logits: number[]
      probs: number[]
      u: number
      action: number
    }
  >
}
interface Episode {
  initial: State
  algorithm: Algorithm | null
  frames: {
    actions: number[]
    draws: number[]
    enemy: number
    after: State
    terminated: boolean
    truncated: boolean
  }[]
}
const records = readFileSync('tests/fixtures/combat.jsonl', 'utf8')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line) as Reference | Episode)

it('reproduces Python observations and all four CPU PyTorch forward passes', () => {
  const max = [0, 0, 0, 0]
  const inputs = records.filter((r) => 'actors' in r)
  expect(inputs).toHaveLength(8)
  for (const r of inputs) {
    const input = observe(r.initial, r.index)
    expect([...input]).toEqual(r.observation)
    for (const algorithm of algorithms) {
      const a = models[algorithm][r.index],
        ref = r.actors[algorithm]
      expect(a.forward(input, ref.u)).toBe(ref.action)
      const layers = [a.values[1], a.values[2], a.logits, a.values[3]]
      ;[ref.first, ref.second, ref.logits, ref.probs].forEach((expected, l) => {
        expect(layers[l].length).toBe(expected.length)
        expected.forEach((v, i) => (max[l] = Math.max(max[l], Math.abs(v - layers[l][i]))))
      })
      a.layers.forEach(({ weights }, l) => {
        const i = weights.length - 1
        expect(a.contributions[l][i]).toBe(Math.fround(a.values[l].at(-1)! * weights[i]))
      })
    }
  }
  console.info('Max absolute error (h1, h2, logits, probabilities)', max)
  expect(Math.max(...max)).toBeLessThan(1e-5)
})

it('replays Python collisions, swaps, facing, heals, alternating hits, movement, terminal priorities and six sampled episodes', () => {
  const seen = new Set<string>()
  let steps = 0,
    draws = 0
  for (const r of records) {
    if (!('frames' in r)) continue
    let state = r.initial
    for (const f of r.frames) {
      if (r.algorithm) {
        const choices = models[r.algorithm].map((a, i) => a.forward(observe(state, i), f.draws[i]))
        expect(choices).toEqual(f.actions)
        draws += 2
      }
      state = step(state, f.actions, f.enemy)
      expect(state).toEqual(f.after)
      expect(['victory', 'defeat'].includes(state.result)).toBe(f.terminated)
      expect(state.result === 'timeout').toBe(f.truncated)
      seen.add(state.result)
      steps++
    }
  }
  console.info('Replayed steps and trained actor draws', steps, draws)
  expect(steps).toBeGreaterThan(300)
  expect(seen).toEqual(new Set(['running', 'victory', 'defeat', 'timeout']))
})

it('samples the normalized CDF including exact boundaries and stable large logits', async () => {
  expect(sample(Float32Array.of(0, 1, 1), 0)).toBe(1)
  expect(sample(Float32Array.of(0, 1, 1), 0.5)).toBe(2)
  const [a] = await load('MAPPO')
  a.layers[2].weights.fill(0)
  a.layers[2].bias.set([9999, 10000, -9999, 0, 0, 0, 0])
  expect(a.forward(new Float32Array(109), 0.1)).toBe(0)
  expect(a.values[3][1]).toBeCloseTo(0.73106)
})

it('bounds catch-up, reuses scenarios and executes both actors independent of selection', async () => {
  const a = new Playback(models, () => 0.33)
  const b = new Playback({ IPPO: await load('IPPO'), MAPPO: await load('MAPPO') }, () => 0.33)
  const initial = a.state
  a.selected = 1
  for (let i = 0; i < 90; i++) {
    a.update(1 / 30)
    b.update(1 / 60)
    b.update(1 / 60)
  }
  expect(a.state.steps).toBe(4)
  expect(a.state).toEqual(b.state)
  a.update(3600)
  expect(a.state.steps).toBe(4)
  a.restart('IPPO')
  expect(a.actor).toBe(models.IPPO[1])
  expect(a.state).toEqual(initial)
  expect(a.pair[0].values[0]).toEqual(observe(initial, 0))
  expect(a.actor.values[0]).toEqual(observe(initial, 1))
})

it('restricts manual targeting to legal steps and preserves autonomous attacks', () => {
  const s = spawn(() => 0)
  expect(s.agents.map((a) => a.x)).toEqual([0, 1])
  s.enemy = { x: 5, y: 5, hp: 20 }
  expect(step(s, [4, 4], 0, { x: 11, y: 11 }).enemy).toMatchObject({ x: 6, y: 6 })
  expect(step(s, [4, 4], 0).enemy).toMatchObject({ x: 4, y: 4 })
  s.enemy = { x: 2, y: 1, hp: 20 }
  expect(step(s, [4, 4], 0, { x: 11, y: 11 })).toEqual(step(s, [4, 4], 0))
})
