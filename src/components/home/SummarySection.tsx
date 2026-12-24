import { useTranslation } from 'react-i18next'

export function SummarySection() {
  const { t } = useTranslation('Home')
  return (
    <section id="summary" className="summary" tabIndex={-1} aria-labelledby="summary-title">
      <div className="wrap" data-enter="">
        <h2 id="summary-title">{t('summary.heading')}</h2>
        <p>{t('summary.body')}</p>
      </div>
    </section>
  )
}
