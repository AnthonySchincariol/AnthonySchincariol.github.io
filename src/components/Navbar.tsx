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
        <a className="brand" href={pageUrl('Home')}>
          <img width="38" height="38" src={siteUrl('favicon.svg')} alt="" />
          Anthony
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
          <ActivityHubButton />
        </div>
      </div>
    </header>
  )
}
