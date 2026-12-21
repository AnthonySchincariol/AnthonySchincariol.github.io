import type { ReactNode } from 'react'
import type { Page } from '../links'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import studio from '../assets/studio.svg'
export function Layout({ current, children }: { current: Page; children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Navbar current={current} />
      <main id="main" className="wrap" tabIndex={-1}>
        <section>{children}</section>
        <img
          className="studio"
          src={studio}
          alt="A pixel art ginger cat asleep on a retro computer"
        />
      </main>
      <Footer />
    </>
  )
}
