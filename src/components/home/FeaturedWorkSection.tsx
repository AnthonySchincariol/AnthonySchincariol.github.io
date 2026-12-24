import { useTranslation } from 'react-i18next'
import { usePageUrl } from '../../hooks/usePageUrl'
import { Landscape, Scope, Maze } from './Previews'

const examples = [
  { id: 'landscape', Preview: Landscape },
  { id: 'scope', Preview: Scope },
  { id: 'maze', Preview: Maze },
] as const

export function FeaturedWorkSection() {
  const pageUrl = usePageUrl()
  const { t } = useTranslation('Home')
  return (
    <section className="work wrap" aria-labelledby="work-title">
      <h2 id="work-title" data-enter="">
        {t('work.heading')}
      </h2>
      <p className="note">{t('work.note')}</p>
      {examples.map(({ id, Preview }) => (
        <article key={id} data-enter="">
          <div className="preview" aria-hidden="true">
            <Preview />
          </div>
          <div>
            <h3>{t(`work.${id}.heading`)}</h3>
            <p>{t(`work.${id}.body`)}</p>
            <p className="technology">{t(`work.${id}.tech`)}</p>
          </div>
        </article>
      ))}
      <a className="all-projects" href={pageUrl('Projects')}>
        {t('work.action')} <span aria-hidden="true">→</span>
      </a>
    </section>
  )
}
