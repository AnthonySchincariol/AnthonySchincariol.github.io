import { useEffect, useRef, useState, type RefObject } from 'react'
import type { createScene } from '../../visualization/createScene'
import type { Algorithm } from '../../visualization/network/models'
import { environments } from '../../visualization/simulation/environment'

const desktop =
  '(min-width: 961px) and (min-height: 620px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
const initial = {
  paused: false,
  algorithm: 'MAPPO' as Algorithm,
  selected: 0,
  interactive: false,
  speed: 1,
}
export function useExperience(ref: RefObject<HTMLDivElement | null>) {
  const scene = useRef<ReturnType<typeof createScene> | undefined>(undefined)
  const loadingEnvironment = useRef(false)
  const [controls, setControls] = useState(initial)
  const [hasIPPO, setHasIPPO] = useState(false)
  const [environment, setEnvironment] = useState(0)
  const [loadState, setLoadState] = useState<'ready' | 'loading' | 'error'>('ready')
  const [finished, setFinished] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const root = ref.current
    if (!root || !window.matchMedia) return
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
    const media = matchMedia(desktop)
    let loading: AbortController | undefined
    function stop() {
      loading?.abort()
      scene.current?.dispose()
      scene.current = undefined
      loadingEnvironment.current = false
    }
    function start() {
      stop()
      setFailed(false)
      if (!media.matches || !window.WebGL2RenderingContext || !root) return
      loading = new AbortController()
      const { signal } = loading
      function fail() {
        if (!signal.aborted) {
          stop()
          setFailed(true)
        }
      }
      // Defer canvas and network access past Strict Mode's mount/cleanup probe.
      void Promise.resolve()
        .then(async () => {
          if (signal.aborted) return
          const canvas = document.createElement('canvas')
          const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
          if (!context) return
          const { createScene, loadModels } = await import('../../visualization/createScene')
          if (signal.aborted) return
          const models = await loadModels(signal)
          if (signal.aborted) return
          scene.current = createScene(root, context, models, fail, setFinished)
          setHasIPPO(Boolean(models.IPPO))
          setEnvironment(0)
          setLoadState('ready')
          setFinished(false)
          setControls(initial)
        })
        .catch(fail)
    }
    start()
    media.addEventListener('change', start)
    return () => {
      media.removeEventListener('change', start)
      stop()
    }
  }, [ref])
  function change(patch: Partial<typeof controls>) {
    scene.current?.configure(patch)
    setControls((current) => ({ ...current, ...patch }))
  }
  async function cycle(direction: -1 | 1) {
    const current = scene.current
    if (!current || loadingEnvironment.current) return
    const index = (environment + direction + environments.length) % environments.length
    loadingEnvironment.current = true
    setLoadState('loading')
    try {
      const result = await current.selectEnvironment(environments[index])
      if (current !== scene.current) return
      setEnvironment(index)
      setHasIPPO(result.hasIPPO)
      setControls((controls) => ({ ...controls, algorithm: result.algorithm }))
      setLoadState('ready')
    } catch {
      if (current === scene.current) setLoadState('error')
    } finally {
      if (current === scene.current) loadingEnvironment.current = false
    }
  }
  return {
    scene,
    ...controls,
    hasIPPO,
    environment,
    cycle,
    loadState,
    finished,
    failed,
    change,
    toggle: () => change({ paused: !controls.paused }),
    restart: () => scene.current?.restart(),
    newScenario: () => scene.current?.newScenario(),
    singleStep: () => scene.current?.singleStep(),
    expand: (open: boolean) => {
      if (!open) change({ interactive: false, speed: 1 })
      scene.current?.expand(open)
    },
  }
}
export type Experience = ReturnType<typeof useExperience>
