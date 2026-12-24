import { useTranslation } from 'react-i18next'
import { Keyboard } from './Keyboard'

const categories = ['software', 'ai', 'tools'] as const

export function SkillsSection() {
  const { t } = useTranslation('Home')
  return (
    <section className="skills wrap" aria-labelledby="skills-title">
      <div>
        <h2 id="skills-title" data-enter="">
          {t('skills.heading')}
        </h2>
        <p className="note">{t('skills.note')}</p>
        <ul>
          {categories.map((category) => (
            <li key={category} data-enter="">
              <h3>{t(`skills.${category}.heading`)}</h3>
              <p>{t(`skills.${category}.items`)}</p>
            </li>
          ))}
        </ul>
      </div>
      <Keyboard />
    </section>
  )
}
