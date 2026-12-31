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
        <radialGradient id="membrane">
          <stop stopColor="#54b6c5" />
          <stop offset=".4" stopColor="#163040" stopOpacity=".8" />
          <stop offset=".72" stopColor="#0f1b2b" stopOpacity=".74" />
          <stop offset=".96" stopColor="#728da4" />
          <stop offset="1" stopColor="#43505f" />
        </radialGradient>
        <linearGradient id="reflection" x2="0" y2="1">
          <stop stopColor="#f4faff" />
          <stop offset=".26" stopColor="#b6d6f0" stopOpacity="0" />
          <stop offset=".76" stopColor="#b6d6f0" stopOpacity="0" />
          <stop offset="1" stopColor="#daeaff" stopOpacity=".55" />
        </linearGradient>
        <radialGradient id="nucleus">
          <stop stopColor="#ffffff" />
          <stop offset=".6" stopColor="#79eaf0" />
          <stop offset="1" stopColor="#bddbe5" />
        </radialGradient>
        <g id="optical-neuron">
          <circle r="7.75" fill="url(#membrane)" />
          <circle r="7.48" fill="url(#reflection)" />
          <g fill="none" stroke="#adf6ff" strokeLinecap="round">
            <path
              strokeWidth=".23"
              opacity=".68"
              d="M0 0Q-3 -1 -5 -4M0 0C1 -3 -2 -3 -1 -6M0 0Q1 -1 3 -5M0 0Q4 -2 6 -1M0 0C4 0 2 3 5 4M0 0Q2 2 1 6M0 0C-1 2 -4 2 -4 5M0 0Q-2 0 -6 2"
            />
            <path strokeWidth=".65" d="M-5 -4h0M-1 -6h0M3 -5h0M6 -1h0M5 4h0M1 6h0M-4 5h0M-6 2h0" />
          </g>
          <circle r="1.35" fill="url(#nucleus)" />
        </g>
      </defs>
      {points.slice(offsets[1]).map((p, j) => {
        const { layer, index } = neurons[j + offsets[1]]
        const prev = points[offsets[layer - 1] + (index % (offsets[layer] - offsets[layer - 1]))]
        return (
          <path key={j} d={`M${prev.x} ${prev.y}L${p.x} ${p.y}`} stroke="#829ca8" opacity=".24" />
        )
      })}
      {points.map((p, i) => (
        <use
          key={i}
          href="#optical-neuron"
          transform={`translate(${p.x} ${p.y}) scale(${i >= offsets[3] ? 2.25 : 1})`}
        />
      ))}
    </svg>
  )
}
