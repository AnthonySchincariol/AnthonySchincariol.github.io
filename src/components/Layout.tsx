import { useLayoutEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Page } from '../links'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import studio from '../assets/studio.svg'
export function Layout({ current, children }: { current: Page; children: ReactNode }) {
  const { t, i18n } = useTranslation()
  const title = t(`nav.${current}`) + ' | Anthony'
  const description = i18n.t('description', { ns: current })
  const language = i18n.language
  useLayoutEffect(() => {
    document.documentElement.lang = language
    document.title = title
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  }, [language, title, description])
  return (
    <>
      <a className="skip" href="#main">
        {t('skip')}
      </a>
      <Navbar current={current} />
      <main id="main" className={current === 'Home' ? 'home-main' : 'wrap'} tabIndex={-1}>
        {current === 'Home' ? (
          children
        ) : (
          <>
            <section>{children}</section>
            <img className="studio" src={studio} alt={t('studio')} />
          </>
        )}
      </main>
      <Footer home={current === 'Home'} />
    </>
  )
}
