import { useRef, type CSSProperties, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageUrl } from '../hooks/usePageUrl'
import { previews } from '../components/home/ProjectPreview'
import { StaticNetwork } from '../components/home/StaticNetwork'
import { useExperience } from '../components/home/useExperience'
import { Inspector, Pathways, Simulation } from '../components/home/Simulation'
import { view } from '../visualization/config'
import './Home.css'

function Stage({
  id,
  start,
  end,
  children,
}: {
  id: string
  start: number
  end: number
  children: ReactNode
}) {
  return (
    <section
      id={id}
      data-start={start}
      data-end={end}
      className="stage"
      style={
        { '--start': start * 100 + 'vh', '--span': (1 + end - start) * 100 + 'vh' } as CSSProperties
      }
      onFocus={(event) => {
        if (event.target.matches(':focus-visible') && event.currentTarget.closest('[data-live]')) {
          const y = scrollY / innerHeight
          if (y < start - 0.002 || (y > end + 0.002 && id !== 'contact'))
            window.scrollTo(0, (innerHeight * (start + end)) / 2)
        }
      }}
    >
      <div className="frame">{children}</div>
    </section>
  )
}

const projects = ['review', 'transfer', 'engine'] as const

function FeaturedWork() {
  const { t } = useTranslation('Home')
  const pageUrl = usePageUrl()
  return projects.map((id, i) => {
    const Media = previews[id]
    const [start, end] = view.projects[i]
    return (
      <Stage key={id} id={id} start={start} end={end}>
        <article className="wrap" aria-labelledby={id + '-title'}>
          <div className="copy">
            <span className="caption">{t('provisional')}</span>
            <h2 id={id + '-title'}>{t(`${id}.title`)}</h2>
            <p>{t(`${id}.summary`)}</p>
            <ul>
              {t(`${id}.tech`)
                .split(' · ')
                .map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
            </ul>
            {i === 2 && (
              <a className="more" href={pageUrl('Projects')}>
                {t('projects')} <span aria-hidden="true">→</span>
              </a>
            )}
          </div>
          <div className="preview">
            <Media />
          </div>
        </article>
        <div className="progress live-only">
          <span>0{i + 1} / 03</span>
          {projects.map((p) => (
            <a
              key={p}
              href={'#' + p}
              aria-label={t(`${p}.title`)}
              aria-current={p === id ? 'step' : undefined}
            />
          ))}
        </div>
      </Stage>
    )
  })
}

function Contact() {
  const { t } = useTranslation('Home')
  const pageUrl = usePageUrl()
  return (
    <Stage id="contact" start={view.contact} end={view.travel}>
      <h2>{t('contact')}</h2>
      <Pathways count={4} />
      <div className="destinations">
        {[t('email'), t('linkedin'), t('github'), t('resumeFile')].map((label, i) => (
          <span key={label} role="link" tabIndex={0} aria-disabled="true" data-route={i}>
            {label}
            <small>{t('unavailable')}</small>
          </span>
        ))}
      </div>
      <a className="more" href={pageUrl('Contact')}>
        {t('reach')} <span aria-hidden="true">→</span>
      </a>
    </Stage>
  )
}

export function Home() {
  const { t } = useTranslation('Home')
  const ref = useRef<HTMLDivElement>(null)
  const c = useExperience(ref)
  const pageUrl = usePageUrl()
  const motion = c.paused ? t('resume') : t('pause')
  return (
    <div
      ref={ref}
      className="home"
      data-paused={c.paused || undefined}
      style={{ '--journey': (view.travel + 1) * 100 + 'vh' } as CSSProperties}
    >
      <div className="scene" aria-hidden="true" />
      <button
        type="button"
        className="motion"
        onClick={c.toggle}
        title={motion}
        aria-label={motion}
      >
        <svg width="16" height="16" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
          <path d={c.paused ? 'M4 2l11 7-11 7z' : 'M4 3h3v12H4zm7 0h3v12h-3z'} />
        </svg>
      </button>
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
        </div>
        <a className="explore" href="#about" aria-label={t('scroll')} />
      </section>
      <Stage id="about" start={view.aboutStart} end={view.aboutEnd}>
        <div className="reading wrap">
          <div className="copy">
            <h2>{t('about')}</h2>
            <p>{t('bio')}</p>
            <a className="more" href={pageUrl('About')}>
              {t('more')} <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </Stage>
      <Stage id="simulation" start={view.demoStart} end={view.demoEnd}>
        <Simulation control={c} />
      </Stage>
      <FeaturedWork />
      <Contact />
      <div className="network-key live-only" aria-hidden="true">
        <span />
        <strong />
      </div>
      <Inspector control={c} />
    </div>
  )
}
