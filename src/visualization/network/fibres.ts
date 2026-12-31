import {
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
  type PerspectiveCamera,
} from 'three'
import { smooth } from '../config'
import { neurons } from './layout'
import { palette } from './materials'

const goldenAngle = Math.PI * (3 - Math.sqrt(5))

// One indexed bundle shared by every nearby neuron. Each strip ends in a
// camera-facing quad for its illuminated tip, in the same draw call.
function bundle() {
  const geometry = new InstancedBufferGeometry()
  const vertices: number[] = [],
    ends: number[] = [],
    bends: number[] = []
  const fine: number[] = [],
    coarse: number[] = []
  const count = 16,
    steps = 18
  for (let i = 0; i < count; i++) {
    const angle = goldenAngle * i
    const z = 1 - (2 * (i + 0.5)) / count
    const r = Math.sqrt(1 - z * z)
    const end = new Vector3(r * Math.cos(angle), r * Math.sin(angle), z)
    const bend = new Vector3(-Math.sin(angle), Math.cos(angle), 0)
      .applyAxisAngle(end, Math.PI * i + Math.sin(i * 1.77))
      .multiplyScalar(0.185 + 0.045 * Math.sin(i * 3.4))
    // The polar pair can meet a displayed connection in each direction.
    const pole = i === 0 ? 1 : i === count - 1 ? -1 : 0
    function pair(t: number, tip: number, step: number) {
      const j = vertices.length / 3
      for (const side of [-1, 1]) {
        vertices.push(t, side, tip)
        ends.push(end.x, end.y, end.z, pole)
        bends.push(bend.x, bend.y, bend.z)
      }
      if (step === 0) return
      fine.push(j - 2, j - 1, j, j, j - 1, j + 1)
      // At medium distances reuse every second sample, retaining the whole tip.
      if (tip) coarse.push(j - 2, j - 1, j, j, j - 1, j + 1)
      else if (step % 2 === 0) coarse.push(j - 4, j - 3, j, j, j - 3, j + 1)
    }
    for (let j = 0; j <= steps; j++) pair(j / steps, 0, j)
    pair(1, -1, 0)
    pair(1, 1, 1)
  }
  geometry.setIndex(coarse.concat(fine))
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('endpoint', new Float32BufferAttribute(ends, 4))
  geometry.setAttribute('bend', new Float32BufferAttribute(bends, 3))
  return { geometry, coarseCount: coarse.length, fineCount: fine.length }
}

function fibreMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    forceSinglePass: true,
    uniforms: { ...palette(), height: { value: 1 }, phase: { value: 1 } },
    vertexShader: `
      uniform float height, phase;
      attribute vec4 endpoint, sphere, signal;
      attribute vec3 bend, incoming, outgoing;
      attribute float detail;
      varying vec3 uvTip;
      varying vec4 colour;
      uniform vec3 cyan, silver;
      void main() {
        float t = position.x;
        bool tip = position.z != 0.;
        float value = signal.x;
        vec2 spin = signal.zw;
        mat2 rotation = mat2(spin,vec2(-spin.y,spin.x));
        vec3 end = endpoint.xyz;
        end.xy = rotation*end.xy;
        vec3 bow = bend;
        bow.xy = rotation*bow.xy;
        // Vary the three-dimensional sweep as well as the azimuth.
        end.z += .23*spin.y*end.x;
        bow *= 1. + .21*spin.x;
        if(endpoint.w > 0. && incoming.z != 0.) end = incoming;
        if(endpoint.w < 0. && outgoing.z != 0.) end = outgoing;
        end = .91*normalize(end);
        // Cubic sweep and its analytic tangent for a camera-facing ribbon.
        float curve = 5.*t*(1.-t)*(1.-1.55*t);
        float slope = 5.*(1.-5.1*t+4.65*t*t);
        vec3 path = t*end + curve*bow;
        vec3 tangent = end + slope*bow;
        vec4 centre = modelViewMatrix*vec4(sphere.xyz,1.);
        vec3 offset = mat3(modelViewMatrix)*path*sphere.w;
        vec4 point = centre + vec4(offset,0.);
        vec3 dir = mat3(modelViewMatrix)*tangent;
        vec2 projected = dir.xy*point.z - point.xy*dir.z;
        vec2 normal = vec2(-projected.y, projected.x)/max(length(projected),.00001);
        float pixel = -2.*point.z/(height*projectionMatrix[1][1]);
        float size = sphere.w/pixel;
        float width = max(1.85, size*.022*(1.5-.65*t));
        uvTip = vec3(position.yz,abs(position.z));
        point.xy += pixel * (tip ? uvTip.xy*max(4.,size*.069) : normal*position.y*width);
        gl_Position = projectionMatrix*point;

        // One traversal per decision, first inward and then outward. No
        // free-running clock or change to the activation being inspected.
        float travel = end.z > 0. ? 1.-t : 1.+t;
        float lag = phase*5. - signal.y - travel - .4;
        float strength = min(1.,abs(value));
        float wave = strength*exp(-16.*lag*lag);
        vec3 eye = normalize(-centre.xyz)*mat3(modelViewMatrix);
        float front = smoothstep(-.73,.68,dot(path,eye));
        float radial = length(cross(path,eye));
        vec3 tint = value < 0. ? silver : cyan;
        colour.rgb = tint + vec3(.13+.13*strength+.7*wave+.28*uvTip.z);
        colour.a = detail*(.25+.49*front+.24*strength+.62*wave+.14*uvTip.z)
          * smoothstep(.07,.17,radial);
      }
    `,
    fragmentShader: `
      varying vec3 uvTip;
      varying vec4 colour;
      void main(){
        float d2 = dot(uvTip.xy,uvTip.xy);
        float a = .23*exp(-4.*d2) + .77*(1.-smoothstep(.009,.134,d2));
        gl_FragColor = vec4(colour.rgb,colour.a*a);
        #include <colorspace_fragment>
      }
    `,
  })
}

export function fibres() {
  const { geometry, coarseCount, fineCount } = bundle()
  function attribute(name: string, size: number) {
    const a = new InstancedBufferAttribute(new Float32Array(neurons.length * size), size)
    geometry.setAttribute(name, a.setUsage(DynamicDrawUsage))
    return a
  }
  const sphere = attribute('sphere', 4),
    signal = attribute('signal', 4)
  const incoming = attribute('incoming', 3),
    outgoing = attribute('outgoing', 3)
  const detail = attribute('detail', 1)
  const attributes = [sphere, signal, incoming, outgoing, detail]
  const mesh = new Mesh(geometry, fibreMaterial())
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  const centre = new Vector3(),
    delta = new Vector3()
  const spins = neurons.map((_, i) => [Math.cos(i * goldenAngle), Math.sin(i * goldenAngle)])
  let largest = 0
  function start(height: number, phase: number) {
    geometry.instanceCount = 0
    largest = 0
    mesh.material.uniforms.height.value = height
    mesh.material.uniforms.phase.value = phase
  }
  function add(
    camera: PerspectiveCamera,
    id: number,
    p: Vector3,
    radius: number,
    value: number,
    from?: Vector3,
    to?: Vector3,
  ) {
    centre.copy(p).applyMatrix4(camera.matrixWorldInverse)
    const depth = -centre.z
    const m = camera.projectionMatrix.elements
    if (depth <= 0) return
    const pixels = (radius * m[5] * mesh.material.uniforms.height.value) / (2 * depth)
    if (
      pixels <= 15 ||
      (Math.abs(centre.x) - radius) * m[0] > depth + radius ||
      (Math.abs(centre.y) - radius) * m[5] > depth + radius
    )
      return
    largest = Math.max(largest, pixels)
    const i = geometry.instanceCount++
    detail.setX(i, smooth(15, 27, pixels))
    sphere.setXYZW(i, p.x, p.y, p.z, radius)
    signal.setXYZW(i, value, neurons[id].layer * 0.67, spins[id][0], spins[id][1])
    delta.subVectors(from ?? p, p)
    incoming.setXYZ(i, delta.x, delta.y, delta.z)
    delta.subVectors(to ?? p, p)
    outgoing.setXYZ(i, delta.x, delta.y, delta.z)
  }
  function finish() {
    mesh.visible = geometry.instanceCount > 0
    if (!mesh.visible) return
    // Keep the whole batch in one draw, even on the closest fly-throughs.
    if (largest > 65) geometry.setDrawRange(coarseCount, fineCount)
    else geometry.setDrawRange(0, coarseCount)
    for (const attr of attributes) attr.needsUpdate = true
  }
  return { mesh, start, add, finish }
}
