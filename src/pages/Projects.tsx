import { useTranslation } from 'react-i18next'
import { usePageUrl } from '../hooks/usePageUrl'
export function Projects() {
  const pageUrl = usePageUrl()
  const { t } = useTranslation(['Projects', 'common'])
  return (
    <>
      <div className="label">{t('label')}</div>
      <h1>
        {t('heading')}
        <span>.</span>
      </h1>
      <p>{t('body')}</p>
      <div className="actions">
        <a className="primary" href={pageUrl('Home')}>
          {t('common:backHome')} <span aria-hidden="true">→</span>
        </a>
      </div>
    </>
  )
}
