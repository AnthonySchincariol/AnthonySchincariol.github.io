import { useEffect, useRef, useState } from 'react'

interface UseInViewOptions {
  enabled: boolean
  threshold?: number
  rootMargin?: string
}

/**
 * Tracks when a section enters the viewport so scroll-triggered entrances run once.
 * Immediately returns visible when custom motion is disabled or IntersectionObserver
 * is unavailable, so content is never hidden.
 */
export function useInView<T extends HTMLElement>({
  enabled,
  threshold = 0.14,
  rootMargin = '0px 0px -56px 0px',
}: UseInViewOptions) {
  const ref = useRef<T | null>(null)
  const [hasEntered, setHasEntered] = useState<boolean>(() => !enabled)

  useEffect(() => {
    if (!enabled) {
      return
    }

    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') {
      return
    }

    const rect = element.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.94) {
      const frame = window.requestAnimationFrame(() => {
        setHasEntered(true)
      })
      return () => window.cancelAnimationFrame(frame)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            setHasEntered(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold, rootMargin },
    )

    observer.observe(element)
    return () => {
      observer.disconnect()
    }
  }, [enabled, threshold, rootMargin])

  const isVisible = !enabled || typeof IntersectionObserver === 'undefined' || hasEntered

  return { ref, isVisible }
}
