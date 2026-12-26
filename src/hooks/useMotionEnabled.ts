import { useEffect, useState } from 'react'

const MOTION_QUERIES = [
  '(min-width: 961px)',
  '(hover: hover)',
  '(pointer: fine)',
  '(prefers-reduced-motion: no-preference)',
] as const

function evaluateMotionEnabled(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return MOTION_QUERIES.every((query) => window.matchMedia(query).matches)
}

/**
 * Enables custom homepage motion only on desktop viewports above the mobile
 * breakpoint (960px) with hover, fine pointer and no reduced-motion preference.
 */
export function useMotionEnabled(): boolean {
  const [enabled, setEnabled] = useState<boolean>(evaluateMotionEnabled)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }
    const lists = MOTION_QUERIES.map((query) => window.matchMedia(query))
    const handleChange = () => {
      setEnabled(lists.every((list) => list.matches))
    }

    handleChange()

    for (const list of lists) {
      list.addEventListener('change', handleChange)
    }
    return () => {
      for (const list of lists) {
        list.removeEventListener('change', handleChange)
      }
    }
  }, [])

  return enabled
}
