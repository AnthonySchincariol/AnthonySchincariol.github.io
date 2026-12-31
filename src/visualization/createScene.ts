import {
  Color,
  InstancedMesh,
  LineSegments,
  Mesh,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import { offsets } from './network/layout'
import { cameraAt, inspectionCamera, navigationPath, progress } from './camera'
import { clamp, RenderBudget, smooth, view } from './config'
import { pointerController } from './interaction'
import { networkRenderer } from './network/networkRenderer'
import { Playback } from './simulation/playback'
import { simulationRenderer, contactPaths } from './simulation/simulationRenderer'
import { readout } from './readout'
import { loadModels, type Algorithm, type Models } from './network/models'
import { combat, type Environment } from './simulation/environment'
export { loadModels }

export function createScene(
  root: HTMLElement,
  context: WebGL2RenderingContext,
  models: Models,
  fail: () => void,
  onFinished: (finished: boolean) => void,
) {
  const canvas = context.canvas as HTMLCanvasElement
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: false })
  const budget = new RenderBudget()
  const scene = new Scene()
  scene.background = new Color(view.background)
  const camera = new PerspectiveCamera(40, 1, 0.065, 160)
  const world = new Playback(models)
  const cache = new Map<Environment, Models>([[combat, models]])
  const network = networkRenderer(world.actor)
  scene.add(network.group)
  const events = new AbortController()
  const { signal } = events
  const main = root.querySelector<HTMLElement>('.scene')!
  const modal = root.querySelector('dialog')!
  const expanded = modal.querySelector<HTMLElement>('.inspect-network')!
  const board = modal.querySelector<HTMLElement>('.board')!
  const inline = simulationRenderer(root.querySelector<HTMLElement>('.inline-demo')!)
  const inspectBoard = simulationRenderer(modal)
  const networkKey = root.querySelector<HTMLElement>('.network-key')!
  const display = readout(networkKey, world)
  const contact = contactPaths(root)
  const pins = [offsets[3], 38, offsets[3] + 6, 108]
  const stages = Array.from(root.querySelectorAll<HTMLElement>('.stage'), (node) => ({
    node,
    start: Number(node.dataset.start),
    end: Number(node.dataset.end),
    initial: 0,
  }))
  const pointer = pointerController(signal, schedule)
  let advance: ((now: number) => void) | undefined
  let labelY = 0
  let finished = false
  let frame = 0,
    last = 0,
    paused = false,
    interactive = false,
    time = 0,
    y = 0,
    route = -1,
    stopped = false
  const projected = new Vector3()
  function project(id: number) {
    const rect = canvas.getBoundingClientRect()
    projected.copy(network.positions[id]).project(camera)
    return {
      x: rect.left + ((1 + projected.x) * rect.width) / 2,
      y: rect.top + ((1 - projected.y) * rect.height) / 2,
    }
  }

  function draw(now: number) {
    frame = 0
    if (stopped || document.hidden) return
    const dt = last && !paused ? Math.min(0.1, Math.max(0, (now - last) / 1000)) : 0
    last = now
    if (budget.observe(dt) && canvas.width * canvas.height > view.reducedPixels) sizeBuffer()
    const navigating = !!advance
    advance?.(now)
    const inspecting = modal.open
    const demo = y > view.demoStart - 0.27 && y < view.demoEnd + 0.21
    const ending = y > view.contact - 0.3
    if (inspecting) inspectionCamera(camera)
    else {
      const pan = pointer.follow(navigating ? 0 : dt)
      const brightness = cameraAt(camera, progress(scrollY, innerHeight), pan.x, pan.y, innerHeight)
      main.style.opacity = String(brightness)
    }
    // Keep the last real decision during withdrawal. No hidden episodes.
    const playing = inspecting || y < view.demoEnd + 0.21
    if (playing) world.update(dt)
    if (finished !== (world.state.result !== 'running')) {
      finished = world.state.result !== 'running'
      onFinished(finished)
    }
    time +=
      dt *
      (inspecting
        ? 1
        : y > view.demoEnd
          ? 0.24
          : y >= view.aboutStart && y <= view.aboutEnd
            ? 0.48
            : 1)
    const cursor = !advance && !inspecting && y < view.demoEnd ? pointer.cursor : undefined
    const hit = network.update(
      camera,
      time,
      dt,
      world.actor,
      ending && route >= 0 ? pins[route] : -1,
      cursor,
      playing && !finished ? world.phase : 1,
      Math.min(canvasHeight, canvas.height),
    )
    pointer.dwell.update(cursor ? hit : -1, now)
    if (inspecting || demo) {
      const output = project(offsets[3] + world.actor.action)
      if (inspecting) inspectBoard(world, output)
      else inline(world, output)
    }
    if (!inspecting) {
      if (ending) contact(project, pins, route, time * 3)
      display(labelY, pointer.dwell.selected)
    }
    renderer.render(scene, camera)
    if (!paused || (pointer.dwell.candidate >= 0 && pointer.dwell.selected < 0)) schedule()
  }
  function schedule() {
    if (!frame && !document.hidden && !stopped) frame = requestAnimationFrame(draw)
  }
  function onScroll() {
    if (advance) return
    position()
  }
  function position(transition?: { to: number; t: number; hero: number; key: number }) {
    pointer.dismiss()
    y = scrollY / innerHeight
    const outgoing = transition ? 1 - smooth(0, 0.22, transition.t) : 1
    const incoming = transition ? smooth(0.72, 1, transition.t) : 1
    function opacity(start: number, initial: number, visible: number) {
      if (!transition) return visible
      const limit = start === transition.to ? Math.max(initial, incoming) : initial * outgoing
      return Math.min(visible, limit)
    }
    const hero = opacity(0, transition?.hero ?? 1, 1 - smooth(0.02, 0.42, y))
    root.style.setProperty('--hero', String(hero))
    root.style.setProperty('--bottom', Math.max(0, (y - view.travel) * innerHeight + 14) + 'px')
    root.style.setProperty('--lift', Math.min(scrollY * 0.64, innerHeight * 0.28) + 'px')
    root.toggleAttribute('data-past-hero', hero < 0.2)
    for (const { node, start, end, initial } of stages) {
      const fade = node.id === 'contact' ? 0.32 : node.id === 'about' ? 0.16 : 0.19
      const visible =
        smooth(start - fade, start, y) *
        (node.id === 'contact' ? 1 : 1 - smooth(end, end + 0.19, y))
      const reveal = opacity(start, initial, visible)
      node.style.setProperty('--reveal', String(reveal))
      // Crossfade with the first project's entrance, never its exit.
      if (start === view.projects[0][0]) {
        if (!transition) {
          labelY = y
          networkKey.hidden = scrollY >= Math.round(start * innerHeight)
          networkKey.style.opacity = networkKey.hidden ? '0' : String(1 - reveal)
        } else {
          // Keep the outgoing label until it fades, then show only the destination.
          const arriving = transition.t >= 0.5
          if (arriving) labelY = transition.to
          const alpha = arriving
            ? Number(transition.to < start) * incoming
            : transition.key * outgoing
          networkKey.hidden = alpha === 0
          networkKey.style.opacity = String(alpha)
        }
      }
      if (node.id === 'simulation')
        node.style.setProperty(
          '--align',
          0.8 * innerHeight * clamp(y - clamp(y, start, end), -fade, 0.21) + 'px',
        )
      node.toggleAttribute('data-active', reveal > 0.55)
    }
    schedule()
  }
  function navigate(to: number, duration: number, update: (progress: number) => void) {
    const path = navigationPath(camera, scrollY / innerHeight, to, pointer.follow(0), innerHeight)
    const start = performance.now()
    const hero = Number(root.style.getPropertyValue('--hero'))
    const key = Number(networkKey.style.opacity)
    for (const stage of stages)
      stage.initial = Number(stage.node.style.getPropertyValue('--reveal'))
    advance = (now) => {
      const t = clamp((now - start) / duration)
      const fraction = smooth(0, 1, t)
      window.scrollTo(0, path(fraction) * innerHeight)
      if (t === 1) advance = undefined
      position(advance ? { to, t, hero, key } : undefined)
      update(fraction)
    }
    schedule()
  }
  function cancelNavigation() {
    if (!advance) return
    advance = undefined
    onScroll()
  }
  let canvasHeight = innerHeight
  function sizeBuffer() {
    const slot = modal.open ? expanded : main
    const width = slot.clientWidth
    canvasHeight = slot.clientHeight
    camera.aspect = width / canvasHeight
    renderer.setDrawingBufferSize(
      width,
      canvasHeight,
      budget.ratio(width, canvasHeight, devicePixelRatio),
    )
  }
  // Keep the same reading position when the desktop window changes height.
  let viewportHeight = innerHeight
  function resize() {
    if (viewportHeight !== innerHeight) {
      viewportHeight = innerHeight
      window.scrollTo(0, y * innerHeight)
    }
    sizeBuffer()
    onScroll()
  }
  function visibility() {
    cancelAnimationFrame(frame)
    frame = last = 0
    schedule()
  }
  function remember() {
    const state = history.state as Record<string, unknown> | null
    history.replaceState({ ...state, homeProgress: scrollY / innerHeight }, '')
  }
  let fade: Animation | undefined
  function expand(open: boolean) {
    if (open === modal.open || modal.inert) return
    if (open) {
      modal.showModal()
      expanded.append(canvas)
      modal.querySelector<HTMLButtonElement>('.close')!.focus({ preventScroll: true })
      resize()
      visibility()
      fade = modal.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' })
    } else {
      const opacity = getComputedStyle(modal).opacity
      fade?.cancel()
      modal.inert = true
      fade = modal.animate([{ opacity }, { opacity: 0 }], { duration: 200, easing: 'ease-in' })
      fade.onfinish = () => {
        if (stopped) return
        main.append(canvas)
        modal.close()
        modal.inert = false
        resize()
        visibility()
      }
    }
  }
  function dispose() {
    stopped = true
    cancelAnimationFrame(frame)
    events.abort()
    fade?.cancel()
    modal.inert = false
    if (modal.open) modal.close()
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
    delete root.dataset.live
    delete root.dataset.pastHero
    for (const key of ['--hero', '--lift', '--bottom']) root.style.removeProperty(key)
    const current = stages.find((s) => s.node.hasAttribute('data-active'))
    if (current && root.isConnected) current.node.scrollIntoView()
  }
  try {
    main.append(canvas)
    const visible = stages.find((s) => {
      const rect = s.node.getBoundingClientRect()
      return rect.top <= innerHeight * 0.5 && rect.bottom > innerHeight * 0.5
    })
    root.dataset.live = ''
    const state = history.state as { homeProgress?: number } | null
    if (typeof state?.homeProgress === 'number') {
      window.scrollTo(0, state.homeProgress * innerHeight)
      history.replaceState({ ...state, homeProgress: undefined }, '')
    } else if (location.hash === '#introduction') window.scrollTo(0, 0)
    else {
      const anchor = document.getElementById(location.hash.slice(1))?.closest('.stage')
      const target = anchor ?? visible?.node
      target?.scrollIntoView()
    }
    window.addEventListener('pagehide', remember, { signal })
    window.addEventListener('scroll', onScroll, { passive: true, signal })
    window.addEventListener('resize', resize, { signal })
    document.addEventListener('visibilitychange', visibility, { signal })
    canvas.addEventListener('webglcontextlost', fail, { signal })
    board.addEventListener(
      'pointermove',
      (e) => {
        if (!interactive) return
        const r = board.getBoundingClientRect()
        world.target = {
          x: Math.floor(((e.clientX - r.left) * 12) / r.width),
          y: Math.floor(((e.clientY - r.top) * 12) / r.height),
        }
      },
      { signal },
    )
    root.querySelectorAll<HTMLElement>('[data-route]').forEach((el, i) => {
      for (const name of ['pointerenter', 'focus'])
        el.addEventListener(
          name,
          () => {
            route = i
            schedule()
          },
          { signal },
        )
      for (const name of ['pointerleave', 'blur'])
        el.addEventListener(
          name,
          () => {
            route = -1
            schedule()
          },
          { signal },
        )
    })
    resize()
    visibility()
  } catch (error) {
    dispose()
    throw error
  }
  return {
    dispose,
    navigate,
    cancelNavigation,
    expand,
    async selectEnvironment(environment: Environment) {
      const pair = cache.get(environment) ?? (await loadModels(signal, environment))
      signal.throwIfAborted()
      cache.set(environment, pair)
      world.setEnvironment(environment, pair)
      visibility()
      return { algorithm: world.algorithm, hasIPPO: Boolean(pair.IPPO) }
    },
    restart() {
      world.restart()
      visibility()
    },
    newScenario() {
      world.newScenario()
      visibility()
    },
    singleStep() {
      if (!paused || !modal.open) return
      world.singleStep()
      schedule()
    },
    configure(next: {
      paused?: boolean
      speed?: number
      selected?: number
      algorithm?: Algorithm
      interactive?: boolean
    }) {
      if (next.paused !== undefined) paused = next.paused
      if (next.speed !== undefined) world.speed = next.speed
      if (next.selected !== undefined) world.selected = next.selected
      if (next.algorithm && next.algorithm !== world.algorithm) world.restart(next.algorithm)
      if (next.interactive !== undefined) {
        interactive = next.interactive
        if (!interactive) world.target = undefined
      }
      visibility()
    },
  }
}
