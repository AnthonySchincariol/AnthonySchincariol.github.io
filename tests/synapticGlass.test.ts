import { expect, it } from 'vitest'
import { PerspectiveCamera, Vector3, type InstancedMesh } from 'three'
import { RenderBudget, sizes, view } from '../src/visualization/config'
import { fibres } from '../src/visualization/network/fibres'
import { createActor } from '../src/visualization/network/inference'
import { neurons, offsets } from '../src/visualization/network/layout'
import { networkRenderer } from '../src/visualization/network/networkRenderer'

it('shares one 3D bundle and one tip per fibre across stable, distinct neuron orientations', () => {
  const strands = fibres()
  const { geometry } = strands.mesh
  const vertex = geometry.getAttribute('position')
  const ends = geometry.getAttribute('endpoint')
  const tips = []
  for (let i = 0; i < vertex.count; i++) {
    if (vertex.getZ(i) === 1 && vertex.getY(i) === 1)
      tips.push(new Vector3().fromBufferAttribute(ends, i))
  }
  expect(tips).toHaveLength(16)
  expect(tips.every((p) => Math.abs(p.length() - 1) < 1e-6)).toBe(true)
  expect(tips.some((p) => p.z > 0.8)).toBe(true)
  expect(tips.some((p) => p.z < -0.8)).toBe(true)
  const camera = new PerspectiveCamera(60, 1)
  const position = new Vector3(0, 0, -5)
  const spin = (id: number) => {
    strands.start(900, 0)
    strands.add(camera, id, position, view.radius, 0)
    const signal = geometry.getAttribute('signal')
    return [signal.getZ(0), signal.getW(0)]
  }
  const first = spin(1)
  expect(spin(2)).not.toEqual(first)
  expect(spin(1)).toEqual(first)
})

it('culls hidden and distant fibres, fades them in and reserves fine curves for close views', () => {
  const strands = fibres()
  const camera = new PerspectiveCamera(60, 1)
  const { geometry } = strands.mesh
  function draw(z: number) {
    strands.start(900, 0.25)
    strands.add(camera, 0, new Vector3(0, 0, z), view.radius, 1)
    strands.add(camera, 1, new Vector3(100, 0, -2), view.radius, 1)
    strands.finish()
    return geometry.instanceCount
  }
  expect(draw(2)).toBe(0)
  expect(draw(-30)).toBe(0)
  expect(strands.mesh.visible).toBe(false)
  expect(draw(-9)).toBe(1)
  const medium = geometry.drawRange.count
  const detail = geometry.getAttribute('detail')
  expect(detail.getX(0)).toBeGreaterThan(0)
  expect(detail.getX(0)).toBeLessThan(1)
  expect(draw(-2)).toBe(1)
  expect(detail.getX(0)).toBe(1)
  expect(geometry.drawRange.count).toBeGreaterThan(medium)
  expect(geometry.drawRange.start + geometry.drawRange.count).toBe(geometry.index!.count)
})

it('keeps signed activations separate from inspection and aligns fibres to the current decision', () => {
  const actor = createActor(
    sizes.slice(1).map((count, i) => ({
      bias: new Float32Array(count),
      weights: new Float32Array(count * sizes[i]),
    })),
  )
  const index = 71,
    id = offsets[1] + index
  actor.layers[0].weights[index * sizes[0] + 2] = -1
  actor.layers[1].weights[20 * sizes[1] + index] = 0.5
  const input = new Float32Array(sizes[0])
  input[2] = 0.75
  actor.forward(input, 0)
  const network = networkRenderer(actor)
  const camera = new PerspectiveCamera(60, 1)
  camera.position.z = -5
  camera.updateMatrixWorld()
  const bodies = network.group.children[0] as InstancedMesh
  const strands = network.group.children[2] as ReturnType<typeof fibres>['mesh']
  const { geometry } = strands
  const activation = bodies.geometry.getAttribute('power')
  const at = (key: string, i: number) =>
    new Vector3().fromBufferAttribute(geometry.getAttribute(key), i)
  function draw(time: number, phase: number) {
    network.update(camera, time, 1 / 60, actor, id, undefined, phase, 900)
    for (let i = 0; i < geometry.instanceCount; i++) {
      if (at('sphere', i).distanceTo(network.positions[id]) < 1e-5) return i
    }
    throw new Error('Expected a visible fibre bundle')
  }
  const slot = draw(0, 0.35)
  const signal = geometry.getAttribute('signal')
  expect(signal.getX(slot)).toBe(actor.values[1][index])
  expect(signal.getX(slot)).toBeLessThan(0)
  expect(activation.getX(id)).toBe(signal.getX(slot))
  expect(activation.getY(id)).toBe(2)
  expect(activation.getX(offsets[3])).toBe(actor.values[3][0])
  expect(activation.getZ(offsets[3])).toBe(1)
  expect(
    at('incoming', slot).add(network.positions[id]).distanceTo(network.positions[2]),
  ).toBeLessThan(1e-5)
  expect(
    at('outgoing', slot)
      .add(network.positions[id])
      .distanceTo(network.positions[offsets[2] + 20]),
  ).toBeLessThan(1e-5)
  draw(10, 0.35)
  expect(strands.material.uniforms.phase.value).toBe(0.35)
  expect(actor.revision).toBe(1)
  actor.forward(input.fill(0), 0)
  const quiet = draw(11, 1)
  expect(signal.getX(quiet)).toBe(0)
  expect(at('incoming', quiet).length()).toBe(0)
  expect(at('outgoing', quiet).length()).toBe(0)
  expect(strands.material.uniforms.phase.value).toBe(1)
  expect(neurons).toHaveLength(bodies.count)
})

it('bounds pixel storage and lowers it once after sustained slow frames', () => {
  const budget = new RenderBudget()
  expect(budget.ratio(1440, 900, 2)).toBe(view.pixelRatio)
  expect(budget.ratio(3840, 2160, 2) ** 2 * 3840 * 2160).toBeCloseTo(view.maxPixels)
  for (const dt of [0, 0.1, 1 / 60, 0.1, 1 / 60, 0]) expect(budget.observe(dt)).toBe(false)
  expect(budget.ratio(1920, 1080, 1)).toBe(1)
  const changes = Array.from({ length: 100 }, () => budget.observe(1 / 30))
  expect(changes.filter(Boolean)).toHaveLength(1)
  expect(budget.ratio(1920, 1080, 1)).toBeCloseTo(2 / 3)
  expect(budget.ratio(800, 600, 1)).toBe(1)
})
