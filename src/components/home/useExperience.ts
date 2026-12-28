import { useEffect, useRef, useState, type RefObject } from 'react'
import i18n from '../../i18n'
import { formatNumber } from '../../i18n/format'
import type { createScene } from '../../visualization/createScene'

function describe(layer: number, index: number, value: number) {
  return i18n.t('Home:neuron', {
    layer: formatNumber(layer + 1, i18n.language),
    index: formatNumber(index + 1, i18n.language),
    value: formatNumber(value, i18n.language, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
  })
}

const desktop =
  '(min-width: 961px) and (min-height: 560px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export function useExperience(ref: RefObject<HTMLDivElement | null>) {
  const scene = useRef<ReturnType<typeof createScene> | undefined>(undefined)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    const root = ref.current
    if (!root || !window.matchMedia) return
    const media = matchMedia(desktop)
    let version = 0
    function stop() {
      version++
      scene.current?.dispose()
      scene.current = undefined
    }
    function start() {
      stop()
      if (!media.matches || !root || !window.WebGL2RenderingContext) return
      const ticket = version
      // Defer the context allocation past Strict Mode's mount/cleanup probe.
      void Promise.resolve()
        .then(async () => {
          if (ticket !== version) return
          const canvas = document.createElement('canvas')
          const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
          if (!context) return
          const { createScene } = await import('../../visualization/createScene')
          if (ticket !== version) return
          scene.current = createScene(root, context, stop, describe)
          setPaused(false)
        })
        .catch(() => {
          if (ticket === version) stop()
        })
    }
    start()
    media.addEventListener('change', start)
    return () => {
      media.removeEventListener('change', start)
      stop()
    }
  }, [ref])
  return {
    paused,
    toggle: () => {
      scene.current?.pause(!paused)
      setPaused(!paused)
    },
  }
}
