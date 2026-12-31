import { useTranslation } from 'react-i18next'
import { useId, useState } from 'react'
import { formatNumber } from '../../i18n/format'
import type { Experience } from './useExperience'
import { algorithms } from '../../visualization/network/models'
import { environments } from '../../visualization/simulation/environment'

export function Pathways({ count = 1 }: { count?: number }) {
  return (
    <svg className="pathways" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <g key={i}>
          <path />
          <circle r="3" />
        </g>
      ))}
    </svg>
  )
}

function EnvironmentPicker({ control: c }: { control: Experience }) {
  const { t, i18n } = useTranslation('Home')
  const description = useId()
  const [showInfo, setShowInfo] = useState(false)
  const loading = c.loadState === 'loading'
  const name = t('environment', { number: formatNumber(c.environment + 1, i18n.language) })
  function arrow(direction: 1 | -1) {
    return (
      <button
        className="cycle"
        aria-label={direction < 0 ? t('previousEnvironment') : t('nextEnvironment')}
        aria-disabled={loading}
        onClick={() => void c.cycle(direction)}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <path
            d="M3 10h14m-6-6 6 6-6 6"
            transform={direction < 0 ? 'rotate(180 10 10)' : undefined}
          />
        </svg>
      </button>
    )
  }
  return (
    <div className="environment-picker" role="group" aria-label={t('selectEnvironment')}>
      {arrow(-1)}
      <span aria-live="polite">{loading ? t('loading') : name}</span>
      <span
        className="environment-info"
        onMouseEnter={() => setShowInfo(true)}
        onMouseLeave={() => setShowInfo(false)}
      >
        <button
          aria-label={t('environmentInfo')}
          aria-describedby={description}
          onFocus={() => setShowInfo(true)}
          onClick={() => setShowInfo(true)}
          onBlur={() => setShowInfo(false)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && showInfo) {
              event.preventDefault()
              setShowInfo(false)
            }
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="8.3" />
            <path d="M10 9v5" strokeLinecap="round" />
            <circle cx="10" cy="6" r="1" fill="currentColor" stroke="none" />
          </svg>
        </button>
        <span id={description} role="tooltip" hidden={!showInfo}>
          {t(`environments.${environments[c.environment].id}`)}
        </span>
      </span>
      {arrow(1)}
      {c.loadState === 'error' && !showInfo && <span role="alert">{t('environmentError')}</span>}
    </div>
  )
}

function Board({ environment }: { environment: number }) {
  const { t } = useTranslation('Home')
  const id = useId()
  return (
    <div className="board">
      <svg
        viewBox="0 0 600 600"
        role="img"
        aria-label={t('grid') + ' ' + t(`environments.${environments[environment].id}`)}
      >
        <defs>
          <pattern id={id} patternUnits="userSpaceOnUse" width="50" height="50">
            <path d="M0 50V0H50" fill="none" stroke="#35414c" strokeWidth="1.5" />
            <path d="M0 4V0H4" fill="none" stroke="#697884" strokeWidth="2" />
          </pattern>
          <pattern id={id + '-wall'} patternUnits="userSpaceOnUse" width="50" height="50">
            <rect
              x="2"
              y="2"
              width="46"
              height="46"
              rx="4"
              fill="#455667"
              stroke="#8396a6"
              strokeWidth="1.5"
            />
            <path d="M6 5H44" stroke="#afc0cc" strokeWidth="2" />
            <path d="M10 30 30 10M15 39 39 15M29 39 39 29" stroke="#64798b" strokeWidth="3" />
          </pattern>
        </defs>
        <rect width="600" height="600" fill={'url(#' + id + ')'} stroke="#495865" strokeWidth="2" />
        <path
          d="M0 24V0H24M576 0H600V24M0 576V600H24M576 600H600V576"
          fill="none"
          stroke="#bccad3"
          strokeWidth="4"
        />
        <path className="walls" fill={'url(#' + id + '-wall)'} />
        {[0, 1].map((index) => (
          <g
            key={index}
            className="plate"
            display="none"
            stroke="currentColor"
            strokeWidth="2.5"
            fill="none"
          >
            <rect
              x="-21"
              y="-21"
              width="42"
              height="42"
              rx="6"
              fill="currentColor"
              fillOpacity=".14"
            />
            <path d="M-13 -6V-13H-6M6 -13H13V-6M13 6V13H6M-6 13H-13V6" />
            <circle r="5" fill="currentColor" />
          </g>
        ))}
        {[0, 1, 2].map((i) => (
          <g key={i} className="piece">
            <path className="strike" stroke="currentColor" strokeWidth="3" />
            <circle className="pulse" r="21" fill="none" stroke="currentColor" />
            {i === 2 && (
              <path
                className="shield"
                display="none"
                d="M0-24 21-13V12L0 24-21 12V-13Z"
                stroke="#c1a7ff"
                strokeWidth="3"
                fill="#7754c2"
              />
            )}
            <circle r="18" fill="#0a1118" stroke="#34424d" />
            <circle
              className="hp"
              r="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              pathLength="1"
              transform="rotate(-90)"
            />
            {i === 2 ? (
              <path
                d="M0-13 12 0 0 13-12 0Z M0-5-5 0 0 5 5 0Z"
                fill="currentColor"
                fillRule="evenodd"
              />
            ) : (
              <path className="facing" d="M0-13 11 10 0 5-11 10Z" fill="currentColor" />
            )}
            <path className="heal" d="M-7 0H7M0-7V7" stroke="#96f7be" strokeWidth="4" />
          </g>
        ))}
      </svg>
    </div>
  )
}

function Algorithm({ control: c }: { control: Experience }) {
  const { t } = useTranslation('Home')
  return (
    <div className="switch" role="group" aria-label={t('algorithm')}>
      {algorithms.map((algorithm) => (
        <button
          key={algorithm}
          disabled={algorithm === 'IPPO' && !c.hasIPPO}
          aria-pressed={algorithm === c.algorithm}
          onClick={() => c.change({ algorithm })}
        >
          {algorithm}
          {algorithm === 'IPPO' && !c.hasIPPO ? ' · ' + t('unavailable') : ''}
        </button>
      ))}
    </div>
  )
}

function ExpandedBoard({ control: c }: { control: Experience }) {
  const { t } = useTranslation('Home')
  return (
    <div className="board-panel">
      <div className="board-head">
        <span data-step="" />
        <span data-result="" />
      </div>
      <Board environment={c.environment} />
      <div className="team">
        {[0, 1, 2].map((i) => (
          <div key={i} data-unit="">
            <span>{i === 2 ? t('enemy') : t('agent', { number: i + 1 })}</span>
            <b />
            <small />
          </div>
        ))}
      </div>
      <div className="enemy-control">
        <label>
          <input
            type="checkbox"
            checked={c.interactive}
            onChange={(e) => c.change({ interactive: e.target.checked })}
          />
          {t('control')}
        </label>
        <span>{c.interactive ? t('manual') : t('auto')}</span>
      </div>
    </div>
  )
}

export function Simulation({ control: c }: { control: Experience }) {
  const { t } = useTranslation('Home')
  return (
    <div className="demo-shell wrap">
      <div className="inline-demo live-only">
        <Board environment={c.environment} />
        <EnvironmentPicker control={c} />
        <Pathways />
      </div>
      <div className="copy">
        <span className="caption">{t('study')}</span>
        <h2>{t('question')}</h2>
        <div className="offline">
          <p>{t('fallback')}</p>
          {c.failed && <p role="status">{t('error')}</p>}
        </div>
        <div className="live-only">
          <p>{t('premise')}</p>
          {c.hasIPPO && <p>{t('compare')}</p>}
          <div className="demo-tools">
            <Algorithm control={c} />
            <button
              className="expand-simulation"
              aria-haspopup="dialog"
              onClick={() => c.expand(true)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M2 8V2H8 M12 2H18V8 M18 12V18H12 M8 18H2V12" />
              </svg>
              {t('expand')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Inspector({ control: c }: { control: Experience }) {
  const { t, i18n } = useTranslation('Home')
  const speed = formatNumber(c.speed, i18n.language) + '×'
  return (
    <dialog
      aria-labelledby="inspection-title"
      onCancel={(e) => {
        e.preventDefault()
        c.expand(false)
      }}
    >
      <div className="inspect-top">
        <h2 id="inspection-title">{t('arena')}</h2>
        <Algorithm control={c} />
        <div className="switch" role="group" aria-label={t('selected')}>
          {[0, 1].map((selected) => (
            <button
              key={selected}
              aria-pressed={selected === c.selected}
              onClick={() => c.change({ selected })}
            >
              {t('agent', { number: selected + 1 })}
            </button>
          ))}
        </div>
        <button className="close" aria-label={t('close')} onClick={() => c.expand(false)}>
          ×
        </button>
      </div>
      <div className="inspect-body">
        <ExpandedBoard control={c} />
        <div className="decision">
          <div className="inspect-network" role="img" aria-label={t('actor')} />
          <p>{t('legend')}</p>
          <h3>{t('odds')}</h3>
          <div className="probabilities">
            {(['0', '1', '2', '3', '4', '5', '6'] as const).map((i) => (
              <div key={i} data-action="">
                <span>{t(`actions.${i}`)}</span>
                <i />
                <b />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="inspect-bottom">
        <EnvironmentPicker control={c} />
        <div className="playback">
          <button
            onClick={c.toggle}
            aria-label={c.paused ? t('resume') : t('pause')}
            title={c.paused ? t('resume') : t('pause')}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
              <path d={c.paused ? 'M4 2l11 7-11 7z' : 'M4 3h3v12H4zm7 0h3v12h-3z'} />
            </svg>
          </button>
          <button
            onClick={c.singleStep}
            disabled={!c.paused || c.finished}
            aria-label={t('singleStep')}
            title={t('singleStep')}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
              <path d="M2 2l10 7-10 7zM13 2h2v14h-2z" />
            </svg>
          </button>
          <button onClick={c.restart} aria-label={t('restart')} title={t('restart')}>
            <svg
              width="19"
              height="19"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M3 2v6h6M3.3 8a7 7 0 1 1 .5 5" />
            </svg>
          </button>
          <button onClick={c.newScenario}>{t('newScenario')}</button>
        </div>
        <label className="speed">
          {t('speed')}
          <input
            type="range"
            aria-label={t('speed')}
            aria-valuetext={speed}
            min="0.25"
            max="4"
            step="0.25"
            value={c.speed}
            onChange={(e) => c.change({ speed: e.target.valueAsNumber })}
          />
          <b>{speed}</b>
        </label>
      </div>
      <Pathways />
    </dialog>
  )
}
