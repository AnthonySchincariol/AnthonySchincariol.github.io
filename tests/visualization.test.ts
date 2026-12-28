import { expect, it } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { demonstrationPolicy } from '../src/visualization/network/demonstrationPolicy'
import { createActor, strongest } from '../src/visualization/network/inference'
import { bounds, Environment } from '../src/visualization/simulation/environment'
import { neurons } from '../src/visualization/network/layout'
import { cameraAt, progress } from '../src/visualization/camera'
import { directions, view } from '../src/visualization/config'

it('matches all four planes, dense connections and biases', () => {
  const actor = demonstrationPolicy()
  expect(actor.values.map((v) => v.length)).toEqual([107, 128, 128, 8])
  expect(actor.values.map((_, i) => neurons.filter((n) => n.layer === i).length)).toEqual([
    107, 128, 128, 8,
  ])
  expect(neurons).toHaveLength(371)
  const edges = actor.layers.reduce((n, l) => n + l.weights.length, 0)
  expect(edges).toBe(31104)
  expect(edges + actor.layers.reduce((n, l) => n + l.bias.length, 0)).toBe(31368)
  for (const layer of actor.layers) expect(layer.weights.every((w) => w !== 0)).toBe(true)
  expect(() => createActor([])).toThrow(RangeError)
  expect(() => actor.forward(new Float32Array(106))).toThrow(RangeError)
})

it('exposes deterministic intermediate values and absolute weighted contributions', () => {
  const input = Float32Array.from({ length: 107 }, (_, i) => Math.cos(i))
  const a = demonstrationPolicy(),
    b = demonstrationPolicy()
  const action = a.forward(input)
  a.forward(new Float32Array(107))
  expect(a.forward(input)).toBe(action)
  expect(b.forward(input)).toBe(action)
  expect(a.values).toEqual(b.values)
  const output = a.values[3]
  expect(output.every((value) => value > 0 && value < 1)).toBe(true)
  expect(output[action]).toBe(Math.max(...output))
  for (const [l, layer] of a.layers.entries()) {
    const last = layer.weights.length - 1
    expect(a.contributions[l][last]).toBeCloseTo(
      Math.abs(a.values[l].at(-1)! * layer.weights[last]),
    )
  }
})

it('uses supplied biases and activation and breaks exact ties by index', () => {
  const actor = demonstrationPolicy()
  const last = actor.layers[2]
  last.weights.fill(0)
  last.bias.set([0, 1, 2, 3, 3, 1, 0, -1])
  last.activation = (x) => x * 2
  expect(actor.forward(new Float32Array(107))).toBe(3)
  expect(actor.values[3][3]).toBe(6)
})

it('ranks incoming paths with hysteresis without modifying contributions', () => {
  const selected = new Int16Array(3).fill(-1)
  const row = new Float32Array([0.3, 0.8, 0.1, 0.9, 0.4])
  strongest(row, selected)
  expect([...selected]).toEqual([3, 1, 4])
  row[0] = 0.42
  strongest(row, selected)
  expect([...selected]).toEqual([3, 1, 4])
  row[0] = 0.55
  strongest(row, selected)
  expect([...selected]).toEqual([3, 1, 0])
  expect(row[0]).toBeCloseTo(0.55)
})

it('observes a target and selects the aligned compass direction for all eight bearings', () => {
  const env = new Environment(demonstrationPolicy())
  for (const agent of env.agents) Object.assign(agent, { x: 7, y: 4 })
  Object.assign(env.agents[0], { x: 0, y: 0, vx: 0, vy: 0 })
  for (const [index, dir] of directions.entries()) {
    const target = { x: dir.x * 3, y: dir.y * 3 }
    Object.assign(env.target, target)
    env.update(1 / 60, target)
    expect(env.observation).toHaveLength(107)
    expect(env.observation.every(Number.isFinite)).toBe(true)
    expect(env.action).toBe(index)
  }
})

it('actually steers by actor output, independent of the target', () => {
  const world = new Environment(demonstrationPolicy())
  world.actor.layers[2].bias[4] = 100
  world.agents[0].vx = 0
  world.update(1 / 60, { x: 5, y: 1 })
  expect(world.agents[0].vx).toBeLessThan(0)
})

it('keeps the same fixed steps, bounds catch-up and stays inside the field', () => {
  const a = new Environment(demonstrationPolicy()),
    b = new Environment(demonstrationPolicy())
  for (let i = 0; i < 90; i++) {
    a.update(1 / 30)
    b.update(1 / 60)
    b.update(1 / 60)
  }
  expect(a.agents).toEqual(b.agents)
  a.update(3600)
  expect(a.time - b.time).toBeLessThanOrEqual(0.101)
  for (let i = 0; i < 600; i++) a.update(1 / 30, bounds, true)
  for (const agent of a.agents) {
    expect(Math.abs(agent.x)).toBeLessThanOrEqual(bounds.x)
    expect(Math.abs(agent.y)).toBeLessThanOrEqual(bounds.y)
    expect(Math.hypot(agent.vx, agent.vy)).toBeLessThanOrEqual(3.0001)
  }
})

it('clamps scroll, reverses exactly and holds the reading pose', () => {
  const camera = new PerspectiveCamera(40, 1.6)
  expect(progress(-10, 900)).toBe(0)
  expect(progress(100000, 900)).toBe(1)
  expect(progress(view.travel * 450, 900)).toBe(0.5)
  cameraAt(camera, 0.5)
  const pose = camera.matrixWorld.clone()
  cameraAt(camera, 0.99)
  expect(camera.matrixWorld.equals(pose)).toBe(false)
  for (const y of [view.aboutEnd, 2, view.aboutStart]) {
    cameraAt(camera, progress(y * 900, 900))
    expect(camera.matrixWorld.equals(pose)).toBe(true)
  }
})

it('keeps the flight clear of every sphere including parallax, drift and expansion', () => {
  const camera = new PerspectiveCamera(40, 1.6)
  const point = new Vector3()
  let gap = Infinity
  for (let frame = 0; frame <= 600; frame++) {
    for (const x of [-1, 0, 1])
      for (const y of [-1, 0, 1]) {
        cameraAt(camera, frame / 600, x, y)
        for (const neuron of neurons) {
          if (Math.abs(neuron.z - camera.position.z) > 2) continue
          point.set(neuron.x, neuron.y, neuron.z)
          gap = Math.min(
            gap,
            camera.position.distanceTo(point) - 1.35 * neuron.radius - Math.sqrt(3) * view.drift,
          )
        }
      }
  }
  expect(gap).toBeGreaterThan(0.1)
})
