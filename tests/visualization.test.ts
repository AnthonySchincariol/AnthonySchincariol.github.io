import { expect, it } from 'vitest'
import { PerspectiveCamera, Vector3, type InstancedMesh, type LineSegments } from 'three'
import { navigationDuration } from '../src/components/home/SectionNav'
import { createActor, strongest } from '../src/visualization/network/inference'
import { neurons, offsets } from '../src/visualization/network/layout'
import { networkRenderer } from '../src/visualization/network/networkRenderer'
import { cameraAt, navigationPath, progress } from '../src/visualization/camera'
import { sizes, view } from '../src/visualization/config'
import { Dwell, pointerController } from '../src/visualization/interaction'

it('shows details only after 125 ms on the same target and clears them on exit', () => {
  const dwell = new Dwell()
  dwell.update(0, 0)
  expect(dwell.candidate).toBe(0)
  dwell.update(1, 110)
  dwell.update(1, 234)
  expect(dwell.selected).toBe(-1)
  dwell.update(1, 235)
  expect(dwell.selected).toBe(1)
  dwell.update(1, 5000)
  expect(dwell.selected).toBe(1)
  dwell.update(2, 5100)
  expect(dwell.selected).toBe(-1)
  dwell.update(2, 5225)
  expect(dwell.selected).toBe(2)
  dwell.update(-1, 5230)
  expect(dwell.selected).toBe(-1)
})

it('keeps following over neurons and controls, holds while idle and eases home on exit', () => {
  const events = new AbortController()
  const pointer = pointerController(events.signal, () => {})
  const button = document.createElement('button')
  document.body.append(button)
  function move(target: Element, fraction: number) {
    target.dispatchEvent(
      new MouseEvent('pointermove', {
        clientX: innerWidth * fraction,
        clientY: innerHeight * fraction,
        bubbles: true,
      }),
    )
  }
  try {
    move(document.body, 0.75)
    const initial = pointer.follow(0.1).x
    expect(initial).toBeGreaterThan(0)
    expect(initial).toBeLessThan(0.5)
    pointer.dwell.update(4, 0)
    const hovering = pointer.follow(0.1).x
    expect(hovering).toBeGreaterThan(initial)
    pointer.dwell.update(4, 125)
    expect(pointer.follow(0.1).x).toBeGreaterThan(hovering)
    move(button, 0.875)
    expect(pointer.cursor).toBeUndefined()
    expect(pointer.dwell.selected).toBe(-1)
    for (let i = 0; i < 60; i++) pointer.follow(0.1)
    expect(pointer.follow(0.1).x).toBeCloseTo(0.75)
    expect(pointer.follow(0.1).y).toBeCloseTo(-0.75)
    pointer.dismiss()
    expect(pointer.follow(0.1).x).toBeCloseTo(0.75)
    document.dispatchEvent(new Event('pointerleave'))
    const leaving = pointer.follow(0.1).x
    expect(leaving).toBeLessThan(0.75)
    expect(leaving).toBeGreaterThan(0)
    for (let i = 0; i < 30; i++) pointer.follow(0.1)
    expect(pointer.follow(0.1).x).toBeCloseTo(0)
  } finally {
    button.remove()
    events.abort()
  }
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
            camera.position.distanceTo(point) - 1.41 * neuron.radius - Math.sqrt(3) * view.drift,
          )
        }
      }
  }
  expect(gap).toBeGreaterThan(0.1)
})

function quietActor() {
  return createActor(
    sizes.slice(1).map((count, i) => ({
      bias: new Float32Array(count),
      weights: new Float32Array(count * sizes[i]),
    })),
  )
}

it('prefers a direct hit over a closer neuron within the targeting tolerance', () => {
  const actor = quietActor()
  const network = networkRenderer(actor)
  const camera = new PerspectiveCamera(60, 1)
  network.update(camera, 0, 0, actor, -1)
  const target = offsets[1] + 1
  const back = network.positions[target]
  const edge = network.positions[9].clone()
  edge.x += view.radius + 0.02
  camera.position.lerpVectors(back, edge, 3)
  camera.lookAt(back)
  camera.updateMatrixWorld()
  expect(network.update(camera, 0, 0, actor, -1, { x: 0, y: 0 })).toBe(target)
})

it('lights both directions and enlarges a quiet hidden neuron immediately, with a small exit margin', () => {
  const actor = quietActor()
  const id = offsets[2] + 71
  actor.layers[2].weights[6 * sizes[2] + 71] = -1
  const network = networkRenderer(actor)
  const camera = new PerspectiveCamera(60, 1)
  camera.position.z = -14
  camera.updateMatrixWorld()
  const [bodies, lines] = network.group.children as [InstancedMesh, LineSegments]
  const draw = (dx?: number) => {
    const cursor =
      dx === undefined
        ? undefined
        : network.positions[id]
            .clone()
            .add(new Vector3(dx, 0, 0))
            .project(camera)
    return network.update(camera, 0, 1 / 60, actor, -1, cursor)
  }
  draw()
  const scale = () => bodies.instanceMatrix.getX(id)
  const resting = scale()
  expect(draw(0)).toBe(id)
  expect(scale() / resting).toBeCloseTo(1.12)
  expect(bodies.geometry.getAttribute('power').getY(id)).toBe(2)
  const signal = lines.geometry.getAttribute('signal')
  const position = lines.geometry.getAttribute('position')
  const lit = []
  for (let i = 0; i < lines.geometry.drawRange.count; i += 2) {
    if (Math.abs(signal.getY(i)) > 1)
      lit.push([position.getZ(i), position.getZ(i + 1), Math.sign(signal.getY(i))])
  }
  expect(lit).toHaveLength(6)
  expect(lit.filter(([from]) => from > -15)).toHaveLength(3)
  expect(lit.filter(([, to]) => to < -25)).toHaveLength(3)
  expect(lit.some(([, to, sign]) => to < -25 && sign < 0)).toBe(true)
  expect(draw(0.275)).toBe(id)
  expect(draw(0.34)).toBe(-1)
  expect(scale()).toBeCloseTo(resting)
  expect(bodies.geometry.getAttribute('power').getY(id)).toBe(0)
})

it('keeps reading intervals and transitions within their viewport budgets', () => {
  const within = (span: number, low: number, high: number) => {
    expect(span).toBeGreaterThanOrEqual(low)
    expect(span).toBeLessThanOrEqual(high)
  }
  within(view.aboutEnd - view.aboutStart, 0.45, 0.5)
  within(view.demoStart - view.aboutEnd, 0.5, 0.6)
  within(view.demoEnd - view.demoStart, 0.7, 0.8)
  view.projects.forEach(([start, end], index) => {
    within(end - start, 0.6, 0.7)
    if (index) within(start - view.projects[index - 1][1], 0.35, 0.4)
  })
})

it('times navigation by section distance in both directions', () => {
  expect(navigationDuration(0, 1)).toBe(600)
  expect(navigationDuration(2, 0)).toBe(800)
  expect(navigationDuration(3, 5)).toBe(800)
  expect(navigationDuration(6, 5)).toBe(600)
  expect(navigationDuration(0, 4)).toBe(1000)
  expect(navigationDuration(6, 1)).toBe(1000)
  expect(navigationDuration(0, 6)).toBe(1250)
  expect(navigationDuration(6, 0)).toBe(1250)
})

it('traverses the same curve in either direction without stopping in reading spans', () => {
  const camera = new PerspectiveCamera(40, 1.55)
  const pan = { x: 0.8, y: -0.7 }
  const pose = (y: number) => cameraAt(camera, y / view.travel, pan.x, pan.y, 720)
  pose(0)
  const initial = camera.matrixWorld.clone()
  const forward = navigationPath(camera, 0, view.contact, pan, 720)
  expect(camera.matrixWorld.equals(initial)).toBe(true)
  pose(view.contact)
  const back = navigationPath(camera, view.contact, 0, pan, 720)
  const holds = [[view.aboutStart, view.aboutEnd], [view.demoStart, view.demoEnd], ...view.projects]
  expect(forward(0)).toBe(0)
  expect(forward(1)).toBe(view.contact)
  for (let i = 1; i < 200; i++) {
    const y = forward(i / 200)
    expect(y).toBeGreaterThan(forward((i - 1) / 200))
    expect(y).toBeCloseTo(back(1 - i / 200), 6)
    expect(holds.some(([start, end]) => y > start && y < end)).toBe(false)
  }
  const from = forward(0.4)
  pose(from)
  const redirect = navigationPath(camera, from, view.aboutStart, pan, 720)
  expect(redirect(0)).toBe(from)
  expect(redirect(1)).toBe(view.aboutStart)
  pose(1.5)
  expect(navigationPath(camera, 1.5, view.contact, pan, 720)(0.001)).toBeGreaterThan(view.aboutEnd)
})
