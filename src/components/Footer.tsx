import { useTranslation } from 'react-i18next'
import { formatDate } from '../i18n/format'
import { usePageUrl } from '../hooks/usePageUrl'
export function Footer() {
  const pageUrl = usePageUrl()
  const { t, i18n } = useTranslation()
  return (
    <footer>
      <div className="wrap">
        <span>© {formatDate(new Date(), i18n.language, { year: 'numeric' })} Anthony</span>
        <a href={pageUrl('Contact')}>
          {t('footer')} <span aria-hidden="true">↗</span>
        </a>
      </div>
    </footer>
  )
}
