import { useTranslation } from 'react-i18next'
import { usePageUrl } from '../hooks/usePageUrl'
export function Projects() {
  const pageUrl = usePageUrl()
  const { t } = useTranslation(['Projects', 'common', 'Home'])
  return (
    <>
      <div className="label">{t('label')}</div>
      <h1>
        {t('heading')}
        <span>.</span>
      </h1>
      <p>{t('body')}</p>
      <ul className="preview-list">
        {(['review', 'transfer', 'engine'] as const).map((id) => (
          <li key={id}>
            <a href={pageUrl('Home') + '#' + id}>
              {t(`Home:${id}.title`)} <span aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ul>
      <div className="actions">
        <a className="primary" href={pageUrl('Home')}>
          {t('common:backHome')} <span aria-hidden="true">→</span>
        </a>
      </div>
    </>
  )
}
