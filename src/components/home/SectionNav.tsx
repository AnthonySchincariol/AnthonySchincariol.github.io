import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { projects } from '../../projects/catalog'
import { clamp, view } from '../../visualization/config'
import type { Experience } from './useExperience'
import './SectionNav.css'

export function navigationDuration(from: number, to: number) {
  // Three project links share one main section. Count their individual
  // positions only when travelling within that group.
  const section = (index: number) => Math.min(index, 3) + Number(index > 5)
  const distance = Math.abs(section(from) - section(to)) || Math.abs(from - to)
  return [600, 600, 800, 1000, 1250][distance]
}

function trackSections(nav: HTMLElement, scene: Experience['scene']) {
  const home = nav.closest<HTMLElement>('.home')!
  const hint = home.querySelector<HTMLElement>('.scroll-hint')!
  const footer = document.querySelector('footer')!
  const shortcuts = '.section-nav a, .scroll-hint, a[href="#introduction"]'
  const links = Array.from(nav.querySelectorAll('a'))
  const targets = links.map((link) => document.getElementById(link.hash.slice(1))!)
  const events = new AbortController()
  const { signal } = events
  let animatedY: number | undefined
  let active = -1
  let lastY = scrollY
  let returning = false
  let hintTimer = 0

  function dismissHint() {
    clearTimeout(hintTimer)
    if (!hint.inert) hint.inert = true
  }
  function startHint() {
    dismissHint()
    if (scrollY > 4 || (location.hash && location.hash !== '#introduction')) return
    hintTimer = window.setTimeout(() => {
      if (scrollY <= 4) hint.inert = false
    }, 2000)
  }
  startHint()
  window.addEventListener(
    'pageshow',
    (event) => {
      if (event.persisted) startHint()
    },
    { signal },
  )

  function measure() {
    const live = home.hasAttribute('data-live')
    const end = live ? view.travel * innerHeight : Math.max(0, home.offsetHeight - innerHeight)
    const positions = targets.map((target, index) => {
      if (!index) return 0
      return live
        ? Number(target.dataset.start) * innerHeight
        : Math.min(end, target.offsetTop - parseFloat(getComputedStyle(target).scrollMarginTop))
    })
    const lead = innerHeight * (live ? 0.09 : 0.2)
    const starts = positions.map((y, i) => (i ? y - lead : 0))
    return { end, positions, starts, live }
  }

  let layout = measure()
  function sectionAt(y: number) {
    return Math.max(
      0,
      layout.starts.findLastIndex((start) => y >= start),
    )
  }
  function update() {
    if (layout.live !== home.hasAttribute('data-live')) layout = measure()
    const { end, starts } = layout
    const y = animatedY ?? scrollY
    const index = sectionAt(y)
    const overlap = innerHeight - footer.getBoundingClientRect().top
    if (overlap <= 0 || scrollY > lastY) returning = false
    else if (scrollY < lastY) returning = true
    lastY = scrollY
    // As soon as the user reverses, bring the links back above the footer.
    nav.inert = !returning && overlap >= (innerWidth <= 600 ? 26 : 36)
    nav.style.setProperty('--footer-offset', returning ? Math.max(0, overlap) + 'px' : '0px')
    if (index !== active) {
      const alias =
        location.hash === '#projects' && links[index].hash === '#' + projects[0].fragment
      if (active >= 0 && animatedY === undefined && !alias && (index || location.hash)) {
        history.replaceState(history.state, '', links[index].hash)
      }
      active = index
      links.forEach((link, i) => {
        link.toggleAttribute('data-complete', i < active)
        if (i === active) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      })
    }
    const start = starts[active]
    const fill = clamp((y - start) / Math.max(1, (starts[active + 1] ?? end) - start))
    links[active].style.setProperty('--fill', String(fill))
  }

  function cancel(event?: Event) {
    if (animatedY === undefined) return
    // A second shortcut replaces the route directly, retaining the current
    // camera and fades until the new click or Enter activation.
    if (
      (event?.type === 'pointerdown' ||
        (event instanceof KeyboardEvent && event.key === 'Enter')) &&
      event.target instanceof Element &&
      event.target.closest(shortcuts)
    )
      return
    scene.current?.cancelNavigation()
    animatedY = undefined
    if (event && event.type !== 'popstate') {
      history.replaceState(history.state, '', links[sectionAt(scrollY)].hash)
      update()
    }
  }

  function navigate(event: MouseEvent) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const link =
      event.target instanceof Element && event.target.closest<HTMLAnchorElement>(shortcuts)
    if (!link) return
    const index = links.findIndex((item) => item.hash === link.hash)
    if (index < 0) return
    event.preventDefault()
    dismissHint()
    if (animatedY !== undefined) history.replaceState(null, '', link.hash)
    else if (location.hash !== link.hash) history.pushState(null, '', link.hash)
    const from = animatedY ?? scrollY
    const to = layout.positions[index]
    const finish = () => {
      animatedY = undefined
      update()
      if (event.detail === 0) targets[index].focus({ preventScroll: true })
    }
    if (!scene.current || home.hasAttribute('data-paused') || Math.abs(scrollY - to) < 2) {
      cancel()
      window.scrollTo(0, to)
      finish()
      return
    }
    // The bar covers the full document, including reading spans skipped by the camera.
    animatedY = from
    const duration = navigationDuration(sectionAt(scrollY), index)
    scene.current.navigate(Number(targets[index].dataset.start ?? 0), duration, (fraction) => {
      if (fraction === 1) return finish()
      animatedY = from + (to - from) * fraction
      update()
    })
  }

  document.addEventListener('click', navigate, { signal })
  window.addEventListener(
    'scroll',
    (event) => {
      if (scrollY > 4) dismissHint()
      if (animatedY !== undefined && scrollY !== lastY) cancel(event)
      if (animatedY === undefined) update()
    },
    { passive: true, signal },
  )
  for (const name of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate', 'pagehide']) {
    window.addEventListener(name, cancel, { passive: true, signal })
  }
  function refresh() {
    if (!scene.current) cancel()
    layout = measure()
    update()
  }
  const resize = new ResizeObserver(refresh)
  resize.observe(home)
  window.addEventListener('resize', cancel, { signal })
  window.addEventListener('resize', refresh, { signal })
  update()
  return () => {
    cancel()
    dismissHint()
    resize.disconnect()
    events.abort()
  }
}

export function SectionNav({ scene }: Pick<Experience, 'scene'>) {
  const { t } = useTranslation(['Home', 'common'])
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (ref.current && window.ResizeObserver) return trackSections(ref.current, scene)
  }, [scene])
  const segment = (fragment: string, name: string) => (
    <a key={fragment} aria-label={name} href={'#' + fragment}>
      <span>{name}</span>
    </a>
  )
  return (
    <>
      <a className="scroll-hint" href="#about" inert>
        <span>{t('scrollHint')}</span>
        <svg width="168" height="14" viewBox="0 0 168 14" aria-hidden="true">
          <path d="M1 1 84 12 167 1" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </a>
      <nav className="section-nav" aria-label={t('sections')} ref={ref}>
        {segment('introduction', t('introduction'))}
        {segment('about', t('common:nav.About'))}
        {segment('simulation', t('simulation'))}
        <div role="group" aria-label={t('common:nav.Projects')}>
          {projects.map(({ id, fragment }) => segment(fragment, t(`${id}.title`)))}
        </div>
        {segment('contact', t('contact'))}
      </nav>
    </>
  )
}
