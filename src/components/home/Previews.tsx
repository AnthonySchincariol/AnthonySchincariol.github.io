export function Landscape() {
  return (
    <svg viewBox="0 0 180 108" shapeRendering="crispEdges">
      <defs>
        <linearGradient id="dusk" x2="0" y2="1">
          <stop stopColor="#362c52" />
          <stop offset=".42" stopColor="#ba6374" />
          <stop offset=".64" stopColor="#ffae69" />
          <stop offset="1" stopColor="#603f63" />
        </linearGradient>
        <path
          id="fir"
          d="M0 0h1v4h1v3h1v2H2v2h2v3H2v1h2v2h2v3H1v4h-2v-4h-4v-3h2v-2h2v-1h-2v-3h2V9h-1V7h1V4h1z"
        />
      </defs>
      <rect width="180" height="108" fill="url(#dusk)" />
      <g fill="#ffe8bd">
        <path d="M17 9h1v1h-1zM49 21h1v1h-1zM82 8h1v1h-1zM131 17h1v1h-1zM157 29h1v1h-1zM29 22h1v5h-1zm-2 2h5v1h-5zM65 12h1v3h-1zm-1 1h3v1h-3zM146 8h1v5h-1zm-2 2h5v1h-5z" />
        <path
          className="sun"
          d="M98 24h12v2h5v3h3v4h3v5h2v8H85v-8h2v-5h3v-4h3v-3h5zM85 47h38v4H85zm2 6h34v3H87zm4 6h26v2H91z"
        />
      </g>
      <path
        fill="#ffac88"
        d="M0 34h19v-2h12v2h9v2H0zm51 6h16v-2h7v2h22v2H51zm72-9h17v-3h12v3h21v2h-50z"
      />
      <path
        fill="#894561"
        d="M0 45h20v4h11v3h12v-5h9v-5h8v4h6v4h8v3h9v5h6v3h7v3h17v-4h7v-3h6v-5h7v-3h9v-4h12v3h13v-6h13v30H0z"
      />
      <path
        fill="#513450"
        d="M0 32h9v6h9v5h8v5h7v6h10v4h9v-3h9v3h5v4h9v3h8v4h10v3H0zm180 11h-13v5h-11v6h-8v5h-10v4h-6v3h-10v3h-9v3h67z"
      />
      <path
        fill="#ffce86"
        d="M90 72h29v1H90zm7 3h15v1H97zm-10 3h16v1H87zm20 0h17v1h-17zm-13 4h21v1H94zm6 4h8v1h-8zm-13 3h11v1H87zm15 1h15v1h-15zm-10 5h18v1H92z"
      />
      <path
        fill="#874960"
        d="M0 73h59v2H0zm43 4h36v1H43zm14 5h35v2H57zm61-1h62v2h-62zm9-6h53v2h-53zM43 92h31v2H43z"
      />
      <g fill="#302543">
        <path d="M0 57h22v4h9v7h9v3h10v3h9v3h9v2H0zm180 5h-23v4h-8v6h-14v4h-9v3h54z" />
        {Array.from({ length: 13 }, (_, i) => (
          <use
            key={i}
            href="#fir"
            transform={`translate(${i < 7 ? i * 7 : 180 - (i - 7) * 7} ${48 + (i % 7) * 3}) scale(.55)`}
          />
        ))}
      </g>
      <g fill="#191a30">
        <path d="M0 77h18v4h14v4h7v3h13v4h12v5h12v4h11v5h32v-5h10v-7h9v-4h11v-6h31v24H0z" />
        <use href="#fir" transform="translate(8 23) scale(2.6)" />
        <use href="#fir" transform="translate(26 50) scale(1.6)" />
        <use href="#fir" x="42" y="68" />
        <use href="#fir" transform="translate(172 38) scale(2.2)" />
        <use href="#fir" transform="translate(153 59) scale(1.5)" />
        <use href="#fir" x="135" y="77" />
      </g>
    </svg>
  )
}

function wave(frequency: number, amplitude: number) {
  return Array.from({ length: 241 }, (_, i) => {
    const x = i * 2
    const y = 148 + amplitude * Math.sin(x * frequency) * Math.sin((Math.PI * i) / 240)
    return `${60 + x},${y.toFixed(1)}`
  }).join(' ')
}

const low = wave(0.044, 72)
const high = wave(0.112, 44)

export function Scope() {
  return (
    <svg viewBox="0 0 600 360" fill="none">
      <defs>
        <pattern id="grid" width="24" height="24" x="12" y="4" patternUnits="userSpaceOnUse">
          <path d="M0 24V0H24" stroke="#365953" strokeWidth="1.4" />
        </pattern>
      </defs>
      <rect width="600" height="360" fill="#203837" />
      <rect
        x="36"
        y="28"
        width="528"
        height="312"
        rx="22"
        fill="#142527"
        stroke="#54847a"
        strokeWidth="2"
      />
      <rect x="60" y="52" width="480" height="192" rx="8" fill="url(#grid)" stroke="#457467" />
      <path d="M60 148h480M300 52v192" stroke="#6b9990" strokeDasharray="3 4" />
      <polyline points={low} stroke="#94f4cb" strokeWidth="3" />
      <polyline className="trace" points={high} stroke="#ffac71" strokeWidth="2.5" />
      <circle cx="74" cy="291" r="7" fill="#94f4cb" />
      <circle cx="98" cy="291" r="7" fill="#ffac71" />
      <path d="M132 291h164" stroke="#457467" strokeWidth="5" />
      <rect x="188" y="278" width="11" height="26" rx="3" fill="#b2d6c4" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${376 + 68 * i} 291) rotate(${i * 55 - 40})`}>
          <circle r="26" stroke="#85b8a1" strokeWidth="3" strokeDasharray="2 5" />
          <circle r="20" fill="#294641" stroke="#6b9d90" />
          <path d="M0-19v12" stroke="#bce9d8" strokeWidth="3" />
        </g>
      ))}
    </svg>
  )
}

const board = ['....##.', '.##.#.X', '..#.#.*', '#...#**', '..****.', '.**....', '.S...#.']

export function Maze() {
  return (
    <svg viewBox="0 0 600 360" fill="none" strokeLinejoin="round">
      <rect width="600" height="360" fill="#302a49" />
      <path
        d="m20 150 332 166m-242-216 366 183M66 242 458 46m-216 283 333-167"
        stroke="#635982"
        strokeDasharray="3 7"
      />
      <g transform="translate(300 56)">
        {board.map((line, row) =>
          Array.from(line, (tile, col) => {
            const wall = tile === '#'
            const endpoint = tile === 'X' || tile === 'S'
            const depth = wall ? 57 : 15
            return (
              <g
                key={row * 7 + col}
                transform={`translate(${(col - row) * 38} ${(col + row) * 19})`}
                stroke="#302a49"
                strokeWidth="2"
              >
                <path fill="#544780" d={`M-38 19v${-depth}l38 19v${depth}Z`} />
                <path fill="#403669" d={`M38 19v${-depth}L0 ${38 - depth}v${depth}Z`} />
                <g transform={`translate(0 ${19 - depth})`}>
                  <path
                    d="M0-19 38 0 0 19-38 0Z"
                    fill={wall ? '#c1b0e8' : tile === '.' ? '#796ca4' : '#ffac6d'}
                  />
                  {tile === '*' && <path d="M0-4 8 0 0 4-8 0Z" fill="#fff1bc" stroke="none" />}
                  {endpoint && (
                    <g className="marker" stroke="none">
                      <path d="M-20 0v-24l20 10v24Z" fill="#ff9055" />
                      <path d="M20 0v-24L0-14v24Z" fill="#d96441" />
                      <path d="M0-34 20-24 0-14-20-24Z" fill="#ffe2ae" />
                    </g>
                  )}
                </g>
              </g>
            )
          }),
        )}
      </g>
    </svg>
  )
}
