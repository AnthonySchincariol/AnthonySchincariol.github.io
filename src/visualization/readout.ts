import i18n from '../i18n'
import { formatNumber } from '../i18n/format'
import { sizes } from './config'
import { neurons } from './network/layout'
import { channels, scalars } from './simulation/environment'
import { actionName, probability } from './simulation/simulationRenderer'
import type { Playback } from './simulation/playback'

export function readout(element: HTMLElement, world: Playback) {
  const t = i18n.getFixedT(null, 'Home')
  const number = (v: number) => formatNumber(v, i18n.language, { maximumFractionDigits: 3 })
  function describe(id: number) {
    const { layer, index } = neurons[id]
    const value = world.actor.values[layer][index]
    if (layer === 3) return [actionName(index), t('probability', { value: probability(value) })]
    if (layer)
      return [t('hidden', { layer, index: index + 1 }), t('activation', { value: number(value) })]
    if (index < 9) {
      const raw = index === 2 ? t('health', { value: Math.round(value * 8) + ' / 8' }) + ' · ' : ''
      return [t(`features.${scalars[index]}`), raw + number(value)]
    }
    const cell = index - 9
    return [
      t(`features.${channels[Math.floor(cell / 25)]}`),
      `Δx ${(cell % 5) - 2} · Δy ${(Math.floor(cell / 5) % 5) - 2} · ${number(value)}`,
    ]
  }
  let previous = ''
  return (y: number, id: number) => {
    const mode = y < 2.36 ? 'network' : y < 2.87 ? 'output' : y < 3.92 ? 'demo' : 'off'
    const key =
      mode +
      id +
      world.algorithm +
      world.selected +
      (mode === 'output' || id >= 0 ? ':' + world.actor.revision : '')
    if (key === previous) return
    previous = key
    element.hidden = mode === 'off'
    if (element.hidden) return
    element.toggleAttribute('data-inspecting', id >= 0)
    const actor = world.actor
    const [title, value] =
      id >= 0
        ? describe(id)
        : mode === 'network'
          ? [t('actor'), sizes.join(' → ')]
          : mode === 'output'
            ? [
                t('selection'),
                actionName(actor.action) + ' · ' + probability(actor.values[3][actor.action]),
              ]
            : [world.algorithm + ' · ' + t('agent', { number: world.selected + 1 }), t('arena')]
    element.firstElementChild!.textContent = title
    element.lastElementChild!.textContent = value
  }
}
