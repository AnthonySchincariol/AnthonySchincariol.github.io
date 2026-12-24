import { useTranslation } from 'react-i18next'
import { usePageUrl } from '../hooks/usePageUrl'
export function Footer() {
  const pageUrl = usePageUrl()
  const { t } = useTranslation()
  return (
    <footer>
      <div className="wrap">
        <span>© {new Date().getFullYear()} Anthony</span>
        <a href={pageUrl('Contact')}>
          {t('footer')} <span aria-hidden="true">↗</span>
        </a>
      </div>
    </footer>
  )
}
