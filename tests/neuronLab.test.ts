import { act, fireEvent, screen } from '@testing-library/react'
import {
  PerspectiveCamera,
  type InstancedMesh,
  type ShaderMaterial,
  type BufferGeometry,
  type LineSegments,
} from 'three'
import { expect, it, vi } from 'vitest'
import { sizes } from '../src/visualization/config'
import { createLab } from '../src/visualization/experiment/lab'
import {
  comparisonDraws,
  defaults,
  designs,
  options,
} from '../src/visualization/experiment/options'
import { createActor } from '../src/visualization/network/inference'
import { offsets } from '../src/visualization/network/layout'
import { networkRenderer } from '../src/visualization/network/networkRenderer'
import { spawn } from '../src/visualization/simulation/environment'

it('defaults to both controls and only seeds reproducible comparisons on request', () => {
  expect(options('?neuron=unknown&connections=strong&compare=0')).toEqual({
    design: 'original',
    visibility: 'original',
    frozen: false,
  })
  expect(createLab('?neuron=smoky').random).toBeUndefined()
  const a = createLab('?compare=1&neuron=smoky').random!
  const b = comparisonDraws()
  expect(spawn(a)).toEqual(spawn(b))
  expect(a()).toBe(b())
})

it('swaps cached surfaces on one mesh while preserving signed activity, odds, paths and inspection', () => {
  const actor = createActor(
    sizes.slice(1).map((count, i) => ({
      weights: new Float32Array(count * sizes[i]).fill(-0.2),
      bias: new Float32Array(count).fill(0.1),
    })),
  )
  actor.forward(new Float32Array(sizes[0]).fill(0.5), 0.7)
  const network = networkRenderer(actor, createLab(''))
  const camera = new PerspectiveCamera(60, 1.6)
  const hover = offsets[2] + 18
  const update = () => network.update(camera, 1, 0, actor, hover)
  update()
  const bodies = network.group.children[0] as InstancedMesh<BufferGeometry, ShaderMaterial>
  const lines = network.group.children[1] as LineSegments<BufferGeometry, ShaderMaterial>
  const original = bodies.material
  const powers = bodies.geometry.getAttribute('power')
  const transforms = bodies.instanceMatrix.array.slice()
  const edges = lines.geometry.getAttribute('signal').array.slice()
  const disposal = vi.fn()
  const shapes = new Set<BufferGeometry>()
  const shaders = new Set<ShaderMaterial>()
  for (let i = 0; i < 3; i++)
    for (const key of designs) {
      network.setDesign!(key, 'balanced', defaults[key])
      expect(update()).toBe(hover)
      expect(bodies.geometry.getAttribute('power')).toBe(powers)
      expect(powers.getX(offsets[1])).toBeLessThan(0)
      expect(powers.getX(offsets[2])).toBeGreaterThan(0)
      expect(powers.getY(hover)).toBe(2)
      expect(bodies.instanceMatrix.array).toEqual(transforms)
      expect(lines.geometry.getAttribute('signal').array).toEqual(edges)
      expect(lines.material.uniforms.visibility.value).toBe(1)
      shapes.add(bodies.geometry)
      shaders.add(bodies.material)
      bodies.geometry.addEventListener('dispose', disposal)
      bodies.material.addEventListener('dispose', disposal)
      if (key === 'original') expect(bodies.material).toBe(original)
      else {
        expect(bodies.material.uniforms.odds.value).toBe(actor.values[3])
        expect(bodies.material.uniforms.action.value).toBe(actor.action)
        expect(bodies.material.uniforms.transmission.value).toBe(
          key === 'smoky' || key === 'frosted' ? defaults[key].transmission : 0,
        )
      }
    }
  expect(actor.revision).toBe(1)
  expect(shapes.size).toBe(4)
  expect(shaders.size).toBe(2)
  network.dispose()
  expect(disposal).toHaveBeenCalledTimes(4) // Three extra shapes and one shared shader.
  expect(bodies.material).toBe(original)
})

it('ignores typing and modifiers, keeps edits per surface, resets independently and removes the shortcut', async () => {
  const lab = createLab('?neuron=graphite&connections=emphasized')
  const events = new AbortController()
  const apply = vi.fn()
  const draw = vi.fn()
  const text = document.createElement('input')
  document.body.append(text)
  try {
    act(() => lab.mount(apply, draw, events.signal))
    fireEvent.keyDown(text, { key: 'n' })
    fireEvent.keyDown(window, { key: 'n', ctrlKey: true })
    expect(screen.queryByRole('complementary')).toBeNull()
    fireEvent.keyDown(window, { key: 'n' })
    const design = screen.getByRole('combobox', { name: 'Neuron design' })
    expect(design).toHaveValue('graphite')
    const metal = () => screen.getByRole('slider', { name: /Metalness/ })
    fireEvent.change(metal(), { target: { value: '0.3' } })
    fireEvent.change(design, { target: { value: 'matte' } })
    expect(screen.queryByRole('slider', { name: /Metalness/ })).toBeNull()
    fireEvent.change(design, { target: { value: 'graphite' } })
    expect(metal()).toHaveValue('0.3')
    fireEvent.click(screen.getByRole('button', { name: 'Reset material' }))
    expect(apply).toHaveBeenLastCalledWith('graphite', 'emphasized', defaults.graphite)
    expect(draw).toHaveBeenCalledTimes(4)
    fireEvent.keyDown(design, { key: 'Escape' })
    expect(screen.queryByRole('complementary')).toBeNull()
  } finally {
    await act(async () => {
      events.abort()
      await Promise.resolve()
    })
    text.remove()
  }
  fireEvent.keyDown(window, { key: 'n' })
  expect(screen.queryByRole('complementary')).toBeNull()
})
