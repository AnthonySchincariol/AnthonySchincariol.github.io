import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LineSegments,
  Matrix4,
  Ray,
  PlaneGeometry,
  Vector3,
  type PerspectiveCamera,
} from 'three'
import { sizes, view } from '../config'
import { neurons, offsets } from './layout'
import { fibres } from './fibres'
import { glassMaterial, wireMaterial } from './materials'
import { strongest, type Actor } from './inference'
import type { Point } from '../simulation/environment'

function displayedRadius(radius: number, power: number, highlighted: boolean) {
  return radius * (1 + 0.1 * Math.abs(power)) * (highlighted ? 1.12 : 1)
}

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

// All outgoing contributions share one activation, so weight magnitude
// preserves their ranking even for a currently silent source.
function outgoing(actor: Actor, id: number) {
  const neuron = neurons[id]
  if (!neuron || neuron.layer === sizes.length - 1) return []
  const { layer, index } = neuron
  const { weights } = actor.layers[layer]
  const weight = (j: number) => Math.abs(weights[j * sizes[layer] + index])
  return Array.from({ length: sizes[layer + 1] }, (_, j) => j)
    .sort((a, b) => weight(b) - weight(a))
    .slice(0, view.incoming)
    .map((j) => offsets[layer + 1] + j)
}

export function networkRenderer(initial: Actor) {
  const group = new Group()
  const geometry = new PlaneGeometry(2, 2)
  const strands = fibres()
  const sizing = new Float32Array(neurons.length)
  const sources = new Int16Array(neurons.length)
  const targets = new Int16Array(neurons.length)
  const strongestOutput = new Float32Array(neurons.length)
  const powers = new InstancedBufferAttribute(new Float32Array(neurons.length * 3), 3).setUsage(
    DynamicDrawUsage,
  )
  geometry.setAttribute('power', powers)
  const bodies = new InstancedMesh(geometry, glassMaterial(), neurons.length)
  bodies.instanceMatrix.setUsage(DynamicDrawUsage)
  bodies.frustumCulled = false
  const positions = neurons.map(() => new Vector3())
  const matrix = new Matrix4(),
    ray = new Ray()
  let actor = initial
  let incoming = paths(actor)
  const scratch = new Int16Array(view.incoming)
  const wires = new BufferGeometry()
  // Hover can reveal outgoing weights outside the normal contribution cutoff.
  const segments = (incoming.length + 1) * view.incoming
  const attribute = () =>
    new BufferAttribute(new Float32Array(segments * 6), 3).setUsage(DynamicDrawUsage)
  const vertices = attribute(),
    signals = attribute()
  wires.setAttribute('position', vertices)
  wires.setAttribute('signal', signals)
  const lines = new LineSegments(wires, wireMaterial())
  // Draw the connections behind the glass and the internal fibres through it.
  lines.renderOrder = -1
  lines.frustumCulled = false
  group.add(bodies, lines, strands.mesh)
  let lastSelection = -1
  let previousHover = -1
  let destinations: number[] = []
  const related = new Set<number>()
  function update(
    camera: PerspectiveCamera,
    time: number,
    dt: number,
    selectedActor: Actor,
    highlight: number,
    cursor?: Point,
    decisionPhase = 1,
    height = innerHeight,
  ) {
    const changed = selectedActor !== actor
    if (changed) {
      actor = selectedActor
      incoming = paths(actor)
    }
    const refresh = changed || actor.revision !== lastSelection
    lastSelection = actor.revision
    let hovered = -1,
      nearest = Infinity,
      nearby = -1,
      closestGap = Infinity
    if (cursor) {
      ray.origin.copy(camera.position)
      ray.direction.set(cursor.x, cursor.y, 0.5).unproject(camera).sub(ray.origin).normalize()
    }
    const pixel = 2 / (innerHeight * camera.projectionMatrix.elements[5])
    const blend = changed || !dt ? 1 : 1 - Math.exp(-dt * 10)
    for (let i = 0; i < neurons.length; i++) {
      const { x, y, z, radius, layer, index } = neurons[i]
      const value = actor.values[layer][index]
      let target = value
      if (layer === 3) target = actor.action === index ? 1.85 + value * 0.7 : value * 0.85
      const power = layer === 3 && refresh ? target : sizing[i] + (target - sizing[i]) * blend
      sizing[i] = power
      const phase = i * 3.7 + time * (0.83 + 0.72 * Math.abs(Math.sin(i)))
      const point = positions[i].set(
        x + view.drift * Math.cos(phase),
        y + view.drift * Math.sin(phase),
        z + view.drift * Math.sin(phase + 1),
      )
      if (cursor) {
        const distance = camera.position.distanceTo(point)
        if (distance >= nearest) continue
        const held = previousHover === i
        const size = displayedRadius(radius, power, held)
        const gap = (ray.distanceToPoint(point) - size) / (distance * pixel)
        if (gap <= 0) {
          hovered = i
          nearest = distance
        } else if (gap <= (held ? 4 : 2) && gap < closestGap) {
          // Allow a little drift, but never obscure a direct hit behind this edge.
          nearby = i
          closestGap = gap
        }
      }
    }

    if (highlight >= 0) hovered = highlight
    else if (hovered < 0) hovered = nearby
    if (changed || hovered !== previousHover) destinations = outgoing(actor, hovered)
    previousHover = hovered
    related.clear()
    if (refresh) {
      sources.fill(-1)
      targets.fill(-1)
      strongestOutput.fill(0)
    }
    let v = 0
    for (let i = 0; i < incoming.length; i++) {
      const { row, selected, offset, weights, scale } = incoming[i]
      if (refresh) strongest(row, selected, scratch)
      const to = i + sizes[0]
      for (const source of selected) {
        const from = offset + source
        if (refresh) {
          // Align the two polar fibres with real, non-silent displayed edges.
          const magnitude = Math.abs(row[source])
          if (sources[to] === -1 && magnitude > 0) sources[to] = from
          if (magnitude > strongestOutput[from]) {
            strongestOutput[from] = magnitude
            targets[from] = to
          }
        }
        const a = positions[from],
          b = positions[to]
        vertices.setXYZ(v, a.x, a.y, a.z)
        vertices.setXYZ(v + 1, b.x, b.y, b.z)
        const highlighted = hovered === to || (hovered === from && destinations.includes(to))
        if (highlighted) {
          related.add(from)
          related.add(to)
        }
        const power = Math.tanh(Math.abs(row[source]) / scale)
        const target = power * (hovered < 0 ? 0.58 : 0.23)
        const prior = refresh && power === 0 ? 0 : Math.abs(signals.getY(v))
        const brightness = highlighted ? 2.1 : prior > 1 ? target : prior + (target - prior) * blend
        const strength = brightness * (weights[source] < 0 ? -1 : 1)
        const phase = row[source] === 0 ? -1 : to * 0.139
        signals.setXYZ(v, 0, strength, phase)
        signals.setXYZ(v + 1, 1, strength, phase)
        v += 2
      }
    }
    for (const to of destinations) {
      if (related.has(to)) continue
      related.add(to)
      const { layer, index } = neurons[hovered]
      const weight = actor.layers[layer].weights[neurons[to].index * sizes[layer] + index]
      const a = positions[hovered],
        b = positions[to]
      vertices.setXYZ(v, a.x, a.y, a.z)
      vertices.setXYZ(v + 1, b.x, b.y, b.z)
      const sign = weight < 0 ? -1 : 1
      signals.setXYZ(v, 0, sign * 2, -1)
      signals.setXYZ(v + 1, 1, sign * 2, -1)
      v += 2
    }
    wires.setDrawRange(0, v)
    strands.start(height, decisionPhase)
    for (let i = 0; i < neurons.length; i++) {
      const { layer, index, radius } = neurons[i]
      const value = actor.values[layer][index]
      const selected = layer === 3 && actor.action === index
      powers.setXYZ(i, value, i === hovered ? 2 : related.has(i) ? 1 : 0, selected ? 1 : 0)
      const s = displayedRadius(radius, sizing[i], i === hovered)
      bodies.setMatrixAt(i, matrix.makeScale(s, s, s).setPosition(positions[i]))
      strands.add(camera, i, positions[i], s, value, positions[sources[i]], positions[targets[i]])
    }
    strands.finish()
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
  }
}
