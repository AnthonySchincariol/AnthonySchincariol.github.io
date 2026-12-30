import i18n from '../i18n'
import { formatNumber } from '../i18n/format'
import { sizes, view } from './config'
import { neurons } from './network/layout'
import { channels, scalars } from './simulation/environment'
import { actionName, probability } from './simulation/simulationRenderer'
import type { Playback } from './simulation/playback'

export function readout(element: HTMLElement, world: Playback) {
  const t = i18n.getFixedT(null, 'Home')
  const number = (v: number) => formatNumber(v, i18n.language, { maximumFractionDigits: 3 })
  const labels = [
    t('inputLayer'),
    t('hiddenLayer', { number: '01' }),
    t('hiddenLayer', { number: '02' }),
    t('outputLayer'),
  ]
  function describe(id: number) {
    const { layer, index } = neurons[id]
    const value = world.actor.values[layer][index]
    if (layer === 3) return [actionName(index), t('probability', { value: probability(value) })]
    if (layer)
      return [
        t('hidden', { layer: labels[layer], index: index + 1 }),
        t('activation', { value: number(value) }),
      ]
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
  const inspection = element.querySelector('small')!
  const title = element.querySelector('strong')!
  const detail = element.lastElementChild!
  let previous = ''
  return (y: number, id: number) => {
    // Follow the hero fade, the two plane crossings and the About exit.
    const layer = y < 0.14 ? -1 : y < 0.82 ? 0 : y < 1.14 ? 1 : y < view.aboutEnd + 0.19 ? 2 : 3
    const simulation = y >= view.demoStart - 0.03
    const key = [layer, simulation, id, id >= 0 && world.actor.revision].join(':')
    if (key === previous) return
    previous = key
    element.toggleAttribute('data-inspecting', id >= 0)
    const neuron = id >= 0 ? describe(id) : null
    inspection.textContent = simulation && neuron ? neuron.join(' · ') : ''
    if (neuron && !simulation) {
      const [name, value] = neuron
      title.textContent = name
      detail.textContent = value
    } else {
      title.textContent = labels[layer] ?? t('actor')
      detail.replaceChildren()
      sizes.forEach((size, index) => {
        if (index) detail.append(' → ')
        const count = document.createElement(index === layer ? 'b' : 'span')
        count.textContent = number(size)
        detail.append(count)
      })
    }
  }
}
