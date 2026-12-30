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
        <radialGradient id="smoked-glass" fx=".35" fy=".22">
          <stop stopColor="#90a7b7" />
          <stop offset=".28" stopColor="#243646" />
          <stop offset=".82" stopColor="#07111c" stopOpacity=".76" />
          <stop offset="1" stopColor="#384b60" />
        </radialGradient>
        <linearGradient id="bevel" x2=".45" y2="1">
          <stop stopColor="#c1d5e4" />
          <stop offset=".38" stopColor="#435568" />
          <stop offset=".8" stopColor="#1b2736" />
          <stop offset="1" stopColor="#7b97a9" />
        </linearGradient>
        <radialGradient id="emitter">
          <stop stopColor="#deffff" />
          <stop offset=".3" stopColor="#55eff9" />
          <stop offset=".55" stopColor="#186471" />
          <stop offset="1" stopColor="#06111a" />
        </radialGradient>
        <g id="optical-neuron">
          <circle r="7.75" fill="url(#smoked-glass)" stroke="url(#bevel)" strokeWidth=".5" />
          <g transform="rotate(-25)" fill="none">
            <ellipse rx="5.65" ry="6.1" stroke="#151d26" strokeWidth="1.5" />
            <ellipse rx="5.65" ry="6.1" stroke="url(#bevel)" strokeWidth=".65" />
            <ellipse
              rx="5.2"
              ry="5.65"
              stroke="#94b2bf"
              strokeWidth=".4"
              strokeDasharray=".35 1.2"
            />
          </g>
          <circle r="2.3" fill="url(#emitter)" stroke="#63838f" strokeWidth=".32" />
          <ellipse cx="-2.1" cy="-3.7" rx="1.5" ry=".45" fill="#e4f5ff" opacity=".8" />
          <path d="M1 7 Q4 6.75 5.4 4.5" stroke="#a0d3eb" strokeWidth=".5" fill="none" />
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
