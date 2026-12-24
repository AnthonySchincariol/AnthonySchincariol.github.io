import { useTranslation } from 'react-i18next'
import { usePageUrl } from '../hooks/usePageUrl'
export function Home() {
  const pageUrl = usePageUrl()
  const { t } = useTranslation(['Home', 'common'])
  return (
    <>
      <div className="label">{t('label')}</div>
      <h1>
        {t('heading')}
        <span>.</span>
      </h1>
      <p>{t('body')}</p>
      <div className="actions">
        <a className="primary" href={pageUrl('Projects')}>
          {t('common:viewProjects')} <span aria-hidden="true">→</span>
        </a>
        <a href={pageUrl('About')}>{t('about')}</a>
      </div>
    </>
  )
}
