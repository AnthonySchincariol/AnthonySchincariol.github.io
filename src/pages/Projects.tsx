import { useTranslation } from 'react-i18next'
import { usePageUrl } from '../hooks/usePageUrl'
import { projects } from '../projects/catalog'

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
        {projects.map(({ id, fragment }) => (
          <li key={id}>
            <a href={pageUrl('Home') + '#' + fragment}>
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
