import {
  Color,
  InstancedMesh,
  LineSegments,
  Mesh,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three'
import { neurons } from './network/layout'
import { cameraAt, progress } from './camera'
import { smooth, view } from './config'
import { pointerController } from './interaction'
import { demonstrationPolicy } from './network/demonstrationPolicy'
import { networkRenderer } from './network/networkRenderer'
import { Environment } from './simulation/environment'
import { simulationRenderer } from './simulation/simulationRenderer'

export function createScene(
  root: HTMLElement,
  context: WebGL2RenderingContext,
  fail: () => void,
  describe: (layer: number, index: number, value: number) => string,
) {
  const canvas = context.canvas as HTMLCanvasElement
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: false })
  const scene = new Scene()
  scene.background = new Color(view.background)
  const camera = new PerspectiveCamera(40, 1, 0.065, 150)
  const world = new Environment(demonstrationPolicy())
  const network = networkRenderer(world.actor)
  const arena = simulationRenderer(world)
  scene.add(network.group, arena.group)
  const pointer = pointerController()
  const agentLabel = root.querySelector<HTMLElement>('.agent-label')!
  const tooltip = root.querySelector<HTMLElement>('.neuron-info')!
  let annotated = -1,
    lastValue = 0
  let frame = 0,
    last = 0,
    paused = false,
    stopped = false
  let scroll = 0,
    dim = 0
  const style = root.style
  function draw(timestamp: number) {
    frame = 0
    if (stopped || document.hidden) return
    const dt = last && !paused ? Math.max(0, Math.min(0.1, (timestamp - last) / 1000)) : 0
    last = timestamp
    const cursor = paused ? undefined : pointer.read(dt)
    cameraAt(camera, scroll, pointer.pan.x, pointer.pan.y, innerHeight)
    world.update(
      dt * view.speed * (1 - 0.78 * dim),
      cursor ? pointer.target(camera, scroll) : undefined,
      pointer.card && !!cursor,
    )
    network.group.visible = scroll < 0.93
    arena.group.visible = scroll > 0.68
    const hovered = network.group.visible
      ? network.update(camera, world.time, dt, world.action, pointer.overText ? undefined : cursor)
      : -1
    if (hovered !== annotated) tooltip.hidden = hovered < 0
    if (hovered >= 0 && cursor) {
      if (hovered !== annotated || timestamp - lastValue > 140) {
        const { layer, index } = neurons[hovered]
        tooltip.textContent = describe(layer, index, world.actor.values[layer][index])
        lastValue = timestamp
      }
      tooltip.style.left = (1 + cursor.x) * 50 + '%'
      const top = (1 - cursor.y) * 0.5
      // Place the readout above or below the central headline.
      const anchor = scroll < 0.1 && top > 0.36 && top < 0.68 ? (top < 0.5 ? 0.36 : 0.72) : top
      tooltip.style.top = Math.max(138, anchor * innerHeight) + 'px'
      tooltip.classList.toggle('left', cursor.x > 0.28)
    }
    annotated = hovered
    if (arena.group.visible) {
      const agent = arena.update(camera)
      agentLabel.style.left = (agent.x + 1) * 50 + '%'
      agentLabel.style.top = (1 - agent.y) * 50 + '%'
      agentLabel.classList.toggle('left', agent.x > 0.5)
    }
    renderer.render(scene, camera)
    if (!paused) schedule()
  }
  function schedule() {
    if (!frame && !document.hidden && !stopped) frame = requestAnimationFrame(draw)
  }

  function onScroll() {
    const y = window.scrollY / innerHeight
    scroll = progress(window.scrollY, innerHeight)
    const hero = 1 - smooth(0.03, 0.4, y)
    const about =
      smooth(view.aboutStart - 0.24, view.aboutStart, y) *
      (1 - smooth(view.aboutEnd, view.aboutEnd + 0.24, y))
    const reveal = smooth(0.87, 0.97, scroll)
    const work = smooth(view.travel + 0.06, view.travel + 0.85, y)
    dim = smooth(root.offsetHeight / innerHeight - 1.65, root.offsetHeight / innerHeight - 0.75, y)
    root.toggleAttribute('data-past-hero', hero < 0.15)
    root.toggleAttribute('data-outside-about', about < 0.15)
    style.setProperty('--hero', String(hero))
    style.setProperty('--lift', Math.min(window.scrollY * 0.65, innerHeight * 0.27) + 'px')
    style.setProperty('--about', String(about))
    style.setProperty('--network', String(1 - smooth(0.79, 0.9, scroll)))
    style.setProperty(
      '--arena',
      String(reveal * (1 - smooth(view.travel + 0.08, view.travel + 0.31, y))),
    )
    style.setProperty('--shade', String(0.48 * work + 0.45 * dim))
    schedule()
  }
  function resize() {
    const w = innerWidth,
      h = innerHeight
    camera.aspect = w / h
    renderer.setPixelRatio(Math.min(devicePixelRatio, view.pixelRatio))
    renderer.setSize(w, h, false)
    onScroll()
  }
  function visibility() {
    cancelAnimationFrame(frame)
    frame = last = 0
    schedule()
  }
  // Chrome can restore the shorter static layout before the scene chunk
  // arrives. Keep the position on this history entry, in viewport units.
  function remember() {
    const state = history.state as Record<string, unknown> | null
    history.replaceState({ ...state, homeProgress: scrollY / innerHeight }, '')
  }
  const events = new AbortController()
  const { signal } = events
  function dispose() {
    stopped = true
    cancelAnimationFrame(frame)
    events.abort()
    pointer.dispose()
    arena.dispose()
    network.dispose()
    tooltip.hidden = true
    const resources = new Set<{ dispose: () => void }>()
    scene.traverse((object) => {
      if (object instanceof InstancedMesh) resources.add(object)
      if (object instanceof Mesh || object instanceof LineSegments) {
        const mesh: Mesh | LineSegments = object
        resources.add(mesh.geometry)
        if (Array.isArray(mesh.material))
          mesh.material.forEach((material) => resources.add(material))
        else resources.add(mesh.material)
      }
    })
    resources.forEach((resource) => resource.dispose())
    renderer.dispose()
    canvas.remove()
    const y = scrollY / innerHeight
    const work = root.querySelector<HTMLElement>('.featured')!
    const workTop = work.getBoundingClientRect().top
    delete root.dataset.live
    delete root.dataset.pastHero
    delete root.dataset.outsideAbout
    for (const variable of ['--hero', '--lift', '--about', '--network', '--arena', '--shade'])
      style.removeProperty(variable)
    if (workTop < innerHeight) window.scrollBy(0, work.getBoundingClientRect().top - workTop)
    else if (y > 1.2) root.querySelector('#about')?.scrollIntoView()
  }
  try {
    root.querySelector('.scene')!.append(canvas)
    const work = root.querySelector<HTMLElement>('.featured')!
    const workTop = work.getBoundingClientRect().top
    const y = scrollY / innerHeight
    root.dataset.live = ''
    const state = history.state as { homeProgress?: number } | null
    if (typeof state?.homeProgress === 'number') {
      window.scrollTo(0, state.homeProgress * innerHeight)
      history.replaceState({ ...state, homeProgress: undefined }, '')
    } else if (workTop < innerHeight * 0.35)
      window.scrollBy(0, work.getBoundingClientRect().top - workTop)
    else if (y > 0.6 || location.hash === '#about') root.querySelector('#about')?.scrollIntoView()
    window.addEventListener('pagehide', remember, { signal })
    window.addEventListener('scroll', onScroll, { passive: true, signal })
    window.addEventListener('resize', resize, { signal })
    document.addEventListener('visibilitychange', visibility, { signal })
    canvas.addEventListener('webglcontextlost', fail, { signal })
    resize()
    world.update(1 / 60)
    last = performance.now() - 100
    cancelAnimationFrame(frame)
    draw(performance.now())
  } catch (error) {
    dispose()
    throw error
  }
  return {
    dispose,
    pause(next: boolean) {
      paused = next
      visibility()
    },
  }
}
