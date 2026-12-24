import { useTranslation } from 'react-i18next'
import studio from '../../assets/studio.svg'
import { usePageUrl } from '../../hooks/usePageUrl'

export function HeroSection() {
  const pageUrl = usePageUrl()
  const { t } = useTranslation(['Home', 'common'])
  return (
    <section className="hero wrap" aria-labelledby="intro">
      <div className="hero-copy">
        <div className="greeting">
          <svg
            aria-hidden="true"
            width="26"
            height="20"
            viewBox="0 0 26 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          >
            <path d="m2 3 7 7-7 7m10 0h13" />
          </svg>
          {t('label')}
        </div>
        <h1 id="intro">
          {t('heading')}
          <span>.</span>
        </h1>
        <p>{t('body')}</p>
        <div className="actions">
          <a className="primary" href={pageUrl('Projects')}>
            {t('common:viewProjects')} <span aria-hidden="true">→</span>
          </a>
          <a href={pageUrl('About')}>{t('about')}</a>
        </div>
      </div>
      <div className="workspace">
        <img className="studio" src={studio} width="160" height="126" alt={t('common:studio')} />
      </div>
      <a className="explore" href="#summary">
        <span aria-hidden="true">↓</span>
        {t('explore')}
      </a>
    </section>
  )
}
