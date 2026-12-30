export const designs = ['original', 'frosted', 'graphite', 'matte', 'cube', 'smoky'] as const
export const connections = ['original', 'balanced', 'emphasized'] as const
export type Design = (typeof designs)[number]
export type Connection = (typeof connections)[number]

// All parameters are unitless. Zero transmission gives an opaque surface.
const common = { brightness: 0.65, ambient: 0.5, edge: 0.46 }
export const defaults = {
  original: {},
  frosted: { ...common, roughness: 0.71, transmission: 0.84 },
  graphite: { ...common, roughness: 0.45, facets: 0.84, metalness: 0.56 },
  matte: { ...common, roughness: 0.92, edge: 0.28 },
  cube: { ...common, roughness: 0.55, edge: 0.75 },
  smoky: { ...common, roughness: 0.43, facets: 0.82, transmission: 0.86 },
}
export type Parameter = keyof (typeof defaults)['graphite'] | 'transmission'
export type Settings = Partial<Record<Parameter, number>>

export function options(search: string) {
  const params = new URLSearchParams(search)
  const design = designs.find((d) => d === params.get('neuron')) ?? 'original'
  const visibility = connections.find((c) => c === params.get('connections')) ?? 'original'
  return { design, visibility, frozen: params.get('compare') === '1' }
}

// Supply reproducible draws through Playback's existing random source. No global
// random override, recorded outputs or changes to the environment or actor.
export function comparisonDraws() {
  let seed = 53
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
