import { useTranslation } from 'react-i18next'
import { formatDate } from '../i18n/format'
import { usePageUrl } from '../hooks/usePageUrl'
export function Footer({ home }: { home: boolean }) {
  const pageUrl = usePageUrl()
  const { t, i18n } = useTranslation(['common', 'Home'])
  return (
    <footer>
      <div className="wrap">
        <span>© {formatDate(new Date(), i18n.language, { year: 'numeric' })} Anthony</span>
        {home ? (
          <a href="#introduction">
            {t('Home:backToTop')} <span aria-hidden="true">↑</span>
          </a>
        ) : (
          <a href={pageUrl('Contact')}>
            {t('footer')} <span aria-hidden="true">↗</span>
          </a>
        )}
      </div>
    </footer>
  )
}
