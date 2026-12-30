import { LanguageSwitcher } from './LanguageSwitcher'
import { useTranslation } from 'react-i18next'
import { useRef, useState } from 'react'
import { pages, siteUrl, type Page } from '../links'
import { usePageUrl } from '../hooks/usePageUrl'
import { ActivityHubButton } from './ActivityHubButton'
export function Navbar({ current }: { current: Page }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const pageUrl = usePageUrl()
  const { t } = useTranslation()
  return (
    <header>
      <div
        className="wrap bar"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && open) {
            setOpen(false)
            toggle.current?.focus()
          }
        }}
      >
        <a
          className="brand"
          href={current === 'Home' ? '#introduction' : pageUrl('Home')}
          aria-label={t('nav.Home') + ' · Anthony'}
        >
          {current === 'Home' ? (
            <svg width="52" height="32" viewBox="0 0 54 32" fill="none" aria-hidden="true">
              <path stroke="currentColor" strokeWidth="3.7" d="M2 29 16 4h3l13 25M9 20h17" />
              <path
                stroke="var(--accent)"
                strokeWidth="3.7"
                d="M51 5H35a5.5 5.5 0 0 0 0 11h9a5.5 5.5 0 0 1 0 11H34"
              />
            </svg>
          ) : (
            <>
              <img width="38" height="38" src={siteUrl('favicon.svg')} alt="" />
              Anthony
            </>
          )}
        </a>
        <LanguageSwitcher current={current} />
        <button
          className="toggle"
          ref={toggle}
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen(!open)}
        >
          <svg width="22" height="22" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d={open ? 'M4 4l14 14M4 18L18 4' : 'M1 5h20M1 11h20M1 17h20'} />
          </svg>
          {t('menu')}
        </button>
        <div id="menu" className={open ? 'open' : ''}>
          <nav aria-label={t('main')}>
            {pages.map((page) => (
              <a
                key={page}
                href={pageUrl(page)}
                aria-current={page === current ? 'page' : undefined}
              >
                {t(`nav.${page}`)}
              </a>
            ))}
          </nav>
        </div>
        <ActivityHubButton />
      </div>
    </header>
  )
}
