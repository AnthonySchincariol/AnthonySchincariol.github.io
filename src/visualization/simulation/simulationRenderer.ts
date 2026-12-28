import {
  LineBasicMaterial,
  LineSegments,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  SRGBColorSpace,
  Vector3,
  type PerspectiveCamera,
} from 'three'
import { view } from '../config'
import type { Environment } from './environment'

// Static markings are drawn once. They share the agents' world coordinates.
function field() {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const ctx = canvas.getContext('2d')!
  ctx.translate(1024, 512)
  ctx.scale(100, 100)
  const surface = ctx.createRadialGradient(0, 0, 0, 0, 0, 9)
  surface.addColorStop(0, '#142632')
  surface.addColorStop(1, '#0c131b')
  ctx.fillStyle = surface
  ctx.fillRect(-8.1, -4.6, 16.2, 9.2)
  ctx.lineWidth = 0.015
  ctx.strokeStyle = '#5d849729'
  ctx.beginPath()
  for (let x = -8; x <= 8; x += 0.5) {
    ctx.moveTo(x, -4.5)
    ctx.lineTo(x, 4.5)
  }
  for (let y = -4.5; y <= 4.5; y += 0.5) {
    ctx.moveTo(-8, y)
    ctx.lineTo(8, y)
  }
  ctx.stroke()
  ctx.strokeStyle = '#7a9eb558'
  for (let x = -8; x <= 8; x++) {
    for (let y = -4; y <= 4; y++) {
      ctx.fillStyle = '#99bed26b'
      ctx.fillRect(x - 0.011, y - 0.055, 0.022, 0.11)
      ctx.fillRect(x - 0.055, y - 0.011, 0.11, 0.022)
    }
  }
  for (const r of [1.7, 3.5]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.strokeRect(-8, -4.5, 16, 9)
  ctx.strokeRect(-8.1, -4.6, 16.2, 9.2)
  for (let i = 0; i < 120; i++) {
    ctx.rotate(Math.PI / 60)
    ctx.fillStyle = '#9ac4d566'
    ctx.fillRect(0, 3.53, 0.018, i % 5 === 0 ? 0.15 : 0.055)
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return new Mesh(
    new PlaneGeometry(20.48, 10.24),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
}

export function simulationRenderer(world: Environment) {
  const group = new Group()
  group.position.z = view.arenaDepth
  const floor = field()
  const target = new Mesh(
    new RingGeometry(0.135, 0.16, 48),
    new MeshBasicMaterial({ color: view.signal }),
  )
  target.add(new Mesh(new RingGeometry(0, 0.047, 16), target.material))
  const marker = new Mesh(new RingGeometry(0.32, 0.334, 48), target.material)
  group.add(floor, target, marker)
  const makeAgent = (color: Color) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute(
      'position',
      new Float32BufferAttribute(
        [
          0.25, 0, 0, -0.18, 0.15, 0, -0.11, 0, 0.09, 0.25, 0, 0, -0.11, 0, 0.09, -0.18, -0.15, 0,
          -0.11, 0, 0.09, -0.18, 0.15, 0, -0.18, -0.15, 0,
        ],
        3,
      ),
    )
    geometry.setAttribute(
      'color',
      new Float32BufferAttribute(
        [1, 0.7, 0.87, 0.85, 0.48, 0.25, 0.45, 0.2, 0.15].flatMap((n) => [n, n, n]),
        3,
      ),
    )
    return new Mesh(geometry, new MeshBasicMaterial({ color, vertexColors: true }))
  }
  const neutral = makeAgent(new Color(view.silver))
  const models = world.agents.map((_, i) =>
    i === 0 ? makeAgent(new Color(view.signal)) : neutral.clone(),
  )
  group.add(...models)
  // A short path shows the controlled agent's recent heading and turns.
  const samples = 30
  const trail = new BufferGeometry()
  const points = new Float32BufferAttribute(new Float32Array(samples * 6), 3)
  const colors = new Float32BufferAttribute(new Float32Array(samples * 8), 4)
  for (let i = 0; i < samples * 2; i++)
    colors.setXYZW(i, 0.06, 0.8, 0.93, 0.7 * (1 - i / (samples * 2)))
  trail.setAttribute('position', points)
  trail.setAttribute('color', colors)
  const tail = new LineSegments(
    trail,
    new LineBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false }),
  )
  tail.frustumCulled = false
  group.add(tail)
  let lastSample = -1
  const label = new Vector3()
  function update(camera: PerspectiveCamera) {
    world.agents.forEach((a, i) => {
      const model = models[i]
      model.position.set(a.x, a.y, 0.05)
      model.rotation.z = Math.atan2(a.vy, a.vx)
    })
    const leader = world.agents[0]
    if (world.time - lastSample > 0.1) {
      for (let i = 0; i < samples * 2; i++) points.setXYZ(i, leader.x, leader.y, 0.025)
      lastSample = world.time
    } else if (world.time - lastSample >= 1 / 30) {
      points.array.copyWithin(6, 0, -6)
      points.setXYZ(1, points.getX(2), points.getY(2), 0.025)
      lastSample = world.time
    }
    points.setXYZ(0, leader.x, leader.y, 0.025)
    points.needsUpdate = true
    target.position.set(world.target.x, world.target.y, 0.02)
    marker.position.copy(models[0].position)
    marker.scale.setScalar(1 + 0.08 * Math.sin(world.time * 3))
    return label.copy(marker.position).add(group.position).project(camera)
  }
  return { group, update, dispose: () => floor.material.map?.dispose() }
}
