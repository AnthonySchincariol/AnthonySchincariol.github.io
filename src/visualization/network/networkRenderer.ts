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
import { clamp, sizes, view } from '../config'
import { neurons, offsets } from './layout'
import { housing, wireMaterial } from './materials'
import { strongest, type Actor } from './inference'
import type { Point } from '../simulation/environment'

export function networkRenderer(actor: Actor) {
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
  const incoming = neurons.slice(sizes[0]).map(({ layer, index }) => {
    const width = sizes[layer - 1]
    return {
      row: actor.contributions[layer - 1].subarray(index * width, (index + 1) * width),
      selected: new Int16Array(view.incoming).fill(-1),
      offset: offsets[layer - 1],
    }
  })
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
    action: number,
    cursor?: Point,
  ) {
    bodies.geometry = camera.position.z > 12 ? distant : geometry
    const refresh = time - lastSelection > 0.16
    if (refresh) lastSelection = time
    let hovered = -1,
      nearest = Infinity
    const blend = 1 - Math.exp(-dt * 9)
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

    related.clear()
    let v = 0
    for (let i = 0; i < incoming.length; i++) {
      const { row, selected, offset } = incoming[i]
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
        const target = highlighted ? 2.5 : clamp(row[source] * 0.94) * (hovered < 0 ? 1 : 0.32)
        const strength = signals.getY(v) + (target - signals.getY(v)) * blend
        const phase = to * 0.139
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
      // Negative strength denotes a static inspection line, without a pulse.
      signals.setXYZ(v, 0, -1, 0)
      signals.setXYZ(v + 1, 1, -1, 0)
      v += 2
    }
    wires.setDrawRange(0, v)
    for (let i = 0; i < neurons.length; i++) {
      const { layer, index, radius } = neurons[i]
      const value = Math.abs(actor.values[layer][index])
      let target = clamp(value * view.activation)
      if (layer === 3) target = action === index ? 2.9 : value * 0.19
      if (i === hovered || related.has(i)) target = i === hovered ? 2.5 : 1.55
      const power = powers.getX(i) + (target - powers.getX(i)) * blend
      powers.setX(i, power)
      const s = radius * (1 + 0.12 * power)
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
    update,
    dispose: () => {
      if (bodies.geometry === geometry) distant.dispose()
      else geometry.dispose()
    },
  }
}
