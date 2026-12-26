import type { CSSProperties, ReactNode } from 'react'
import { useInView } from '../../hooks/useInView'

interface RevealProps {
  motionEnabled: boolean
  delayMs?: number
  className?: string
  children: ReactNode
}

export function Reveal({ motionEnabled, delayMs = 0, className, children }: RevealProps) {
  const { ref, isVisible } = useInView<HTMLDivElement>({ enabled: motionEnabled })
  const style: CSSProperties | undefined =
    delayMs > 0 ? ({ '--reveal-delay': `${delayMs}ms` } as CSSProperties) : undefined

  return (
    <div
      ref={ref}
      className={className ? `home-reveal ${className}` : 'home-reveal'}
      data-reveal={isVisible ? 'visible' : 'hidden'}
      style={style}
    >
      {children}
    </div>
  )
}
