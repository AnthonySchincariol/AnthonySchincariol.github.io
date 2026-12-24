// Key widths in units of the 14-column board, from the number row to the space bar.
const rows = [
  [...Array<number>(12).fill(1), 2],
  [1.5, ...Array<number>(11).fill(1), 1.5],
  [1.75, ...Array<number>(10).fill(1), 2.25],
  [2.25, ...Array<number>(10).fill(1), 1.75],
  [1.25, 1.25, 1.25, 6.25, 1, 1, 1, 1],
]

export function Keyboard() {
  return (
    <svg
      className="keyboard"
      viewBox="0 0 600 350"
      aria-hidden="true"
      data-enter=""
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M208 75c60-34 73-53 123-32s69 12 105-11" strokeWidth="6" />
      <path d="M208 75c60-34 73-53 123-32s69 12 105-11" stroke="var(--bg)" strokeWidth="3" />
      <g stroke="var(--accent)">
        <path d="M86 51h14m-7-7v14m391 38h14m-7-7v14M115 256h14m-7-7v14m387-22h14m-7-7v14" />
        <path strokeDasharray="4 7" d="m23 160 415 156m-87-11 216-137" opacity=".55" />
      </g>
      <g transform="matrix(.96 .36 -.82 .52 168 58)" strokeLinejoin="round">
        <path fill="#28242d" d="M0 0h410l16 18v161H16L0 161Z" />
        <path d="M410 161l16 18M16 173h402M420 12v160" opacity=".5" />
        <rect width="410" height="161" rx="6" fill="var(--surface)" />
        {rows.map((widths, row) => (
          <g key={row} transform={`translate(6 ${4 + row * 29})`}>
            {widths.map((units, column) => {
              const width = units * 28 - 3
              const x = widths.slice(0, column).reduce((sum, unit) => sum + unit * 28, 0)
              const accent =
                (row === 0 && column === 0) || (row === 2 && column === widths.length - 1)
              return (
                <g className="key-slot" key={column} transform={`translate(${x} 0)`}>
                  <rect width={width} height="24" fill="transparent" stroke="none" />
                  <g className="key" color={accent ? 'var(--accent)' : undefined}>
                    <path fill="#332e38" d={`M0 24l7 9h${width}V9l-7-9Z`} />
                    <rect width={width} height="24" rx="3" fill={accent ? '#8d472c' : '#232129'} />
                    <path d={`M${width} 24l7 9M5 6h${units === 1 ? 5 : 10}`} />
                  </g>
                </g>
              )
            })}
          </g>
        ))}
      </g>
    </svg>
  )
}
