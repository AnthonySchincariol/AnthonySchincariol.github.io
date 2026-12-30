import { useTranslation } from 'react-i18next'
import { useId } from 'react'
import type { Experience } from './useExperience'
import { algorithms } from '../../visualization/network/models'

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

function Board() {
  const { t } = useTranslation('Home')
  const id = useId()
  return (
    <div className="board">
      <svg viewBox="0 0 600 600" role="img" aria-label={t('grid')}>
        <defs>
          <pattern id={id} patternUnits="userSpaceOnUse" width="50" height="50">
            <path d="M0 50V0H50" fill="none" stroke="#35414c" strokeWidth="1.5" />
            <path d="M0 4V0H4" fill="none" stroke="#697884" strokeWidth="2" />
          </pattern>
        </defs>
        <rect width="600" height="600" fill={'url(#' + id + ')'} stroke="#495865" strokeWidth="2" />
        <path
          d="M0 24V0H24M576 0H600V24M0 576V600H24M576 600H600V576"
          fill="none"
          stroke="#bccad3"
          strokeWidth="4"
        />
        {[0, 1, 2].map((i) => (
          <g key={i} className="piece">
            <path className="strike" stroke="currentColor" strokeWidth="3" />
            <circle className="pulse" r="21" fill="none" stroke="currentColor" />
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

function ExpandedBoard() {
  const { t } = useTranslation('Home')
  return (
    <div className="board-panel">
      <div className="board-head">
        <span data-step="" />
        <span data-result="" />
      </div>
      <Board />
      <div className="team">
        {[0, 1, 2].map((i) => (
          <div key={i} data-unit="">
            <span>{i === 2 ? t('enemy') : t('agent', { number: i + 1 })}</span>
            <b />
            {i !== 2 && <small />}
          </div>
        ))}
      </div>
    </div>
  )
}

export function Simulation({ control: c }: { control: Experience }) {
  const { t } = useTranslation('Home')
  return (
    <div className="demo-shell wrap">
      <div className="inline-demo live-only">
        <Board />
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
  const { t } = useTranslation('Home')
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
        <ExpandedBoard />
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
        <button onClick={c.toggle}>{c.paused ? t('resume') : t('pause')}</button>
        <button onClick={c.restart}>{t('restart')}</button>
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
      <Pathways />
    </dialog>
  )
}
