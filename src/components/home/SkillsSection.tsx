import { useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { skillCategories, type SkillCategoryId } from './homeData'
import { IsometricMatrixSvg } from './IsometricMatrixSvg'
import { Reveal } from './Reveal'

interface SkillsSectionProps {
  motionEnabled: boolean
}

export function SkillsSection({ motionEnabled }: SkillsSectionProps) {
  const { t } = useTranslation('Home')
  const [activeCategory, setActiveCategory] = useState<SkillCategoryId | null>(null)

  return (
    <section id="home-skills" className="home-section home-skills" aria-labelledby="skills-heading">
      <div className="wrap">
        <Reveal motionEnabled={motionEnabled} className="home-skills__header">
          <div className="home-skills__title-group">
            <div className="home-index" aria-hidden="true">
              <span>02</span>
              <span className="home-index__rule" />
            </div>
            <h2 id="skills-heading" className="home-section__heading">
              {t('skills.heading')}
            </h2>
          </div>
          <p className="home-section__note">{t('skills.note')}</p>
        </Reveal>

        <Reveal motionEnabled={motionEnabled} delayMs={80} className="home-skills__grid">
          <div className="home-skills__list">
            {skillCategories.map((category, index) => {
              const isActive = activeCategory === category.id
              return (
                <article
                  key={category.id}
                  className={isActive ? 'home-skill-row home-skill-row--active' : 'home-skill-row'}
                  style={{ '--stagger-index': index } as CSSProperties}
                  onMouseEnter={motionEnabled ? () => setActiveCategory(category.id) : undefined}
                  onMouseLeave={motionEnabled ? () => setActiveCategory(null) : undefined}
                >
                  <div className="home-skill-row__head">
                    <span className="home-skill-row__code" aria-hidden="true">
                      {category.code}
                    </span>
                    <h3 className="home-skill-row__title">
                      {t(`skills.categories.${category.id}.title`)}
                    </h3>
                  </div>
                  <p className="home-skill-row__summary">
                    {t(`skills.categories.${category.id}.summary`)}
                  </p>
                  <p className="home-skill-row__focus">
                    {t(`skills.categories.${category.id}.focus`)}
                  </p>
                  <ul className="home-skill-row__tech">
                    {category.technologies.map((tech, techIndex) => (
                      <li key={tech} style={{ '--stagger-index': techIndex } as CSSProperties}>
                        {tech}
                      </li>
                    ))}
                  </ul>
                </article>
              )
            })}
          </div>

          <div className="home-skills__figure">
            <div className="home-skills__frame">
              <IsometricMatrixSvg motionEnabled={motionEnabled} activeCategory={activeCategory} />
              <div className="home-skills__legend" aria-hidden="true">
                {skillCategories.map((category) => (
                  <span
                    key={category.id}
                    className={
                      activeCategory === category.id
                        ? 'home-skills__legend-item home-skills__legend-item--active'
                        : 'home-skills__legend-item'
                    }
                  >
                    <span className="home-skills__legend-dot" />
                    {category.code}
                  </span>
                ))}
              </div>
            </div>
            {motionEnabled && <p className="home-skills__caption">{t('skills.diagramHint')}</p>}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
