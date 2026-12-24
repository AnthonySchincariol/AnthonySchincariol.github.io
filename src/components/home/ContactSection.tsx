import { useTranslation } from 'react-i18next'
import { usePageUrl } from '../../hooks/usePageUrl'

export function ContactSection() {
  const pageUrl = usePageUrl()
  const { t } = useTranslation('Home')
  return (
    <section className="home-contact" aria-labelledby="contact-title">
      <div className="wrap" data-enter="">
        <svg aria-hidden="true" viewBox="0 0 40 32" width="96" shapeRendering="crispEdges">
          <path fill="#ff995b" d="M4 12h2v-2h3V8h3V6h3V4h3V2h5v2h3v2h3v2h3v2h3v2h2v18H4z" />
          <path fill="#bb593c" d="M5 13h31v14H5z" />
          <path fill="#ffe5bf" d="M9 6h23v19H9z" />
          <path fill="#d76041" d="M16 10h3v2h3v-2h3v5h-2v2h-2v2h-1v-2h-2v-2h-2z" />
          <path fill="#ffaf69" d="M4 13h3v2h3v2h3v2h3v2h9v-2h3v-2h3v-2h3v-2h3v17H4z" />
          <path fill="#ffd090" d="M5 29v-2h4v-2h3v-2h3v-2h3v-2h5v2h3v2h3v2h3v2h4v2z" />
          <path fill="#ffa366" d="M2 4h2v2H2zm34 0h2v2h-2zM1 20h1v2H1z" />
        </svg>
        <h2 id="contact-title">{t('contact.heading')}</h2>
        <div className="actions">
          <a className="primary" href={pageUrl('Contact')}>
            {t('contact.action')} <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  )
}
