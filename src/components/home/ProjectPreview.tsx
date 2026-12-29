import { useState } from 'react'
import { useTranslation } from 'react-i18next'

function Review() {
  const { t } = useTranslation('Home')
  const [patch, show] = useState(false)
  return (
    <div className="diff">
      <code>
        for (let i = 0; i {patch ? '<' : '<='} list.length; i++) {'{'}
      </code>
      <code> render(list[i])</code>
      <code>{'}'}</code>
      <div>
        <span aria-hidden="true">↳</span> {t('annotation')}
      </div>
      <button aria-pressed={patch} onClick={() => show(!patch)}>
        {t('patch')}
      </button>
    </div>
  )
}
// Project meridians and parallels of two surfaces with different expressions.
function Face({ smile }: { smile: number }) {
  function project(u: number, v: number) {
    const x = Math.cos(v) * Math.sin(u),
      y = Math.sin(v)
    const nose = Math.exp(-45 * x * x - 21 * (y - 0.07) ** 2)
    const eyes = Math.exp(-36 * (Math.abs(x) - 0.4) ** 2 - 66 * (y + 0.18) ** 2)
    const lips = Math.exp(-118 * (y - 0.46 + smile * x * x) ** 2 - 7 * x * x)
    const depth = Math.cos(u) * Math.cos(v) + 0.36 * nose - 0.18 * eyes + 0.15 * lips
    return [
      x * 61 * (1 - 0.28 * Math.max(0, y)) + depth * 24,
      y * 81 + depth * 11 - smile * 18 * x * x * Math.exp(-18 * (y - 0.48) ** 2),
    ]
      .map((n) => n.toFixed(1))
      .join(',')
  }
  return (
    <g fill="none" stroke={smile ? '#73ecf7' : '#94aec5'} strokeWidth=".72">
      {Array.from({ length: 25 }, (_, i) => {
        const t = (i - 12) / 12
        return (
          <g key={i} opacity={0.59 - 0.22 * Math.abs(t)}>
            <polyline
              points={Array.from({ length: 45 }, (_, j) => project((j - 22) / 13, t * 1.43)).join(
                ' ',
              )}
            />
            <polyline
              points={Array.from({ length: 45 }, (_, j) => project(t * 1.7, (j - 22) / 15)).join(
                ' ',
              )}
            />
          </g>
        )
      })}
      <g strokeWidth="1.25" strokeLinecap="round" fill="#0a1016">
        <path
          d={`M-17 -8 Q-8 ${-13 - smile * 5} 6 -6 Q-4 0 -17 -8 M36 -6 Q47 ${-13 - smile * 5} 57 -9 Q46 -1 36 -6`}
        />
        <path
          d={`M-19 -19 Q-5 ${-26 - smile * 4} 7 -17 M35 -17 Q45 ${-26 - smile * 4} 58 -21`}
          fill="none"
        />
        <path
          d={`M1 ${46 - 12 * smile} Q23 ${44 + 9 * smile} 46 ${45 - 12 * smile} Q25 ${51 + 18 * smile} 1 ${46 - 12 * smile}Z`}
        />
        <path d="M23 1 31 20 22 24 14 20" fill="none" />
        <circle cx="1" cy={46 - 12 * smile} r="2" />
        <circle cx="46" cy={45 - 12 * smile} r="2" />
      </g>
    </g>
  )
}

function Transfer() {
  const { t } = useTranslation('Home')
  const [amount, set] = useState(0.84)
  return (
    <div className="faces">
      <svg viewBox="0 0 380 208" aria-hidden="true">
        <g transform="translate(88 104)">
          <Face smile={0} />
        </g>
        <path d="M180 104h23m-7-7 7 7-7 7" stroke="#9cb1c8" fill="none" />
        <g transform="translate(269 104)">
          <Face smile={amount} />
        </g>
      </svg>
      <label>
        {t('expression')}
        <input
          type="range"
          min="0"
          max="1"
          step=".01"
          value={amount}
          onChange={(e) => set(e.target.valueAsNumber)}
        />
      </label>
    </div>
  )
}

function Engine() {
  const { t } = useTranslation('Home')
  const [show, set] = useState(true)
  return (
    <div className="platform">
      <svg viewBox="0 0 520 285" fill="none" aria-hidden="true">
        <defs>
          <pattern id="platform-tile" width="20" height="20" patternUnits="userSpaceOnUse">
            <rect x="1" y="1" width="18" height="18" fill="#1b262f" />
            <path d="M1 18V1H18" stroke="#36414c" />
          </pattern>
        </defs>
        <path d="M0 250 74 140 125 183 192 95 275 190 378 55 520 182V285H0Z" fill="#11191f" />
        {[
          [0, 200, 140],
          [200, 240, 60],
          [320, 160, 100],
          [460, 100, 60],
        ].map(([x, y, width]) => (
          <g key={x}>
            <rect x={x} y={y} width={width} height={285 - y} fill="url(#platform-tile)" />
            <path d={'M' + x + ' ' + y + 'h' + width} stroke="#95aab7" strokeWidth="3" />
          </g>
        ))}
        <g fill="#a4dce5">
          <path d="M232 65h24v6h6v18h-6v6h-24v-6h-6V71h6z" />
          <path d="M233 74h22v9h-22z" fill="#152e35" />
          <path d="M244 76h3v5h-3zM250 76h3v5h-3z" fill="white" />
          <path d="M230 90h9v9h-14v-5h5zM251 90h9v5h5v4h-14z" />
        </g>
        {show && (
          <g stroke="#5ce7ef">
            <path d="M110 200Q239 18 369 160" strokeDasharray="4 5" />
            <rect x="221" y="61" width="48" height="39" />
            <path d="M0 200H140V285M320 285V160H420V285M244 103V239" strokeDasharray="3 3" />
            <circle cx="369" cy="160" r="4" fill="#5ce7ef" />
          </g>
        )}
      </svg>
      <button aria-pressed={show} onClick={() => set(!show)}>
        {t('trajectory')}
      </button>
    </div>
  )
}

export const previews = { review: Review, transfer: Transfer, engine: Engine }
