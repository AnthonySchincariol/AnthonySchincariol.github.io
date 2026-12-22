import { useTranslation } from 'react-i18next'
import { pageUrl } from '../links'
export function Footer() {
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
