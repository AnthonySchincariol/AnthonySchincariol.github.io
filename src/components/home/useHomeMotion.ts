import { useEffect } from 'react'

// Elements are visible by default. Only start an entrance as a target comes into view.
export function useHomeMotion() {
  useEffect(() => {
    if (!window.matchMedia || !window.IntersectionObserver) return
    const motion = window.matchMedia(
      '(min-width: 961px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
    )
    if (!motion.addEventListener) return
    const targets = document.querySelectorAll('.home [data-enter]')
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || !motion.matches) continue
        entry.target.classList.add('entered')
        observer.unobserve(entry.target)
      }
    })
    function sync() {
      observer.disconnect()
      for (const target of targets) {
        if (motion.matches) observer.observe(target)
        else target.classList.remove('entered')
      }
    }
    sync()
    motion.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', sync)
    }
  }, [])
}
