import { useTranslation } from 'react-i18next'
import { usePageUrl } from '../../hooks/usePageUrl'
import studio from '../../assets/studio.svg'

export function HeroSection() {
  const pageUrl = usePageUrl()
  const { t } = useTranslation(['Home', 'common'])

  return (
    <section className="home-hero">
      <div className="wrap home-hero__grid">
        <div className="home-hero__copy">
          <div className="label home-hero__stagger home-hero__stagger--1">{t('label')}</div>
          <h1 className="home-hero__stagger home-hero__stagger--2">
            {t('heading')}
            <span>.</span>
          </h1>
          <p className="home-hero__lead home-hero__stagger home-hero__stagger--3">{t('body')}</p>
          <div className="actions home-hero__actions home-hero__stagger home-hero__stagger--4">
            <a className="primary" href={pageUrl('Projects')}>
              {t('common:viewProjects')} <span aria-hidden="true">→</span>
            </a>
            <a href={pageUrl('About')}>{t('about')}</a>
          </div>
        </div>

        <div className="home-hero__visual home-hero__stagger home-hero__stagger--3">
          <div className="home-hero__stage">
            <span className="home-hero__glow" aria-hidden="true" />
            <span className="home-hero__corner home-hero__corner--tl" aria-hidden="true" />
            <span className="home-hero__corner home-hero__corner--tr" aria-hidden="true" />
            <span className="home-hero__corner home-hero__corner--bl" aria-hidden="true" />
            <span className="home-hero__corner home-hero__corner--br" aria-hidden="true" />
            <img className="studio" src={studio} alt={t('common:studio')} />
          </div>
        </div>
      </div>

      <div className="wrap home-hero__cue-wrap">
        <a className="home-hero__cue" href="#home-summary" aria-label={t('hero.scrollCueLabel')}>
          <span>{t('hero.scrollCue')}</span>
          <span className="home-hero__cue-arrow" aria-hidden="true">
            ↓
          </span>
        </a>
      </div>
    </section>
  )
}
