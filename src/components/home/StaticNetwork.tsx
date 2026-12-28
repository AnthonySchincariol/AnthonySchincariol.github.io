import { neurons, offsets } from '../../visualization/network/layout'

// A lightweight SVG projection shares the four layer counts with the actor.
export function StaticNetwork() {
  const points = neurons.map(({ layer, x, y }) => ({
    x: [175, 480, 750, 1000][layer] + x * 20 + y * 5,
    y: [356, 299, 246, 205][layer] - y * (40 - layer * 2) + x * 6,
  }))
  return (
    <svg className="static-network" viewBox="0 0 1200 600" aria-hidden="true">
      <defs>
        <radialGradient id="ceramic" cx=".34" cy=".2" r=".82">
          <stop stopColor="#cfdfeb" />
          <stop offset=".38" stopColor="#364456" />
          <stop offset=".76" stopColor="#0a1018" />
          <stop offset="1" stopColor="#435466" />
        </radialGradient>
      </defs>
      {points.slice(offsets[1]).map((p, j) => {
        const { layer, index } = neurons[j + offsets[1]]
        const prev = points[offsets[layer - 1] + (index % (offsets[layer] - offsets[layer - 1]))]
        return (
          <path
            key={j}
            d={`M${prev.x} ${prev.y}L${p.x} ${p.y}`}
            stroke={j % 7 ? '#798fa2' : '#4de4f2'}
            opacity={j % 7 ? 0.18 : 0.65}
          />
        )
      })}
      {points.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) scale(${i >= offsets[3] ? 2.25 : 1})`}>
          <circle r="8" fill="url(#ceramic)" />
          <circle
            r="2.8"
            stroke="#4de4f2"
            fill="#102029"
            strokeWidth="1.5"
            opacity={i % 7 ? 0.4 : 1}
          />
        </g>
      ))}
    </svg>
  )
}
