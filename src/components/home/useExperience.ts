import { useEffect, useRef, useState, type RefObject } from 'react'
import type { createScene } from '../../visualization/createScene'
import type { Algorithm } from '../../visualization/network/models'

const desktop =
  '(min-width: 961px) and (min-height: 620px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
const initial = { paused: false, algorithm: 'MAPPO' as Algorithm, selected: 0, interactive: false }
export function useExperience(ref: RefObject<HTMLDivElement | null>) {
  const scene = useRef<ReturnType<typeof createScene> | undefined>(undefined)
  const [controls, setControls] = useState(initial)
  const [hasIPPO, setHasIPPO] = useState(false)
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
          const [models, lab] = await Promise.all([
            loadModels(signal),
            import.meta.env.DEV
              ? import('../../visualization/experiment/lab').then(({ createLab }) =>
                  createLab(location.search),
                )
              : undefined,
          ])
          if (signal.aborted) return
          scene.current = createScene(root, context, models, fail, lab)
          setHasIPPO(Boolean(models.IPPO))
          setControls(lab?.frozen ? { ...initial, paused: true } : initial)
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
    setControls({ ...controls, ...patch })
  }
  return {
    scene,
    ...controls,
    hasIPPO,
    failed,
    change,
    toggle: () => change({ paused: !controls.paused }),
    restart: () => scene.current?.restart(),
    expand: (open: boolean) => {
      if (!open) change({ interactive: false })
      scene.current?.expand(open)
    },
  }
}
export type Experience = ReturnType<typeof useExperience>
