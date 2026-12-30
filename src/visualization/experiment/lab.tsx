import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { useTranslation } from 'react-i18next'
import i18n from '../../i18n'
import { formatNumber } from '../../i18n/format'
import en from '../../i18n/locales/en/neuronLab.json'
import fr from '../../i18n/locales/fr/neuronLab.json'
import es from '../../i18n/locales/es/neuronLab.json'
import { variants } from './variants'
import {
  comparisonDraws,
  connections,
  defaults,
  designs,
  options,
  type Connection,
  type Design,
  type Parameter,
  type Settings,
} from './options'
import './lab.css'

const translations = { 'en-CA': en, 'fr-CA': fr, 'es-ES': es } satisfies Record<string, typeof en>
for (const [locale, labels] of Object.entries(translations))
  i18n.addResourceBundle(locale, 'NeuronLab', labels)

type Selection = ReturnType<typeof options>
type Apply = ReturnType<typeof variants>['set']

function Panel({ initial, apply }: { initial: Selection; apply: Apply }) {
  const { t } = useTranslation('NeuronLab')
  const [visible, show] = useState(false)
  const [design, choose] = useState(initial.design)
  const [visibility, connect] = useState(initial.visibility)
  const [materials, save] = useState<Record<Design, Settings>>(defaults)
  const panel = useRef<HTMLElement>(null)
  const previous = useRef<HTMLElement | null>(null)
  function hide() {
    show(false)
    previous.current?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (visible) panel.current?.focus({ preventScroll: true })
    function toggle(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
      )
        return
      const target = event.target
      if (
        event.key === 'Escape' &&
        visible &&
        target instanceof Node &&
        panel.current?.contains(target)
      ) {
        event.preventDefault()
        hide()
        return
      }
      if (
        event.key.toLowerCase() !== 'n' ||
        (target instanceof HTMLElement &&
          (target.isContentEditable ||
            target.closest('input,select,textarea,[role="textbox"],[role="combobox"]')))
      )
        return
      event.preventDefault()
      event.stopPropagation()
      if (visible) hide()
      else {
        previous.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null
        show(true)
      }
    }
    window.addEventListener('keydown', toggle, true)
    return () => window.removeEventListener('keydown', toggle, true)
  }, [visible])
  if (!visible) return null
  const material = materials[design]
  function tune(settings: Settings) {
    save({ ...materials, [design]: settings })
    apply(design, visibility, settings)
  }
  return (
    <aside
      className="neuron-lab"
      aria-label={t('title')}
      tabIndex={-1}
      ref={panel}
      onPointerMove={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div>
        <strong>{t('title')}</strong>
        <button onClick={hide} aria-label={t('hide')}>
          ×
        </button>
      </div>
      <label>
        {t('design')}
        <select
          value={design}
          onChange={(event) => {
            const next = event.target.value as Design
            choose(next)
            apply(next, visibility, materials[next])
          }}
        >
          {designs.map((key, i) => (
            <option key={key} value={key}>
              {'0ABCDE'[i]} · {t(key)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('visibility')}
        <select
          value={visibility}
          onChange={(event) => {
            const next = event.target.value as Connection
            connect(next)
            apply(design, next, material)
          }}
        >
          {connections.map((key) => (
            <option key={key} value={key}>
              {t(key)}
            </option>
          ))}
        </select>
      </label>
      {(Object.keys(material) as Parameter[]).map((key) => (
        <label key={key}>
          {t(key)} <span>{formatNumber(material[key]!, i18n.language, { style: 'percent' })}</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={material[key]}
            onChange={(e) => tune({ ...material, [key]: e.currentTarget.valueAsNumber })}
          />
        </label>
      ))}
      {design !== 'original' && (
        <button onClick={() => tune(defaults[design])}>{t('reset')}</button>
      )}
    </aside>
  )
}

export function createLab(search: string) {
  const initial = options(search)
  const host = document.createElement('div')
  host.style.display = 'contents'
  return {
    random: initial.frozen ? comparisonDraws() : undefined,
    frozen: initial.frozen,
    variants,
    move(parent: HTMLElement) {
      parent.append(host)
    },
    mount(set: Apply, schedule: () => void, signal: AbortSignal) {
      const apply: Apply = (...args) => {
        set(...args)
        schedule()
      }
      set(initial.design, initial.visibility, defaults[initial.design])
      document.body.append(host)
      const root = createRoot(host)
      root.render(<Panel initial={initial} apply={apply} />)
      signal.addEventListener('abort', () => {
        host.remove()
        queueMicrotask(() => root.unmount())
      })
    },
  }
}
export type Lab = ReturnType<typeof createLab>
