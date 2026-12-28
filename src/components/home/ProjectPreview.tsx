function Review() {
  return (
    <g transform="translate(76 55) skewY(-11)">
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${i * 31},${i * 17})`}>
          <rect width="181" height="103" rx="6" fill="url(#review-metal)" stroke="#809aa9" />
          <path d="M0 19h181" stroke="#53616b" />
          {[11, 19, 27].map((x) => (
            <circle key={x} cx={x} cy="10" r="2" fill="#809aa9" />
          ))}
          <path
            d="M26 36h62m6 0h21M26 49h19m7 0h80M26 62h46m6 0h63M26 76h77m6 0h30M26 88h49"
            strokeWidth="3"
            stroke="#89a3b5"
            opacity=".56"
          />
        </g>
      ))}
      <path d="M79 92h149v10H79z" fill="#4de4f2" opacity=".15" />
      <path d="M81 96h6m-3 -3v6m6 -3h43m7 0h63" stroke="#86f4fc" strokeWidth="2" />
      <circle cx="226" cy="118" r="18" fill="#162e38" stroke="#72ebfa" />
      <path d="m218 118 6 6 11 -12" stroke="#99f8ff" strokeWidth="3" fill="none" />
    </g>
  )
}

function Agents() {
  return (
    <g transform="translate(190 103)">
      <g transform="scale(1 .56) rotate(-30)" fill="none" stroke="#64879d">
        {[82, 113, 143].map((r) => (
          <circle key={r} r={r} opacity=".48" />
        ))}
        <path d="M-164 0H164M0-164V164" opacity=".4" />
        <circle r="126" strokeWidth="5" strokeDasharray="1 5" />
      </g>
      {[
        [51, 8, -36],
        [120, -56, 2],
        [-94, 36, -142],
        [-54, -43, -25],
        [3, 56, 171],
      ].map(([x, y, rotation], i) => (
        <g
          key={i}
          transform={`translate(${x} ${y}) rotate(${rotation})`}
          fill={i === 0 ? '#69f4ff' : '#b5cbd9'}
        >
          <path
            d="M-120 -15Q-67 14 -6 0"
            stroke="currentColor"
            color={i === 0 ? '#46e4f2' : '#b5cbd9'}
            fill="none"
            opacity=".58"
            strokeDasharray={i === 0 ? '0' : '3 4'}
          />
          <path d="M14 0 -10 9 -6 0 -10 -9 Z" />
          <path d="M14 0 -10 9 -6 0Z" fill="#07131f" opacity=".48" />
          {i === 0 && <circle r="22" stroke="#4de4f2" fill="none" />}
        </g>
      ))}
    </g>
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
    return [x * 61 * (1 - 0.28 * Math.max(0, y)) + depth * 37, y * 81 + depth * 11]
      .map((n) => n.toFixed(1))
      .join(',')
  }
  return (
    <g fill="none" stroke={smile ? '#73ecf7' : '#94aec5'} strokeWidth=".72">
      {Array.from({ length: 25 }, (_, i) => {
        const t = (i - 12) / 12
        return (
          <g key={i} opacity={0.76 - 0.32 * Math.abs(t)}>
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
    </g>
  )
}

export function ProjectPreview({ id }: { id: 'review' | 'multi' | 'transfer' }) {
  return (
    <svg viewBox="0 0 380 208" aria-hidden="true">
      {id === 'review' ? (
        <>
          <defs>
            <linearGradient id="review-metal" x2=".9" y2="1">
              <stop stopColor="#344551" />
              <stop offset="1" stopColor="#0c151d" />
            </linearGradient>
          </defs>
          <Review />
        </>
      ) : id === 'multi' ? (
        <Agents />
      ) : (
        <>
          <g transform="translate(96 104)">
            <Face smile={0} />
          </g>
          <path d="M180 104h23m-7-7 7 7-7 7" stroke="#9cb1c8" fill="none" />
          <g transform="translate(261 104)">
            <Face smile={0.81} />
          </g>
        </>
      )}
    </svg>
  )
}
