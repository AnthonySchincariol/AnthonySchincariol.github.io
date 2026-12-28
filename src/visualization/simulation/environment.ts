import { clamp, directions, sizes } from '../config'
import type { Actor } from '../network/inference'

export interface Point {
  x: number
  y: number
}
interface Agent extends Point {
  vx: number
  vy: number
}
export const bounds = { x: 8, y: 4.35 }
const dt = 1 / 60
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y

export function observe(agents: Agent[], target: Agent, into: Float32Array) {
  const self = agents[0]
  const dx = target.x - self.x,
    dy = target.y - self.y
  const range = Math.hypot(dx, dy)
  for (let i = 0; i < directions.length; i++) {
    const d = directions[i],
      offset = i * 13
    const projection = dx * d.x + dy * d.y
    into[offset] = projection / (range + 0.8)
    into[offset + 1] = clamp((target.vx * d.x + target.vy * d.y) * 0.23, -1, 1)
    into[offset + 2] = (self.vx * d.x + self.vy * d.y) / 3
    into[offset + 3] = clamp(
      Math.max(
        Math.abs(self.x + d.x * 1.5) - bounds.x + 0.3,
        Math.abs(self.y + d.y * 1.5) - bounds.y + 0.3,
      ),
    )
    into[offset + 4] = projection / 19
    for (let k = 1; k <= 8; k++) {
      const x = agents[k].x - self.x,
        y = agents[k].y - self.y
      const distance = Math.hypot(x, y)
      into[offset + 4 + k] =
        (Math.max(0, x * d.x + y * d.y) * clamp(1 - distance / 2.5)) / (distance + 0.01)
    }
  }
  into[104] = range / 19
  into[105] = Math.hypot(self.vx, self.vy) / 3
  into[106] = dot(self, self) / 84
  return into
}

function advance(agent: Agent, x: number, y: number) {
  const force = Math.max(1, Math.hypot(x, y) / 6)
  agent.vx += (dt * x) / force
  agent.vy += (dt * y) / force
  const speed = Math.max(1, Math.hypot(agent.vx, agent.vy) / 3)
  agent.vx /= speed
  agent.vy /= speed
  agent.x = clamp(agent.x + agent.vx * dt, -bounds.x, bounds.x)
  agent.y = clamp(agent.y + agent.vy * dt, -bounds.y, bounds.y)
  if (Math.abs(agent.x) === bounds.x) agent.vx *= -0.6
  if (Math.abs(agent.y) === bounds.y) agent.vy *= -0.6
}

// The renderer sees only world state. A replacement actor also needs its
// matching sensor adapter, action order and original environment semantics.
export class Environment {
  readonly agents: Agent[] = Array.from({ length: 9 }, (_, i) => ({
    x: i === 0 ? -2 : 6 * Math.sin(i * 2.1),
    y: i === 0 ? 1 : 3.3 * Math.cos(i * 1.35),
    vx: 1,
    vy: 0,
  }))
  readonly target = { x: 3, y: 1, vx: 0, vy: 0 }
  readonly observation = new Float32Array(sizes[0])
  time = 0
  action = 0
  private remaining = 0

  constructor(
    readonly actor: Actor,
    private readonly preprocess = observe,
  ) {
    this.decide()
  }

  private decide() {
    this.action = this.actor.forward(this.preprocess(this.agents, this.target, this.observation))
  }

  update(seconds: number, pointer?: Point, repel = false) {
    // Bound catch-up after suspension or long frames.
    this.remaining += clamp(seconds, 0, 0.1)
    while (this.remaining >= dt) {
      this.remaining -= dt
      this.time += dt
      const t = this.time
      const x = pointer?.x ?? 5.8 * Math.sin(t * 0.48 + 0.54)
      const y = pointer?.y ?? 3 * Math.cos(t * 0.72 - 1.2)
      const target = this.target
      target.vx = (x - target.x) * 7
      target.vy = (y - target.y) * 7
      target.x += target.vx * dt
      target.y += target.vy * dt
      this.decide()
      for (let i = 0; i < this.agents.length; i++) {
        const a = this.agents[i]
        if (i === 0) {
          const direction = directions[this.action]
          advance(a, 6 * direction.x - 1.9 * a.vx, 6 * direction.y - 1.9 * a.vy)
          continue
        }
        // The other agents patrol on distinct orbits and separate locally.
        let ax = 1.4 * (6.8 * Math.sin(t * 0.32 + i * 2.1) - a.x) - 1.65 * a.vx
        let ay = 1.4 * (3.6 * Math.cos(t * 0.51 + i * 1.35) - a.y) - 1.65 * a.vy
        for (let k = 0; k <= this.agents.length; k++) {
          if (k === i || (k === this.agents.length && !repel)) continue
          const b = this.agents[k] ?? target
          const dx = a.x - b.x,
            dy = a.y - b.y
          const dist = Math.hypot(dx, dy)
          const separation = (6 * clamp((b === target ? 3 : 1.35) - dist)) / (dist + 0.01)
          ax += dx * separation
          ay += dy * separation
        }
        advance(a, ax, ay)
      }
    }
  }
}
