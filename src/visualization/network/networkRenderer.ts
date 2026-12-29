import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LineSegments,
  Matrix4,
  SphereGeometry,
  Vector3,
  type PerspectiveCamera,
} from 'three'
import { sizes, view } from '../config'
import { neurons, offsets } from './layout'
import { housing, wireMaterial } from './materials'
import { strongest, type Actor } from './inference'
import type { Point } from '../simulation/environment'

// Each layer's 95th absolute weight percentile anchors a symmetric, bounded
// visual scale. Calculate once on selection, never transform inference data.
function paths(actor: Actor) {
  const scales = actor.layers.map(({ weights }) => {
    const sorted = weights.map(Math.abs).sort()
    return sorted[Math.floor(0.95 * sorted.length)] || 1
  })
  return neurons.slice(sizes[0]).map(({ layer, index }) => {
    const width = sizes[layer - 1]
    return {
      row: actor.contributions[layer - 1].subarray(index * width, (index + 1) * width),
      weights: actor.layers[layer - 1].weights.subarray(index * width, (index + 1) * width),
      scale: scales[layer - 1],
      selected: new Int16Array(view.incoming).fill(-1),
      offset: offsets[layer - 1],
    }
  })
}

export function networkRenderer(initial: Actor) {
  const group = new Group()
  const geometry = new SphereGeometry(1, 32, 24)
  const distant = new SphereGeometry(1, 16, 12)
  const powers = new InstancedBufferAttribute(new Float32Array(neurons.length), 1).setUsage(
    DynamicDrawUsage,
  )
  geometry.setAttribute('power', powers)
  distant.setAttribute('power', powers)
  const bodies = new InstancedMesh(geometry, housing(), neurons.length)
  bodies.instanceMatrix.setUsage(DynamicDrawUsage)
  bodies.frustumCulled = false
  const positions = neurons.map(() => new Vector3())
  const matrix = new Matrix4(),
    projected = new Vector3()
  let actor = initial
  let incoming = paths(actor)
  const scratch = new Int16Array(view.incoming)
  const wires = new BufferGeometry()
  // Reserve one segment for inspecting a quiet input whose paths are all
  // below the normal contribution cutoff.
  const attribute = () =>
    new BufferAttribute(new Float32Array((incoming.length * view.incoming + 1) * 6), 3).setUsage(
      DynamicDrawUsage,
    )
  const vertices = attribute(),
    signals = attribute()
  wires.setAttribute('position', vertices)
  wires.setAttribute('signal', signals)
  const lines = new LineSegments(wires, wireMaterial())
  lines.frustumCulled = false
  group.add(bodies, lines)
  let lastSelection = -1
  const related = new Set<number>()
  function update(
    camera: PerspectiveCamera,
    time: number,
    dt: number,
    selectedActor: Actor,
    highlight: number,
    inspect: (hit: number) => number,
    cursor?: Point,
  ) {
    bodies.geometry = Math.abs(camera.position.x) > 22 ? distant : geometry
    const changed = selectedActor !== actor
    if (changed) {
      actor = selectedActor
      incoming = paths(actor)
    }
    const refresh = changed || actor.revision !== lastSelection
    lastSelection = actor.revision
    let hovered = -1,
      nearest = Infinity
    const blend = changed || !dt ? 1 : 1 - Math.exp(-dt * 10)
    for (let i = 0; i < neurons.length; i++) {
      const { x, y, z, radius } = neurons[i]
      const phase = i * 3.7 + time * (0.83 + 0.72 * Math.abs(Math.sin(i)))
      const point = positions[i].set(
        x + view.drift * Math.cos(phase),
        y + view.drift * Math.sin(phase),
        z + view.drift * Math.sin(phase + 1),
      )
      if (cursor) {
        projected.copy(point).project(camera)
        const distance = camera.position.distanceTo(point)
        const dx = (projected.x - cursor.x) * camera.aspect,
          dy = projected.y - cursor.y
        const size = (radius * camera.projectionMatrix.elements[5]) / distance
        if (
          Math.abs(projected.z) < 1 &&
          dx * dx + dy * dy < size * size * 1.65 &&
          distance < nearest
        ) {
          hovered = i
          nearest = distance
        }
      }
    }

    hovered = highlight >= 0 ? highlight : inspect(hovered)
    related.clear()
    let v = 0
    for (let i = 0; i < incoming.length; i++) {
      const { row, selected, offset, weights, scale } = incoming[i]
      if (refresh) strongest(row, selected, scratch)
      const to = i + sizes[0]
      for (const source of selected) {
        const from = offset + source
        const a = positions[from],
          b = positions[to]
        vertices.setXYZ(v, a.x, a.y, a.z)
        vertices.setXYZ(v + 1, b.x, b.y, b.z)
        const highlighted = hovered === from || hovered === to
        if (highlighted) {
          related.add(from)
          related.add(to)
        }
        const power = Math.tanh(Math.abs(row[source]) / scale)
        const target = highlighted ? 2.1 : power * (hovered < 0 ? 0.58 : 0.23)
        const prior = refresh && power === 0 ? 0 : Math.abs(signals.getY(v))
        const strength = (prior + (target - prior) * blend) * (weights[source] < 0 ? -1 : 1)
        const phase = row[source] === 0 ? -1 : to * 0.139
        signals.setXYZ(v, 0, strength, phase)
        signals.setXYZ(v + 1, 1, strength, phase)
        v += 2
      }
    }
    if (hovered >= 0 && hovered < sizes[0] && !related.size) {
      // For a fixed source, every contribution has the same activation
      // factor. Rank by |weight|, even if that activation is currently zero.
      const weights = actor.layers[0].weights
      let best = 0
      for (let j = 1; j < sizes[1]; j++) {
        if (
          Math.abs(weights[j * sizes[0] + hovered]) > Math.abs(weights[best * sizes[0] + hovered])
        )
          best = j
      }
      const to = sizes[0] + best
      related.add(to)
      const a = positions[hovered],
        b = positions[to]
      vertices.setXYZ(v, a.x, a.y, a.z)
      vertices.setXYZ(v + 1, b.x, b.y, b.z)
      const sign = weights[best * sizes[0] + hovered] < 0 ? -1 : 1
      signals.setXYZ(v, 0, sign * 2, -1)
      signals.setXYZ(v + 1, 1, sign * 2, -1)
      v += 2
    }
    wires.setDrawRange(0, v)
    for (let i = 0; i < neurons.length; i++) {
      const { layer, index, radius } = neurons[i]
      const value = actor.values[layer][index]
      let target = value
      if (layer === 3) target = actor.action === index ? 1.85 + value * 0.7 : value * 0.85
      if (i === hovered || related.has(i))
        target = (value < 0 ? -1 : 1) * (i === hovered ? 2.5 : 1.4)
      // The selected output and its travelling signal change on the same frame.
      const power =
        layer === 3 && refresh ? target : powers.getX(i) + (target - powers.getX(i)) * blend
      powers.setX(i, power)
      const s = radius * (1 + 0.1 * Math.abs(power))
      bodies.setMatrixAt(i, matrix.makeScale(s, s, s).setPosition(positions[i]))
    }
    bodies.instanceMatrix.needsUpdate =
      powers.needsUpdate =
      vertices.needsUpdate =
      signals.needsUpdate =
        true
    lines.material.uniforms.time.value = time
    return hovered
  }
  return {
    group,
    positions,
    update,
    dispose: () => {
      if (bodies.geometry === geometry) distant.dispose()
      else geometry.dispose()
    },
  }
}
