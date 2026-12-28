import { useRef, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageUrl } from '../hooks/usePageUrl'
import { ProjectPreview } from '../components/home/ProjectPreview'
import { StaticNetwork } from '../components/home/StaticNetwork'
import { useExperience } from '../components/home/useExperience'
import { view, sizes } from '../visualization/config'
import './Home.css'

function Arrow() {
  return (
    <svg
      width="21"
      height="18"
      viewBox="0 0 21 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="M1 9h18m-7-7 7 7-7 7" />
    </svg>
  )
}

function FeaturedWork() {
  const { t } = useTranslation('Home')
  const pageUrl = usePageUrl()
  return (
    <section className="featured wrap" aria-labelledby="work-title">
      <h2 id="work-title">{t('featured')}</h2>
      <div className="projects">
        {(['review', 'multi', 'transfer'] as const).map((id) => (
          <article key={id}>
            <div className="preview">
              <ProjectPreview id={id} />
            </div>
            <h3>{t(`${id}.title`)}</h3>
            <p>{t(`${id}.summary`)}</p>
            <ul>
              {t(`${id}.tech`)
                .split(' · ')
                .map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
            </ul>
          </article>
        ))}
      </div>
      <a className="more" href={pageUrl('Projects')}>
        {t('projects')} <Arrow />
      </a>
    </section>
  )
}

export function Home() {
  const pageUrl = usePageUrl()
  const { t } = useTranslation(['Home', 'common'])
  const ref = useRef<HTMLDivElement>(null)
  const { paused, toggle } = useExperience(ref)
  const distances = {
    '--journey': (view.travel + 1.22) * 100 + 'vh',
    '--entry': view.aboutStart * 100 + 'vh',
    '--hold': (1 + view.aboutEnd - view.aboutStart) * 100 + 'vh',
  } as CSSProperties
  return (
    <div className="home" ref={ref} style={distances}>
      <div className="scene" aria-hidden="true">
        <span className="agent-label">{t('agent')}</span>
      </div>
      <span className="neuron-info" aria-hidden="true" hidden />
      <div className="journey">
        <section
          className="hero"
          onFocus={(event) => {
            if (event.target.matches(':focus-visible')) window.scrollTo(0, 0)
          }}
        >
          <StaticNetwork />
          <div className="headline">
            <h1>{t('heading')}</h1>
            <p>{t('body')}</p>
            <a className="home-action" href={pageUrl('Projects')}>
              {t('common:viewProjects')} <Arrow />
            </a>
          </div>
          <a className="explore" href="#about">
            {t('scroll')}
            <svg width="16" height="24" stroke="currentColor" fill="none" aria-hidden="true">
              <path d="M8 0v22m-6-6 6 6 6-6" />
            </svg>
          </a>
        </section>
        <section
          id="about"
          className="summary"
          onFocus={(event) => {
            if (event.target.matches(':focus-visible')) event.currentTarget.scrollIntoView()
          }}
        >
          <div className="reading wrap">
            <div>
              <h2>{t('about')}</h2>
              <p>{t('bio')}</p>
              <a className="more" href={pageUrl('About')}>
                {t('more')} <Arrow />
              </a>
            </div>
          </div>
        </section>
        <div className="network-key">
          <span>{t('actor')}</span>
          <div>
            {sizes.map((n, i) => (
              <span key={i}>
                {i > 0 && <Arrow />}
                {n}
              </span>
            ))}
          </div>
        </div>
        <div className="arena-guide">
          <strong>{t('demo')}</strong>
          <p>{t('guide')}</p>
        </div>
      </div>
      <button
        type="button"
        className="motion"
        onClick={toggle}
        title={paused ? t('resume') : t('pause')}
        aria-label={paused ? t('resume') : t('pause')}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
          <path d={paused ? 'M4 2l11 7-11 7z' : 'M4 3h3v12H4zm7 0h3v12h-3z'} />
        </svg>
      </button>
      <FeaturedWork />
      <section className="get-in-touch wrap">
        <h2>{t('contact')}</h2>
        <a className="home-action" href={pageUrl('Contact')}>
          {t('reach')} <Arrow />
        </a>
      </section>
    </div>
  )
}
