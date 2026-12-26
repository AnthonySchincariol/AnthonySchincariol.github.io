import { useTranslation } from 'react-i18next'
import { usePageUrl } from '../../hooks/usePageUrl'
import { Reveal } from './Reveal'

interface ContactSectionProps {
  motionEnabled: boolean
}

export function ContactSection({ motionEnabled }: ContactSectionProps) {
  const { t } = useTranslation('Home')
  const pageUrl = usePageUrl()

  return (
    <section
      id="home-contact"
      className="home-section home-contact"
      aria-labelledby="contact-heading"
    >
      <div className="wrap">
        <Reveal motionEnabled={motionEnabled} className="home-contact__layout">
          <div className="home-contact__copy">
            <div className="home-index" aria-hidden="true">
              <span>04</span>
              <span className="home-index__rule" />
            </div>
            <h2 id="contact-heading" className="home-contact__heading">
              {t('contact.heading')}
            </h2>
            <p className="home-contact__body">{t('contact.body')}</p>
          </div>
          <div className="actions home-contact__actions">
            <a className="primary" href={pageUrl('Contact')}>
              {t('contact.action')} <span aria-hidden="true">→</span>
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
