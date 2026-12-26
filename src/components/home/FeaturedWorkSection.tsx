import { useTranslation } from 'react-i18next'
import { usePageUrl } from '../../hooks/usePageUrl'
import { sampleShowcases } from './homeData'
import { ProjectPreviewSvg } from './ProjectPreviewSvg'
import { Reveal } from './Reveal'

interface FeaturedWorkSectionProps {
  motionEnabled: boolean
}

export function FeaturedWorkSection({ motionEnabled }: FeaturedWorkSectionProps) {
  const { t } = useTranslation('Home')
  const pageUrl = usePageUrl()

  return (
    <section id="home-work" className="home-section home-work" aria-labelledby="work-heading">
      <div className="wrap">
        <Reveal motionEnabled={motionEnabled} className="home-work__header">
          <div className="home-work__title-group">
            <div className="home-index" aria-hidden="true">
              <span>03</span>
              <span className="home-index__rule" />
            </div>
            <h2 id="work-heading" className="home-section__heading">
              {t('work.heading')}
            </h2>
          </div>
          <p className="home-section__note">{t('work.disclaimer')}</p>
        </Reveal>

        <div className="home-work__list">
          {sampleShowcases.map((item) => (
            <Reveal key={item.id} motionEnabled={motionEnabled}>
              <article className={`home-showcase home-showcase--${item.layout}`}>
                <div className="home-showcase__visual">
                  <ProjectPreviewSvg
                    variant={item.id}
                    label={t(`work.items.${item.id}.previewAlt`)}
                  />
                </div>
                <div className="home-showcase__body">
                  <p className="home-showcase__tag">
                    {t('work.sampleTag', { number: item.number })}
                  </p>
                  <h3 className="home-showcase__title">{t(`work.items.${item.id}.title`)}</h3>
                  <p className="home-showcase__summary">{t(`work.items.${item.id}.summary`)}</p>
                  <ul className="home-showcase__stack">
                    {item.stack.map((tech) => (
                      <li key={tech}>{tech}</li>
                    ))}
                  </ul>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal motionEnabled={motionEnabled} className="home-work__footer">
          <a className="home-work__link" href={pageUrl('Projects')}>
            {t('work.exploreAll')} <span aria-hidden="true">→</span>
          </a>
        </Reveal>
      </div>
    </section>
  )
}
