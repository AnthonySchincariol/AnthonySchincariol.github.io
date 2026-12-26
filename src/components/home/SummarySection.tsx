import { useTranslation } from 'react-i18next'
import { Reveal } from './Reveal'

interface SummarySectionProps {
  motionEnabled: boolean
}

const PILLARS = ['systems', 'interfaces', 'exploration'] as const

export function SummarySection({ motionEnabled }: SummarySectionProps) {
  const { t } = useTranslation('Home')

  return (
    <section
      id="home-summary"
      className="home-section home-summary"
      aria-labelledby="summary-heading"
    >
      <div className="wrap">
        <Reveal motionEnabled={motionEnabled} className="home-summary__layout">
          <div className="home-section__aside">
            <div className="home-index" aria-hidden="true">
              <span>01</span>
              <span className="home-index__rule" />
            </div>
            <p className="home-section__name">{t('summary.sectionName')}</p>
            <div className="home-pixel-ruler" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>

          <div className="home-summary__content">
            <h2 id="summary-heading" className="home-summary__heading">
              {t('summary.heading')}
            </h2>
            <p className="home-summary__body">{t('summary.body')}</p>

            <div className="home-summary__pillars">
              {PILLARS.map((key, index) => (
                <div
                  key={key}
                  className="home-pillar"
                  style={{ '--stagger-index': index } as React.CSSProperties}
                >
                  <p className="home-pillar__title">{t(`summary.pillars.${key}.title`)}</p>
                  <p className="home-pillar__detail">{t(`summary.pillars.${key}.detail`)}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
