import {
  Euler,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  Quaternion,
  type BufferGeometry,
  type InstancedMesh,
  type ShaderMaterial,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { neurons } from '../network/layout'
import type { Actor } from '../network/inference'
import { connections, type Connection, type Design, type Settings } from './options'
import { surface } from './surface'

function orientations(shape: 'sphere' | 'polyhedron' | 'cube') {
  const attribute = new InstancedBufferAttribute(new Float32Array(neurons.length * 4), 4)
  const euler = new Euler()
  const rotation = new Quaternion()
  for (let i = 0; i < neurons.length; i++) {
    if (shape === 'polyhedron') euler.set(i * 1.37, i * 2.39, i * 0.83)
    if (shape === 'cube') euler.set(0.22 + 0.035 * Math.cos(i), -0.33 + 0.04 * Math.sin(i), 0)
    const q = rotation.setFromEuler(euler)
    attribute.setXYZW(i, q.x, q.y, q.z, q.w)
  }
  return attribute
}

export function variants(
  bodies: InstancedMesh<BufferGeometry, ShaderMaterial>,
  distant: BufferGeometry,
  wires: ShaderMaterial,
) {
  const original = bodies.material
  const sphere = bodies.geometry
  const power = sphere.getAttribute('power')
  const material = surface()
  const polyhedron = orientations('polyhedron')
  const identity = orientations('sphere')
  function prepare(geometry: BufferGeometry, rotation: InstancedBufferAttribute) {
    geometry.setAttribute('power', power)
    geometry.setAttribute('orientation', rotation)
    return geometry
  }
  function faceted(detail: number) {
    const geometry = new IcosahedronGeometry(1, detail)
    geometry.computeVertexNormals() // Non-indexed triangles have independent normals.
    return prepare(geometry, polyhedron)
  }
  prepare(sphere, identity)
  prepare(distant, identity)
  const shapes = {
    graphite: faceted(2),
    smoky: faceted(3),
    cube: prepare(new RoundedBoxGeometry(1.62, 1.62, 1.62, 3, 0.28), orientations('cube')),
  }
  let shape: BufferGeometry | undefined
  return {
    set(this: void, design: Design, visibility: Connection, settings: Settings) {
      wires.uniforms.visibility.value = connections.indexOf(visibility)
      shape =
        design === 'graphite' || design === 'smoky' || design === 'cube'
          ? shapes[design]
          : undefined
      bodies.material = design === 'original' ? original : material
      const uniforms = material.uniforms
      uniforms.ceramic.value = design === 'cube'
      uniforms.facets.value = settings.facets ?? -1
      uniforms.metalness.value = settings.metalness ?? 0
      uniforms.transmission.value = settings.transmission ?? 0
      for (const [key, value] of Object.entries(settings)) uniforms[key].value = value
    },
    update(actor: Actor, far: boolean) {
      bodies.geometry = shape ?? (far ? distant : sphere)
      material.uniforms.odds.value = actor.values[3]
      material.uniforms.action.value = actor.action
    },
    dispose() {
      // Return the control resources to the normal scene cleanup path.
      bodies.geometry = sphere
      bodies.material = original
      Object.values(shapes).forEach((geometry) => geometry.dispose())
      material.dispose()
    },
  }
}
