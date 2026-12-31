import i18n from '../../i18n'
import { smooth } from '../config'
import type { Playback } from './playback'
import { isPlatePressed, position, type Point, type State } from './environment'

const t = i18n.getFixedT(null, 'Home')
const actionKeys = ['0', '1', '2', '3', '4', '5', '6'] as const
export const actionName = (index: number) => t(`actions.${actionKeys[index]}`)
export const probability = (p: number) =>
  new Intl.NumberFormat(i18n.language, { style: 'percent', maximumFractionDigits: 1 }).format(p)

function pathway(group: SVGGElement) {
  const path = group.querySelector('path')!,
    pulse = group.querySelector('circle')!
  return (from: Point, to: Point, phase: number, active: boolean) => {
    const dx = to.x - from.x,
      dy = to.y - from.y
    path.setAttribute('d', `M${from.x} ${from.y}l${dx} ${dy}`)
    group.classList.toggle('lit', active)
    pulse.setAttribute('cx', String(from.x + dx * phase))
    pulse.setAttribute('cy', String(from.y + dy * phase))
  }
}

export function contactPaths(root: HTMLElement) {
  const labels = Array.from(root.querySelectorAll<HTMLElement>('[data-route]'))
  const svg = root.querySelector<SVGSVGElement>('#contact svg')!
  const lines = Array.from(svg.querySelectorAll('g'), pathway)
  return (project: (id: number) => Point, ids: number[], selected: number, time: number) => {
    const origin = svg.getBoundingClientRect()
    labels.forEach((label, i) => {
      const rect = label.getBoundingClientRect()
      const end = project(ids[i])
      lines[i](
        {
          x: (i % 2 ? rect.left - 14 : rect.right + 14) - origin.left,
          y: rect.top + rect.height * 0.36 - origin.top,
        },
        { x: end.x - origin.left, y: end.y - origin.top },
        time % 1,
        i === selected,
      )
    })
  }
}

function piece(element: SVGGElement, i: number) {
  const hp = element.querySelector('.hp')!,
    facing = element.querySelector('.facing')
  const pulse = element.querySelector('.pulse')!,
    heal = element.querySelector('.heal')!
  const strike = element.querySelector('.strike')!
  return (world: Playback) => {
    const { state, previous, phase } = world
    const a = state.agents[i] ?? state.enemy,
      b = previous.agents[i] ?? previous.enemy
    const mix = smooth(0, 0.48, phase)
    const x = 25 + 50 * (b.x + (a.x - b.x) * mix),
      y = 25 + 50 * (b.y + (a.y - b.y) * mix)
    element.setAttribute('transform', `translate(${x} ${y})`)
    element.classList.toggle('chosen', world.selected === i)
    const health = a.hp / (i === 2 ? 20 : 8)
    hp.setAttribute('stroke-dasharray', health + ' ' + (1 - health))
    const flash = 1 - smooth(0.24, 0.9, phase)
    const agent = state.agents[i],
      before = previous.agents[i]
    const cured = agent && agent.heals < before.heals
    facing?.setAttribute('transform', 'rotate(' + [0, 90, -90, 180][agent.facing] + ')')
    heal.setAttribute('opacity', String(cured ? flash : 0))
    facing?.setAttribute('opacity', String(cured ? 1 - flash : 1))
    const hit = a.hp < b.hp || cured
    pulse.setAttribute('opacity', String(hit ? flash : 0))
    pulse.setAttribute('r', String(20 + phase * 13))
    const victim = agent
      ? agent.damage > before.damage
        ? state.enemy
        : null
      : state.agents.find(
          (v, j) =>
            v.hp < previous.agents[j].hp ||
            (v.heals < previous.agents[j].heals && v.hp === previous.agents[j].hp),
        )
    strike.setAttribute(
      'd',
      victim ? `M0 0L${25 + 50 * victim.x - x} ${25 + 50 * victim.y - y}` : '',
    )
    strike.setAttribute('opacity', String(flash))
    return { x, y }
  }
}

function terrain(board: HTMLElement) {
  const walls = board.querySelector('.walls')!
  const plates = board.querySelectorAll('.plate')
  const shield = board.querySelector('.shield')!
  // The SVG survives a switch to the reduced-motion fallback and back.
  let layout: State['walls'] | null = null
  return (state: State) => {
    if (state.walls !== layout) {
      layout = state.walls
      walls.setAttribute(
        'd',
        Array.from(layout ?? [], (index) => {
          const { x, y } = position(index)
          return `M${50 * x} ${50 * y}h50v50h-50Z`
        }).join(''),
      )
    }
    plates.forEach((el, index) => {
      const plate = state.plates?.[index]
      el.setAttribute('display', plate ? 'inline' : 'none')
      if (!plate) return
      el.setAttribute('transform', `translate(${25 + 50 * plate.x} ${25 + 50 * plate.y})`)
      el.classList.toggle('pressed', isPlatePressed(state, plate))
      el.classList.toggle('activated', !state.shielded)
    })
    shield.setAttribute('display', state.shielded ? 'inline' : 'none')
  }
}

// The two layouts subscribe to the same playback. Only the visible board is
// advanced. DOM text changes once per decision, never on the React render path.
export function simulationRenderer(panel: HTMLElement) {
  const board = panel.querySelector<HTMLElement>('.board')!
  const drawTerrain = terrain(board)
  const pieces = Array.from(board.querySelectorAll<SVGGElement>('.piece'), piece)
  const units = Array.from(panel.querySelectorAll<HTMLElement>('[data-unit]'))
  const odds = Array.from(panel.querySelectorAll<HTMLElement>('[data-action]'))
  const svg = panel.querySelector<SVGSVGElement>('.pathways')!
  const signal = pathway(svg.querySelector('g')!)
  const label = panel.querySelector<HTMLElement>('[data-step]')
  const result = panel.querySelector<HTMLElement>('[data-result]')
  let last = '',
    lastState: Playback['state'] | undefined
  return (world: Playback, output: Point) => {
    const { state, actor, selected } = world
    const key = world.algorithm + selected
    if (state !== lastState) drawTerrain(state)
    const changed = state !== lastState || key !== last
    lastState = state
    last = key
    if (label && result && changed) {
      label.textContent = t('step', { value: state.steps })
      result.textContent =
        state.result === 'running'
          ? t('agent', { number: selected + 1 }) + ' · ' + actionName(actor.action)
          : t(state.result)
      units.forEach((el, i) => {
        const agent = state.agents[i]
        const value = agent ? agent.hp + ' / 8' : state.enemy.hp + ' / 20'
        el.querySelector('b')!.textContent = t('health', { value })
        el.classList.toggle('chosen', selected === i)
        el.querySelector('small')!.textContent = agent
          ? t('heals', { value: agent.heals })
          : state.plates
            ? t(state.shielded ? 'shieldOn' : 'shieldOff')
            : ''
      })
      odds.forEach((el, i) => {
        const p = actor.values[3][i]
        el.querySelector('b')!.textContent = probability(p)
        el.style.setProperty('--p', 100 * p + '%')
        el.classList.toggle('selected', actor.action === i)
      })
    }
    const origin = svg.getBoundingClientRect(),
      rect = board.getBoundingClientRect()
    pieces.forEach((draw, i) => {
      const point = draw(world)
      if (i === selected) {
        signal(
          { x: output.x - origin.left, y: output.y - origin.top },
          {
            x: rect.left - origin.left + (point.x * rect.width) / 600,
            y: rect.top - origin.top + (point.y * rect.height) / 600,
          },
          smooth(0.15, 0.96, world.phase),
          state.result === 'running',
        )
      }
    })
  }
}
