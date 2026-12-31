import { test, expect, type Page } from '@playwright/test'
import { languages } from '../src/i18n/language'
import { resources } from '../src/i18n/resources'
import { routes } from '../src/routes'
import { view } from '../src/visualization/config'
import { neurons } from '../src/visualization/network/layout'

test.use({ locale: 'en-CA' })
test.afterEach(async ({ page }) => {
  expect((await page.pageErrors()).map((error) => error.message)).toEqual([])
  const shaderErrors = (await page.consoleMessages()).filter(
    (message) => message.type() === 'error' && /Shader Error|VALIDATE_STATUS/.test(message.text()),
  )
  expect(shaderErrors.map((message) => message.text())).toEqual([])
})

async function staticHome(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anthony Schincariol')
  await expect(page.locator('.static-network')).toBeVisible()
  await expect(page.locator('.static-network use[href="#optical-neuron"]')).toHaveCount(
    neurons.length,
  )
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('.motion')).toBeHidden()
  await expect(page.getByRole('article')).toHaveCount(3)
  await expect(page.getByText(resources['en-CA'].Home.bio)).toHaveCSS('opacity', '1')
  await expect(page.getByRole('link', { name: 'Contact me' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

test('localized portfolio sections, launcher outside menu and real destinations', async ({
  page,
  baseURL,
}) => {
  for (const locale of languages) {
    const { Home: t, common } = resources[locale]
    const paths = routes[locale]
    await page.goto('./' + paths.Home)
    const hub = page.getByRole('button', { name: common.hub.name })
    await expect(hub).toBeInViewport()
    await expect(hub).toBeDisabled()
    await expect(hub).toHaveAccessibleDescription(common.hub.missing)
    await expect(page.getByRole('combobox')).toHaveValue(locale)
    await expect(page.locator('.brand')).toHaveAttribute('href', '#introduction')
    await expect(page.getByRole('heading', { name: t.about })).toBeAttached()
    for (const [name, path] of [
      [t.more, paths.About],
      [t.reach, paths.Contact],
    ]) {
      await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute(
        'href',
        new URL(path, baseURL).pathname,
      )
    }
    await expect(page.locator('.headline p')).toHaveText(t.body)
    await expect(page.locator('#about p')).toHaveText([t.bio, t.specialty])
    const resume = page.locator('#about').getByRole('button', { name: t.downloadResume })
    await expect(resume).toBeDisabled()
    await expect(resume).toHaveAttribute('title', t.unavailable)
    await expect(page.locator('.scroll-hint')).toHaveText(t.scrollHint)
    await expect(page.locator('#simulation h2')).toHaveText(t.question)
    await expect(page.locator('#simulation .caption')).toHaveText(t.study)
    for (const project of [t.review, t.transfer, t.engine]) {
      const article = page.getByRole('article').filter({ hasText: project.title })
      await expect(article).toContainText(project.summary)
      await expect(article.getByRole('link', { name: t.viewProject })).toHaveAttribute(
        'href',
        new URL(paths.Projects, baseURL).pathname,
      )
      await expect(article.getByRole('button', { name: t.github })).toBeDisabled()
      expect(
        await article.evaluate((el) => {
          const text = el.querySelector('.copy')!.getBoundingClientRect()
          const media = el.querySelector('.preview')!.getBoundingClientRect()
          return innerWidth > 960 ? text.right <= media.left : text.bottom <= media.top
        }),
      ).toBe(true)
      await expect(article.getByRole('listitem')).toHaveText(project.tech.split(' · '))
    }
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    await expect(hub).toBeInViewport()
    await expect(page.getByRole('link', { name: t.reach })).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('reduced motion and narrow viewports keep the complete static page without the scene bundle', async ({
  page,
}) => {
  const scripts: string[] = []
  page.on('request', (r) => {
    if (r.resourceType() === 'script' || r.url().includes('/models/')) scripts.push(r.url())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await staticHome(page)
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  await staticHome(page)
  await page.goto('about/')
  await expect(page.locator('.studio')).toBeVisible()
  expect(scripts.some((url) => url.includes('createScene') || url.includes('/models/'))).toBe(false)
})

test('touch input keeps the static page even at desktop width', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 1440, height: 900 },
    baseURL,
  })
  try {
    const page = await context.newPage()
    await page.goto('./')
    await staticHome(page)
    expect(await page.pageErrors()).toEqual([])
  } finally {
    await context.close()
  }
})

test('WebGL failure keeps navigation, all sections and language switching', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('./')
  await staticHome(page)
  await page.getByRole('combobox').selectOption('fr-CA')
  await expect(page).toHaveURL('fr/')
  await page.getByRole('link', { name: 'En savoir plus sur moi' }).click()
  await expect(page).toHaveURL('fr/a-propos/')
})

test('keyboard access reaches the reading position and About page', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('link', { name: 'View projects' })).toHaveCount(0)
  await page.locator('.section-nav a[href="#about"]').focus()
  await expect(page.locator('.section-nav a[href="#about"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#about')).toBeFocused()
  await expect(page.locator('.reading')).toBeInViewport()
  await page.keyboard.press('Tab')
  const more = page.getByRole('link', { name: 'More about me' })
  await expect(more).toBeFocused()
  await expect(more).toBeInViewport()
  await expect(more).toHaveCSS('outline-style', 'solid')
  await more.press('Enter')
  await expect(page).toHaveURL('about/')
})

test('desktop scroll reverses while paused and a live motion change tears down WebGL', async ({
  page,
}, info) => {
  if (info.project.name === 'mobile') {
    await page.goto('./')
    await staticHome(page)
    return
  }
  await page.goto('./')
  const live = page.locator('.home[data-live] canvas')
  await expect(live).toBeVisible()
  await page.getByRole('button', { name: 'Pause motion' }).click()
  const resume = page.getByRole('button', { name: 'Resume motion' })
  await expect(resume).toBeVisible()
  const scroll = async (y: number) => page.evaluate((v) => scrollTo(0, v * innerHeight), y)
  await scroll(1.55)
  await expect(page.locator('#about')).toHaveCSS('opacity', '1')
  await expect(page.locator('.headline')).toHaveCSS('opacity', '0')
  await scroll(2.7)
  await expect(page.locator('#simulation')).toHaveCSS('opacity', '1')
  await scroll(view.travel)
  await expect(page.locator('#contact')).toHaveCSS('opacity', '1')
  await expect(page.locator('.network-key')).toBeHidden()
  await scroll(0)
  await expect(page.locator('.headline')).toHaveCSS('opacity', '1')
  await resume.click()
  await expect(page.locator('.neuron-info')).toHaveCount(0)
  const key = page.locator('.network-key')
  await page.mouse.move(125, 365)
  await expect(key).toHaveAttribute('data-inspecting')
  await expect(key).toContainText('Boundary or wall')
  await page.waitForTimeout(3000)
  await expect(key).toHaveAttribute('data-inspecting')
  await page.keyboard.press('Escape')
  await expect(key).not.toHaveAttribute('data-inspecting')
  await page.mouse.move(125, 365)
  await expect(key).toHaveAttribute('data-inspecting')
  await expect(key).toHaveCSS('animation-name', 'inspect-neuron')
  await page.locator('.motion').hover()
  await expect(key).not.toHaveAttribute('data-inspecting')
  await scroll(1.55)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(live).toHaveCount(0)
  await staticHome(page)
  await expect(page.locator('.reading h2')).toBeInViewport()
  await expect(page.locator('.headline')).toHaveCSS('opacity', '1')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(live).toHaveCount(1)
  await live.dispatchEvent('webglcontextlost')
  await staticHome(page)
})

test('compact navigation keeps the language switcher and the Hub clear of the links', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const locale of ['fr-CA', 'es-ES'] as const) {
    const mobile = info.project.name === 'mobile'
    await page.goto('./' + routes[locale].Home)
    await expect(page.getByRole('combobox')).toBeVisible()
    for (const width of mobile ? [320, 375] : [961, 1024, 1231, 1366]) {
      await page.setViewportSize({ width, height: 768 })
      const clear = await page.evaluate((mobile) => {
        const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
        const language = rect('select'),
          hub = rect('.hub button')
        return (
          language.right <= hub.left &&
          (mobile
            ? rect('.toggle').left >= hub.right && Math.abs(rect('.toggle').top - language.top) < 10
            : rect('nav').right + 10 < language.left)
        )
      }, mobile)
      expect(clear, locale + ' ' + String(width)).toBe(true)
    }
    await page.locator('.section-nav a[href="#about"]').click()
    const title = await page.locator('.reading h2').boundingBox()
    expect(title!.y).toBeGreaterThan(90)
  }
})

test('Back from About returns to a fully legible reading position', async ({ page }, info) => {
  await page.goto('./')
  if (info.project.name === 'desktop') {
    await expect(page.locator('canvas')).toBeVisible()
    await page.evaluate(() => scrollTo(0, 1.76 * innerHeight))
  } else await page.locator('.section-nav a[href="#about"]').click()
  const about = page.locator('#about')
  await expect(about).toHaveCSS('opacity', '1')
  await about.getByRole('link').click()
  await expect(page).toHaveURL('about/')
  await page.goBack()
  if (info.project.name === 'desktop') await expect(page.locator('canvas')).toBeVisible()
  await expect(about).toHaveCSS('opacity', '1')
  await expect(about.locator('h2')).toBeInViewport()
  await expect(page.locator('.scroll-hint')).toBeHidden()
})

test('the delayed introduction hint leads to About once per visit', async ({ page }, info) => {
  await page.goto('./')
  const hint = page.locator('.scroll-hint')
  await expect(hint).toBeHidden()
  await page.mouse.move(125, 365)
  await expect(hint).toBeVisible()
  await expect(hint).toHaveAccessibleName('Scroll through the network')
  await hint.click()
  await expect(hint).toBeHidden()
  await expect(page.locator('#about')).toHaveCSS('opacity', '1')
  await expect(page).toHaveURL(/#about$/)
  await page.locator('.brand').click()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await expect(page).toHaveURL(/#introduction$/)
  await page.waitForTimeout(2200)
  await expect(hint).toBeHidden()
  await page.reload()
  await expect(hint).toBeVisible()
  if (info.project.name === 'mobile') {
    for (const [width, height] of [
      [320, 568],
      [667, 375],
    ]) {
      await page.setViewportSize({ width, height })
      expect(
        await hint.evaluate((el) => {
          const bounds = el.getBoundingClientRect()
          return (
            bounds.top > document.querySelector('.headline')!.getBoundingClientRect().bottom &&
            bounds.bottom < document.querySelector('.section-nav')!.getBoundingClientRect().top
          )
        }),
      ).toBe(true)
    }
  }
  await page.evaluate(() => scrollBy(0, 40))
  await expect(hint).toBeHidden()
  await page.evaluate(() => scrollTo(0, 0))
  await expect(hint).toBeHidden()
})

test.describe('interactive desktop', () => {
  test.skip(({ viewport }) => !!viewport && viewport.width < 961, 'Desktop enhancement only')
  test('shortcut travel hides intermediate content and supports redirection and keyboard cancellation', async ({
    page,
  }) => {
    await page.goto('./')
    await expect(page.locator('.home[data-live] canvas')).toBeVisible()
    const frames = await page.evaluate(async () => {
      const results = []
      const stages = document.querySelectorAll('.stage:not(#contact)')
      document.querySelector<HTMLAnchorElement>('.section-nav [href="#contact"]')!.click()
      const start = performance.now()
      while (performance.now() - start < 1600) {
        await new Promise(requestAnimationFrame)
        results.push({
          scroll: scrollY / innerHeight,
          shown: Array.from(stages)
            .filter((stage) => Number(getComputedStyle(stage).opacity) > 0)
            .map((stage) => stage.id),
          active: document.querySelector<HTMLAnchorElement>('.section-nav [aria-current]')!.hash,
        })
      }
      return results
    })
    expect(frames.flatMap((frame) => frame.shown)).toEqual([])
    expect(frames.some((frame) => frame.scroll > 0 && frame.scroll < view.contact)).toBe(true)
    expect(
      frames.some((frame) => frame.active !== '#introduction' && frame.active !== '#contact'),
    ).toBe(true)
    await expect(page.locator('#contact')).toHaveCSS('opacity', '1')
    const nav = page.locator('.section-nav')
    const canvas = await page.locator('.home canvas').elementHandle()
    await page.locator('.brand').click()
    await expect(page).toHaveURL(/#introduction$/)
    await page.waitForFunction(() => scrollY < 6 * innerHeight)
    expect(await canvas.evaluate((el) => el.isConnected && scrollY > 0)).toBe(true)
    const redirected = await page.evaluate(() => {
      const before = scrollY
      document.querySelector<HTMLAnchorElement>('.section-nav [href="#simulation"]')!.click()
      return { before, after: scrollY }
    })
    expect(redirected.after).toBe(redirected.before)
    await expect(page.locator('#simulation')).toHaveCSS('opacity', '1')
    await expect(page).toHaveURL(/#simulation$/)
    await nav.locator('a').last().click()
    await page.waitForFunction(() => scrollY > 3.2 * innerHeight)
    await page.keyboard.press('ArrowLeft')
    const interrupted = await page.evaluate(() => scrollY / innerHeight)
    expect(interrupted).toBeLessThan(view.contact)
    await page.waitForTimeout(950)
    expect(await page.evaluate(() => scrollY / innerHeight)).toBe(interrupted)
    await expect(page).not.toHaveURL(/#contact$/)
  })
  test('tracks the active layer through the journey in every language', async ({ page }) => {
    const key = page.locator('.network-key')
    for (const locale of languages) {
      const t = resources[locale].Home
      await page.goto('./' + routes[locale].Home)
      await expect(page.locator('.home[data-live] canvas')).toBeVisible()
      await page.locator('.motion').click()
      const stages = [
        [0, t.actor, -1],
        [0.45, t.inputLayer, 0],
        [1, t.hiddenLayer.replace('{{number}}', '01'), 1],
        [1.7, t.hiddenLayer.replace('{{number}}', '02'), 2],
        [2.08, t.outputLayer, 3],
      ] as const
      for (const [y, label, active] of stages) {
        await page.evaluate((v) => scrollTo(0, v * innerHeight), y)
        await expect(key.locator('strong')).toHaveText(label)
        await expect(key.locator(':scope > span')).toHaveText('109 → 128 → 128 → 7')
        expect(
          await key
            .locator('b')
            .evaluateAll((nodes) =>
              nodes.map((node) => Array.from(node.parentElement!.children).indexOf(node)),
            ),
        ).toEqual(active < 0 ? [] : [active])
        if (active === 2) {
          await page.mouse.move(1005, 412)
          await expect(key).toHaveAttribute('data-inspecting')
          await expect(key.locator('strong')).toContainText(label)
          await page.mouse.move(50, 400)
          await expect(key).not.toHaveAttribute('data-inspecting')
          await expect(key.locator('strong')).toHaveText(label)
        }
      }
      await page.evaluate(() => scrollTo(0, 2.7 * innerHeight))
      // The output label already exists before the scroll reaches the board.
      await expect(page.locator('#simulation')).toHaveCSS('opacity', '1')
      await expect(key).toBeVisible()
      await expect(key).toHaveCSS('opacity', '1')
      await expect(key.locator('strong')).toHaveText(t.outputLayer)
      await expect(key.locator(':scope > span')).toHaveText('109 → 128 → 128 → 7')
      await expect(key.locator('b')).toHaveText('7')
      await page.mouse.move(720, 465)
      await expect(key).toHaveAttribute('data-inspecting')
      expect(Object.values(t.actions)).toContain(await key.locator('strong').textContent())
      await expect(key.locator(':scope > span')).toContainText(t.probability.split('{{')[0])
      await expect(key).not.toContainText(t.outputLayer)
      await expect(key).not.toContainText('109 → 128 → 128 → 7')
      await page.mouse.move(50, 400)
      await expect(key.locator('strong')).toHaveText(t.outputLayer)
      await expect(key.locator(':scope > span')).toHaveText('109 → 128 → 128 → 7')
      await expect(key.locator('b')).toHaveText('7')
      await expect(page.locator('#simulation .live-only p')).toHaveText([t.premise, t.compare])
      await expect(page.getByRole('button', { name: t.expand })).toHaveAttribute(
        'aria-haspopup',
        'dialog',
      )
      const first = view.projects[0][0]
      const scroll = (y: number) => page.evaluate((v) => scrollTo(0, v * innerHeight), y)
      await scroll(first - 0.095)
      await expect
        .poll(() => key.evaluate((el) => Number(getComputedStyle(el).opacity)))
        .toBeCloseTo(0.5, 1)
      await scroll(first)
      await expect(page.locator('#local-llm')).toHaveCSS('opacity', '1')
      await expect(key).toBeHidden()
      await scroll(view.demoEnd)
      await expect(key).toBeVisible()
      await expect(key).toHaveCSS('opacity', '1')
      await expect(key.locator('strong')).toHaveText(t.outputLayer)
      await scroll(1)
      await expect(key.locator('strong')).toHaveText(stages[2][1])
    }
  })

  test('failed actor pair returns to the full portfolio without a synthetic policy', async ({
    page,
  }) => {
    await page.route('**/models/**/mappo.bin', (route) => route.fulfill({ body: 'truncated' }))
    await page.goto('./')
    await expect(page.getByRole('status')).toContainText('interactive model')
    await staticHome(page)
    await expect(page.locator('.demo-shell')).toContainText('IPPO')
    await expect(page.getByRole('button', { name: 'Expand simulation' })).toBeHidden()
  })

  test('preserves MAPPO when the optional IPPO pair is unavailable', async ({ page }) => {
    await page.route('**/models/**/ippo.bin', (route) => route.abort())
    await page.goto('./#simulation')
    await expect(page.locator('canvas')).toBeVisible()
    await expect(page.getByRole('button', { name: 'IPPO · Unavailable' })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'MAPPO' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.locator('#simulation')).toHaveCSS('opacity', '1')
    await expect(page.locator('#simulation [data-step]')).toHaveCount(0)
  })

  test('uses one shared simulation, restores focus and scroll and pauses both views', async ({
    page,
    baseURL,
  }) => {
    const loads: string[] = []
    page.on('response', (r) => {
      if (r.url().includes('/models/')) loads.push(r.url())
    })
    await page.goto('./')
    await expect(page.locator('.home[data-live]')).toBeAttached()
    expect(loads.sort()).toEqual(
      ['ippo.bin', 'ippo.json', 'mappo.bin', 'mappo.json'].map(
        (file) => baseURL + 'models/enemy-movement/' + file,
      ),
    )
    await page.evaluate(() => scrollTo(0, 2.7 * innerHeight))
    await page.locator('.motion').click()
    const open = page.getByRole('button', { name: 'Expand simulation' })
    const before = await page.evaluate(() => scrollY)
    await expect(
      page.locator('.inline-demo').locator('[data-step],[data-result],[data-unit]'),
    ).toHaveCount(0)
    const inlineHealth = page.locator('.inline-demo .piece .hp')
    await expect(inlineHealth).toHaveCount(3)
    await expect(inlineHealth.first()).toHaveAttribute('stroke-dasharray', /\d/)
    const rings = await inlineHealth.evaluateAll((nodes) =>
      nodes.map((el) => el.getAttribute('stroke-dasharray')),
    )
    const inlinePositions = await page
      .locator('.inline-demo .piece')
      .evaluateAll((nodes) => nodes.map((el) => el.getAttribute('transform')))
    await open.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Close expanded view' })).toBeFocused()
    await expect(dialog.locator('canvas')).toHaveCount(1)
    await expect(page.locator('canvas')).toHaveCount(1)
    await expect(dialog.locator('[data-step]')).toHaveText(/^Step [0-9]+ \/ 250$/)
    await expect(dialog.locator('[data-result]')).toContainText('Agent 1')
    await expect(dialog.locator('[data-unit] b')).toHaveText([/HP/, /HP/, /HP/])
    await expect(dialog.locator('.hp')).toHaveCount(3)
    expect(
      await dialog
        .locator('.hp')
        .evaluateAll((nodes) => nodes.map((el) => el.getAttribute('stroke-dasharray'))),
    ).toEqual(rings)
    await expect(dialog.locator('[data-action]')).toHaveCount(7)
    await expect(dialog.locator('[data-action].selected')).toHaveCount(1)
    const odds = await dialog.locator('[data-action] b').allTextContents()
    expect(odds.reduce((sum, p) => sum + parseFloat(p), 0)).toBeCloseTo(100, 0)
    expect(
      await dialog
        .locator('.piece')
        .evaluateAll((nodes) => nodes.map((el) => el.getAttribute('transform'))),
    ).toEqual(inlinePositions)
    await dialog.getByRole('button', { name: 'Agent 2' }).click()
    await expect(dialog.locator('[data-result]')).toContainText('Agent 2')
    await dialog.getByRole('button', { name: 'IPPO' }).click()
    await expect(dialog.locator('[data-step]')).toHaveText('Step 0 / 250')
    await expect(dialog.locator('[data-action] b')).not.toHaveText(odds)
    const pieces = dialog.locator('.piece')
    const positions = () =>
      pieces.evaluateAll((nodes) => nodes.map((el) => el.getAttribute('transform')))
    const initial = await positions()
    await page.waitForTimeout(850)
    expect(await positions()).toEqual(initial)
    await dialog.getByRole('checkbox').check()
    await dialog.locator('.board').hover({ position: { x: 5, y: 5 } })
    await expect(dialog).toContainText('Interactive mode')
    await dialog.getByRole('button', { name: 'Resume motion' }).click()
    await expect(dialog.locator('[data-step]')).not.toHaveText('Step 0 / 250')
    await dialog.getByRole('button', { name: 'Pause motion' }).click()
    await dialog.getByRole('button', { name: 'Restart scenario' }).click()
    await expect.poll(positions).toEqual(initial)
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
    await expect(open).toBeFocused()
    expect(await page.evaluate(() => scrollY)).toBe(before)
    await expect(page.locator('#simulation [aria-pressed=true]')).toHaveText('IPPO')
    await expect(page.locator('.network-key')).toBeVisible()
    await expect(page.locator('.network-key strong')).toHaveText('Output layer')
    await expect(page.locator('.motion')).toHaveAccessibleName('Resume motion')
    await open.click()
    await expect(dialog.getByRole('checkbox')).not.toBeChecked()
    await dialog.getByRole('button', { name: 'Close expanded view' }).click()
    expect(loads).toHaveLength(4)
  })

  test('cycles localized environments in both views and loads the extra models only once', async ({
    page,
    baseURL,
  }) => {
    const loads: string[] = []
    page.on('request', (r) => {
      if (r.url().includes('/models/')) loads.push(r.url())
    })
    for (const locale of languages) {
      loads.length = 0
      const t = resources[locale].Home
      await page.setViewportSize(
        locale === 'en-CA' ? { width: 1440, height: 900 } : { width: 961, height: 620 },
      )
      await page.goto('./' + routes[locale].Home + '#simulation')
      await page.locator('.motion').click()
      const inline = page.locator('.inline-demo')
      const dialog = page.locator('dialog')
      const name = (n: number) => t.environment.replace('{{number}}', String(n))
      await expect(inline).toContainText(name(1))
      const info = inline.getByRole('button', { name: t.environmentInfo })
      await info.hover()
      await expect(inline.getByRole('tooltip')).toHaveText(t.environments['enemy-movement'])
      const next = inline.getByRole('button', { name: t.nextEnvironment })
      // Activate twice before React can render the loading state.
      await next.evaluate((button: HTMLButtonElement) => {
        button.click()
        button.click()
      })
      await expect(inline).toContainText(name(2))
      await expect(inline.locator('.walls')).toHaveAttribute('d', /^M/)
      await expect(inline.locator('.shield')).toBeHidden()
      await info.focus()
      await expect(inline.getByRole('tooltip')).toHaveText(t.environments.walls)
      await info.press('Escape')
      await expect(inline.getByRole('tooltip')).toBeHidden()
      await page.getByRole('button', { name: t.expand }).click()
      await expect(dialog).toHaveCSS('opacity', '1')
      await expect(dialog).toContainText(name(2))
      const walls = await inline.locator('.walls').getAttribute('d')
      await expect(dialog.locator('.walls')).toHaveAttribute('d', walls!)
      await dialog.getByRole('button', { name: t.nextEnvironment }).click()
      await expect(dialog).toContainText(name(3))
      await expect(dialog.locator('.walls')).toHaveAttribute('d', '')
      await expect(dialog.locator('.plate:visible')).toHaveCount(2)
      await expect(dialog.locator('.shield')).toBeVisible()
      await expect(dialog).toContainText(t.shieldOn)
      await dialog.getByRole('button', { name: t.environmentInfo }).hover()
      await expect(dialog.getByRole('tooltip')).toHaveText(t.environments['pressure-plates'])
      await expect(dialog.getByRole('tooltip')).toBeInViewport({ ratio: 1 })
      await expect(dialog.getByRole('slider', { name: t.speed })).toBeInViewport({ ratio: 1 })
      expect(
        await dialog.evaluate((d) => d.scrollWidth <= innerWidth && d.scrollHeight <= innerHeight),
      ).toBe(true)
      await dialog.getByRole('button', { name: 'IPPO' }).click()
      await dialog.getByRole('button', { name: t.close }).click()
      await expect(dialog).toBeHidden()
      await expect(inline).toContainText(name(3))
      await expect(inline.locator('.shield')).toBeVisible()
      await next.click()
      await expect(inline).toContainText(name(1))
      await expect(inline.locator('.plate:visible')).toHaveCount(0)
      await expect(inline.locator('.shield')).toBeHidden()
      await inline.getByRole('button', { name: t.previousEnvironment }).press('Enter')
      await expect(inline).toContainText(name(3))
      await expect(page.locator('#simulation [aria-pressed=true]')).toHaveText('IPPO')
      expect(loads.sort()).toEqual(
        ['enemy-movement', 'pressure-plates', 'walls'].flatMap((env) =>
          ['ippo.bin', 'ippo.json', 'mappo.bin', 'mappo.json'].map(
            (file) => baseURL + 'models/' + env + '/' + file,
          ),
        ),
      )
    }
  })

  test('steps only when paused, compares algorithms on the same board and resets speed on exit', async ({
    page,
  }) => {
    await page.goto('./#simulation')
    await page.locator('.inline-demo .cycle').last().click()
    await expect(page.locator('.inline-demo')).toContainText('Environment 2')
    const open = page.getByRole('button', { name: 'Expand simulation' })
    await open.click()
    const dialog = page.locator('dialog')
    const singleStep = dialog.getByRole('button', { name: 'Advance one step' })
    await expect(singleStep).toBeDisabled()
    await dialog.getByRole('button', { name: 'Pause motion' }).click()
    const speed = dialog.getByRole('slider', { name: 'Speed' })
    await speed.press('Home')
    await expect(speed).toHaveAttribute('aria-valuetext', '0.25×')
    await speed.press('End')
    await expect(speed).toHaveValue('4')
    const board = () =>
      dialog
        .locator('.walls, .piece')
        .evaluateAll((nodes) =>
          nodes.map((n) => n.getAttribute('d') ?? n.getAttribute('transform')),
        )
    const count = dialog.locator('[data-step]')
    const restart = dialog.getByRole('button', { name: 'Restart scenario' })
    await restart.click()
    await expect(count).toHaveText('Step 0 / 250')
    const initial = await board()
    await singleStep.click()
    await expect(count).toHaveText('Step 1 / 250')
    await singleStep.press('Space')
    await expect(count).toHaveText('Step 2 / 250')
    const after = await board()
    await dialog.getByRole('button', { name: 'IPPO' }).click()
    await expect(count).toHaveText('Step 0 / 250')
    expect(await board()).toEqual(initial)
    await dialog.getByRole('button', { name: 'MAPPO' }).click()
    await singleStep.click()
    await singleStep.click()
    await expect(count).toHaveText('Step 2 / 250')
    expect(await board()).toEqual(after)
    await restart.click()
    await expect.poll(board).toEqual(initial)
    await dialog.getByRole('button', { name: 'New scenario' }).click()
    await expect.poll(board).not.toEqual(initial)
    await expect(count).toHaveText('Step 0 / 250')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await open.click()
    await expect(speed).toHaveValue('1')
    await expect(singleStep).toBeEnabled()
  })

  test('a failed environment download keeps the current board usable and can be retried', async ({
    page,
  }) => {
    await page.route('**/models/walls/mappo.bin', (route) => route.abort(), { times: 1 })
    await page.goto('./#simulation')
    const inline = page.locator('.inline-demo')
    const next = inline.getByRole('button', { name: 'Next environment' })
    await next.click()
    await expect(inline.getByRole('alert')).toHaveText(resources['en-CA'].Home.environmentError)
    await expect(inline).toContainText('Environment 1')
    await next.click()
    await expect(inline).toContainText('Environment 2')
    await expect(inline.getByRole('alert')).toHaveCount(0)
  })

  test('project shortcuts, illustrative controls and unavailable contact paths work by keyboard', async ({
    page,
  }) => {
    await page.goto('./')
    await expect(page.locator('canvas')).toBeVisible()
    await page.evaluate(() => scrollTo(0, 4 * innerHeight))
    await expect(page.locator('.section-nav')).toBeInViewport()
    await expect(page.locator('.network-key')).toBeHidden()
    const patch = page.getByRole('button', { name: 'Show the proposed fix' })
    await patch.click()
    await expect(patch).toHaveAttribute('aria-pressed', 'true')
    await page.locator('.section-nav a[href="#facial-expression-transfer"]').press('Enter')
    await expect(page.locator('#facial-expression-transfer')).toHaveCSS('opacity', '1')
    await page.getByRole('slider').press('End')
    await expect(page.getByRole('slider')).toHaveValue('1')
    await page.locator('.section-nav a[href="#platformer"]').press('Enter')
    await expect(page.locator('#platformer')).toHaveCSS('opacity', '1')
    const collision = page.getByRole('button', { name: 'Show collision geometry' })
    await collision.press('Space')
    await expect(collision).toHaveAttribute('aria-pressed', 'false')
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    await expect(page.locator('#contact h2')).toBeInViewport()
    await expect(page.locator('[data-route][aria-disabled=true]')).toHaveCount(4)
    await page.locator('[data-route]').nth(2).focus()
    await expect(page.locator('#contact .pathways g').nth(2)).toHaveClass('lit')
    await expect(page.locator('.network-key')).toBeHidden()
    await expect(page.locator('footer a')).toBeInViewport()
    await page.setViewportSize({ width: 1920, height: 1080 })
    await expect(page.locator('#contact')).toHaveCSS('opacity', '1')
    await expect(page.locator('[data-route]').nth(2)).toBeInViewport()
    await expect
      .poll(() =>
        page
          .locator('#contact .pathways path')
          .first()
          .evaluate((n) => (n as SVGPathElement).getPointAtLength(0).x),
      )
      .toBeCloseTo(1920 * 0.2 + 14, 0)
  })
})

test('the dedicated gallery returns to a localized preview under either deployment base', async ({
  page,
  baseURL,
}, info) => {
  await page.goto('es/proyectos/')
  const link = page.getByRole('link', { name: resources['es-ES'].Home.transfer.title })
  await expect(link).toHaveAttribute(
    'href',
    new URL('es/#facial-expression-transfer', baseURL).pathname + '#facial-expression-transfer',
  )
  await link.click()
  if (info.project.name === 'desktop') await expect(page.locator('canvas')).toBeVisible()
  await expect(page.locator('#facial-expression-transfer')).toHaveCSS('opacity', '1')
  await expect(page.locator('#facial-expression-transfer h2')).toBeInViewport()
  await expect(page.getByRole('slider')).toBeInViewport()
})

test('localized section links, project aliases, history and footer remain usable on the whole homepage', async ({
  page,
}, info) => {
  const desktop = info.project.name === 'desktop'
  await page.goto('fr/#projects')
  if (desktop) await expect(page.locator('.home[data-live] canvas')).toBeVisible()
  const nav = page.locator('.section-nav')
  const current = nav.locator('[aria-current="location"]')
  await expect(nav).toHaveAccessibleName(resources['fr-CA'].Home.sections)
  await expect(nav.locator(':scope > *')).toHaveCount(5)
  await expect(current).toHaveAttribute('href', '#local-llm')
  await expect(page.locator('#local-llm h2')).toBeInViewport()
  await expect(page).toHaveURL('fr/#projects')
  const links = nav.locator('a')
  expect(await links.evaluateAll((items) => items.map((a) => a.getAttribute('href')))).toEqual([
    '#introduction',
    '#about',
    '#simulation',
    '#local-llm',
    '#facial-expression-transfer',
    '#platformer',
    '#contact',
  ])
  const sizes = await links.evaluateAll((items) =>
    items.map((a) => a.getBoundingClientRect().width),
  )
  expect(sizes[3] / sizes[0]).toBeCloseTo(0.75, 2)
  expect((await links.first().boundingBox())!.height).toBeGreaterThanOrEqual(32)
  const project = links.nth(5)
  if (desktop) {
    const width = (await nav.boundingBox())!.width
    await project.hover()
    await expect(project.locator('span')).toHaveCSS('opacity', '1')
    await expect(project.locator('span')).toHaveText(resources['fr-CA'].Home.engine.title)
    await expect.poll(async () => (await nav.boundingBox())!.width).toBeGreaterThan(width)
  }
  await project.click()
  await expect(page).toHaveURL('fr/#platformer')
  await expect(page.locator('#platformer')).toHaveCSS('opacity', '1')
  await expect(current).toHaveAttribute('href', '#platformer')
  await page.goBack()
  await expect(page).toHaveURL('fr/#projects')
  await expect(current).toHaveAttribute('href', '#local-llm')
  await page.getByRole('combobox').selectOption('es-ES')
  await expect(page).toHaveURL('es/#projects')
  await page.reload()
  if (desktop) await expect(page.locator('.home[data-live] canvas')).toBeVisible()
  await expect(current).toHaveAccessibleName(resources['es-ES'].Home.review.title)
  await links.last().click()
  await expect(page.locator('#contact')).toHaveCSS('opacity', '1')
  await expect(current).toHaveAttribute('href', '#contact')
  await expect(nav).toBeVisible()
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  await expect(nav).toBeHidden()
  await page.evaluate(() => scrollBy(0, -2))
  await expect(nav).toBeVisible()
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  await page.getByRole('link', { name: resources['es-ES'].Home.backToTop }).click()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await expect(page).toHaveURL('es/#introduction')
  await expect(current).toHaveAttribute('href', '#introduction')
})

test('progress fills continuously and manual scrolling cancels a long jump', async ({
  page,
}, info) => {
  await page.goto('./')
  if (info.project.name === 'desktop')
    await expect(page.locator('.home[data-live] canvas')).toBeVisible()
  const nav = page.locator('.section-nav')
  const fill = () =>
    nav
      .locator('a')
      .first()
      .evaluate((a) => parseFloat(a.style.getPropertyValue('--fill')))
  await page.evaluate(() => scrollTo(0, 0.25 * innerHeight))
  await expect.poll(fill).toBeGreaterThan(0)
  const before = await fill()
  await page.evaluate(() => scrollTo(0, 0.45 * innerHeight))
  await expect.poll(fill).toBeGreaterThan(before)
  if (info.project.name === 'desktop') {
    await nav.locator('a').last().click()
    await page.waitForFunction(() => scrollY > 0.6 * innerHeight)
    await page.mouse.wheel(0, -150)
    await page.waitForTimeout(1200)
    expect(await page.evaluate(() => scrollY / innerHeight)).toBeLessThan(view.contact - 0.5)
  }
  await page.evaluate(() => scrollTo(0, 0.37 * innerHeight))
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => scrollY / innerHeight)).toBeCloseTo(0.37, 2)
})
