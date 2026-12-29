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
}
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

export function spawn(random = Math.random): State {
  const cells = Array.from({ length: combat.size ** 2 }, (_, i) => i)
  function pick() {
    const [i] = cells.splice(Math.floor(random() * cells.length), 1)
    return { x: i % combat.size, y: Math.floor(i / combat.size) }
  }
  const agent = (facing: number) => ({
    ...pick(),
    facing,
    hp: combat.health,
    heals: combat.heals,
    damage: 0,
  })
  return {
    agents: [agent(3), agent(0)],
    enemy: { ...pick(), hp: combat.enemyHealth },
    steps: 0,
    result: 'running',
  }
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
  { agents, enemy }: State,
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
    0,
  ])
  // North-up, row major. Independent planes can mark the same cell.
  for (let k = 0; k < 25; k++) {
    const col = x + (k % 5) - 2,
      row = y + Math.floor(k / 5) - 2
    into[9 + k] = Number(!inside(col, row))
    into[34 + k] = Number(other.hp > 0 && col === other.x && row === other.y)
    into[59 + k] = Number(enemy.hp > 0 && col === enemy.x && row === enemy.y)
    into[84 + k] = 0
  }
  return into
}

function proposed(a: Agent, action: number, enemy: Point) {
  if (!Number.isInteger(action) || action < 0 || action >= actions.length)
    throw new RangeError('Invalid action')
  if (action >= 4 || !a.hp) return a
  a.facing = action // Even a blocked turn changes the observation.
  const x = a.x + moves[action][0],
    y = a.y + moves[action][1]
  return inside(x, y) && (x !== enemy.x || y !== enemy.y) ? { x, y } : a
}

function enemyTurn({ agents, enemy, steps }: State, uniform: number, target?: Point) {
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
      if ((dx || dy) && inside(x, y) && !agents.some((a) => a.x === x && a.y === y))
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
  const pa = proposed(a, choices[0], enemy),
    pb = proposed(b, choices[1], enemy)
  if (distance(pa, pb) !== 0 && (distance(pa, b) !== 0 || distance(pb, a) !== 0)) {
    Object.assign(a, pa)
    Object.assign(b, pb)
  }
  const next: State = { ...state, agents: [a, b], enemy }
  next.agents.forEach((agent, i) => {
    if (choices[i] === 5 && agent.hp > 0 && agent.hp < combat.health && agent.heals > 0) {
      agent.hp++
      agent.heals--
    }
  })
  next.agents.forEach((agent, i) => {
    if (choices[i] === 6 && agent.hp && enemy.hp && distance(agent, enemy) === 1) {
      enemy.hp--
      agent.damage++
    }
  })
  if (enemy.hp) enemyTurn(next, uniform, target)
  next.steps++
  if (!enemy.hp) next.result = 'victory'
  else if (!a.hp || !b.hp) next.result = 'defeat'
  else if (next.steps >= combat.steps) next.result = 'timeout'
  return next
}
