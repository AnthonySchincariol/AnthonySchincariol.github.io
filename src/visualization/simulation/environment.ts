export interface Point {
  x: number
  y: number
}
export interface Agent extends Point {
  hp: number
  heals: number
  damage: number
  facing: number
}
export interface State {
  agents: [Agent, Agent]
  enemy: Point & { hp: number }
  walls?: ReadonlySet<number>
  plates?: (Point & { pressedAt?: number })[]
  shielded?: boolean
  steps: number
  result: 'running' | 'victory' | 'defeat' | 'timeout'
}
export const combat = {
  id: 'enemy-movement',
  size: 12,
  steps: 250,
  health: 8,
  heals: 2,
  enemyHealth: 20,
  walls: false,
  plates: false,
  observation: 'local',
} as const
export const environments = [
  combat,
  { ...combat, id: 'walls', walls: true },
  { ...combat, id: 'pressure-plates', plates: true },
] as const
export type Environment = (typeof environments)[number]
export const actions = [
  'move up',
  'move right',
  'move left',
  'move down',
  'wait',
  'heal',
  'attack',
] as const
export const moves = [
  [0, -1],
  [1, 0],
  [-1, 0],
  [0, 1],
]
const inside = (x: number, y: number) => x >= 0 && x < combat.size && y >= 0 && y < combat.size
const distance = (p: Point, q: Point) => Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y))

const cells = Array.from({ length: combat.size ** 2 }, (_, i) => i)
const cell = (x: number, y: number) => y * combat.size + x
export const position = (i: number) => ({ x: i % combat.size, y: Math.floor(i / combat.size) })
function open(x: number, y: number, walls: State['walls']) {
  return inside(x, y) && !walls?.has(cell(x, y))
}

function connected(walls: Set<number>) {
  const visited = new Set([cells.find((i) => !walls.has(i))!])
  // Set iteration also visits newly added cells, in insertion order.
  for (const i of visited) {
    const { x, y } = position(i)
    for (const [dx, dy] of moves) {
      if (open(x + dx, y + dy, walls)) visited.add(cell(x + dx, y + dy))
    }
  }
  return visited.size + walls.size === cells.length
}

function generateWalls(random: () => number) {
  let walls = new Set<number>()
  for (let section = 0; section < 5; section++) {
    const available = cells.filter((i) => !walls.has(i))
    let accepted = false
    for (let attempt = 0; attempt < 500; attempt++) {
      let { x, y } = position(available[Math.floor(random() * available.length)])
      const length = 2 + Math.floor(random() * 5)
      let [dx, dy] = [moves[0], moves[1], moves[3], moves[2]][Math.floor(random() * 4)]
      let turned = false
      const candidate = new Set(walls)
      for (let k = 0; k < length && open(x, y, candidate); k++) {
        candidate.add(cell(x, y))
        if (k + 1 < length && !turned && random() < 0.15) {
          ;[dx, dy] = random() < 0.5 ? [-dy, dx] : [dy, -dx]
          turned = true
        }
        x += dx
        y += dy
      }
      if (candidate.size === walls.size + length && connected(candidate)) {
        walls = candidate
        accepted = true
        break
      }
    }
    if (!accepted) throw new Error('Unable to generate connected walls')
  }
  return walls
}

export function spawn(random = Math.random, environment: Environment = combat): State {
  const walls = environment.walls ? generateWalls(random) : undefined
  const available = cells.filter((i) => !walls?.has(i))
  function pick(near?: Point) {
    const candidates = near
      ? available.filter((i) => {
          const { x, y } = position(i)
          return Math.abs(x - near.x) + Math.abs(y - near.y) <= 6
        })
      : available
    const i = candidates[Math.floor(random() * candidates.length)]
    available.splice(available.indexOf(i), 1)
    return position(i)
  }
  const agent = (facing: number) => ({
    ...pick(),
    facing,
    hp: combat.health,
    heals: combat.heals,
    damage: 0,
  })
  const state: State = {
    agents: [agent(3), agent(0)],
    enemy: { ...pick(), hp: combat.enemyHealth },
    steps: 0,
    result: 'running',
  }
  if (walls) state.walls = walls
  if (environment.plates) {
    state.plates = state.agents.map((a) => pick(a))
    state.shielded = true
  }
  return state
}

export const scalars = [
  'own_x',
  'own_y',
  'own_hp',
  'own_heals',
  'own_facing_x',
  'own_facing_y',
  'own_damage_dealt',
  'visible_enemy_hp',
  'enemy_shield_on',
] as const
export const channels = ['wall_or_boundary', 'teammate', 'enemy', 'pressure_plate'] as const
const signed = (v: number) => (v < 0 ? String(v) : '+' + v)
export const features = [
  ...scalars,
  ...channels.flatMap((channel) =>
    Array.from(
      { length: 25 },
      (_, i) =>
        'local_' + channel + '_dy' + signed(Math.floor(i / 5) - 2) + '_dx' + signed((i % 5) - 2),
    ),
  ),
]

export function observe(
  { agents, enemy, walls, plates, shielded }: State,
  index: number,
  into = new Float32Array(features.length),
) {
  if (into.length !== features.length) throw new RangeError('Wrong observation size')
  const self = agents[index],
    other = agents[1 - index]
  const { x, y, hp, heals, damage, facing } = self
  const [dx, dy] = moves[facing]
  into.set([
    x / 11,
    y / 11,
    hp / 8,
    heals / 2,
    (dx + 1) / 2,
    (dy + 1) / 2,
    damage / 20,
    distance(self, enemy) <= 2 ? enemy.hp / 20 : 0,
    Number(!!shielded),
  ])
  // North-up, row major. Independent planes can mark the same cell.
  for (let k = 0; k < 25; k++) {
    const col = x + (k % 5) - 2,
      row = y + Math.floor(k / 5) - 2
    into[9 + k] = Number(!open(col, row, walls))
    into[34 + k] = Number(other.hp > 0 && col === other.x && row === other.y)
    into[59 + k] = Number(enemy.hp > 0 && col === enemy.x && row === enemy.y)
    into[84 + k] = Number(!!plates?.some((p) => p.x === col && p.y === row))
  }
  return into
}

function proposed(a: Agent, action: number, { enemy, walls }: State) {
  if (!Number.isInteger(action) || action < 0 || action >= actions.length)
    throw new RangeError('Invalid action')
  if (action >= 4 || !a.hp) return a
  a.facing = action // Even a blocked turn changes the observation.
  const x = a.x + moves[action][0],
    y = a.y + moves[action][1]
  return open(x, y, walls) && (x !== enemy.x || y !== enemy.y) ? { x, y } : a
}

function enemyTurn({ agents, enemy, steps, walls }: State, uniform: number, target?: Point) {
  const adjacent = agents.filter((a) => a.hp > 0 && distance(a, enemy) === 1)
  if (adjacent.length) {
    adjacent[steps % adjacent.length].hp--
    return
  }
  const legal: Point[] = []
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++) {
      const x = enemy.x + dx,
        y = enemy.y + dy
      if ((dx || dy) && open(x, y, walls) && !agents.some((a) => a.x === x && a.y === y))
        legal.push({ x, y })
    }
  if (!legal.length) return
  // Interactive mode changes only the choice amongst these same legal moves.
  const cost = (p: Point, q: Point) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2
  const next = target
    ? legal.reduce((a, b) => (cost(a, target) <= cost(b, target) ? a : b))
    : legal[Math.floor(uniform * legal.length)]
  Object.assign(enemy, next)
}

export function step(
  state: State,
  choices: readonly number[],
  uniform: number,
  target?: Point,
): State {
  if (state.result !== 'running') return state
  if (choices.length !== 2 || !(uniform >= 0 && uniform < 1)) throw new RangeError('Invalid step')
  const [a, b] = state.agents.map((agent) => ({ ...agent }))
  const enemy = { ...state.enemy }
  const pa = proposed(a, choices[0], state),
    pb = proposed(b, choices[1], state)
  if (distance(pa, pb) !== 0 && (distance(pa, b) !== 0 || distance(pb, a) !== 0)) {
    Object.assign(a, pa)
    Object.assign(b, pb)
  }
  const next: State = { ...state, agents: [a, b], enemy }
  if (next.shielded && next.plates) {
    next.plates = next.plates.map((plate) => {
      const held = next.agents.some((agent) => agent.hp > 0 && distance(agent, plate) === 0)
      return { ...plate, pressedAt: held ? (plate.pressedAt ?? next.steps + 1) : undefined }
    })
    const [first, second] = next.plates.map((p) => p.pressedAt)
    if (first !== undefined && second !== undefined && Math.abs(first - second) <= 3)
      next.shielded = false
  }
  next.agents.forEach((agent, i) => {
    if (choices[i] === 5 && agent.hp > 0 && agent.hp < combat.health && agent.heals > 0) {
      agent.hp++
      agent.heals--
    }
  })
  next.agents.forEach((agent, i) => {
    if (choices[i] === 6 && agent.hp && enemy.hp && distance(agent, enemy) === 1) {
      const damage = Math.min(enemy.hp, next.shielded === false ? 2 : 1)
      enemy.hp -= damage
      agent.damage += damage
    }
  })
  if (enemy.hp) enemyTurn(next, uniform, target)
  next.steps++
  if (!enemy.hp) next.result = 'victory'
  else if (!a.hp || !b.hp) next.result = 'defeat'
  else if (next.steps >= combat.steps) next.result = 'timeout'
  return next
}
