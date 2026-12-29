import { expect, it } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { strongest } from '../src/visualization/network/inference'
import { neurons } from '../src/visualization/network/layout'
import { cameraAt, progress } from '../src/visualization/camera'
import { view } from '../src/visualization/config'
import { Dwell } from '../src/visualization/interaction'

it('waits for a steady hover and keeps it independent of drift and idle time', () => {
  const dwell = new Dwell()
  dwell.update(0, 50, 50, 0)
  dwell.update(1, 60, 50, 200)
  dwell.update(1, 65, 50, 649)
  expect(dwell.selected).toBe(-1)
  dwell.update(-1, 64, 50, 650)
  expect(dwell.selected).toBe(1)
  dwell.update(-1, 60, 50, 5000)
  expect(dwell.selected).toBe(1)
  dwell.update(-1, 70, 50, 5100)
  expect(dwell.selected).toBe(-1)
})

it('ranks incoming paths with hysteresis without modifying contributions', () => {
  const selected = new Int16Array(3).fill(-1)
  const row = new Float32Array([0.3, -0.8, 0.1, 0.9, 0.4])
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

it('clamps scroll, reverses exactly and holds the reading pose', () => {
  const camera = new PerspectiveCamera(40, 1.6)
  expect(progress(-10, 900)).toBe(0)
  expect(progress(100000, 900)).toBe(1)
  expect(progress(view.travel * 450, 900)).toBe(0.5)

  for (const [a, b] of [
    [view.aboutStart, view.aboutEnd],
    [view.demoStart, view.demoEnd],
    ...view.projects,
    [view.contact, view.travel],
  ]) {
    cameraAt(camera, (a + b) / 2 / view.travel)
    const pose = camera.matrixWorld.clone()
    cameraAt(camera, 0)
    expect(camera.matrixWorld.equals(pose)).toBe(false)
    for (const y of [b, (b + a) / 2, a]) {
      cameraAt(camera, progress(y * 900, 900))
      expect(camera.matrixWorld.equals(pose)).toBe(true)
    }
  }
})

it('keeps the flight clear of every sphere including parallax, drift and expansion', () => {
  const camera = new PerspectiveCamera(40, 1.6)
  const point = new Vector3()
  let gap = Infinity
  for (let frame = 0; frame <= 1600; frame++) {
    for (const x of [-1, 0, 1])
      for (const y of [-1, 0, 1]) {
        cameraAt(camera, frame / 1600, x, y)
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
