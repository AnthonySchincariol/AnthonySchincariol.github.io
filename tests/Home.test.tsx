import { act, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import i18n from '../src/i18n'
import { resources } from '../src/i18n/resources'
import { Home } from '../src/pages/Home'
import { pageUrl } from '../src/links'

type Listener = (event: MediaQueryListEvent) => void

function createMatchMediaStub(initialMatches: Record<string, boolean>) {
  const state = { ...initialMatches }
  const listeners = new Map<string, Set<Listener>>()

  const matchMedia = vi.fn((query: string) => {
    const queryListeners = listeners.get(query) ?? new Set<Listener>()
    listeners.set(query, queryListeners)
    return {
      get matches() {
        return Boolean(state[query])
      },
      media: query,
      onchange: null,
      addEventListener: vi.fn((_type: string, listener: Listener) => {
        queryListeners.add(listener)
      }),
      removeEventListener: vi.fn((_type: string, listener: Listener) => {
        queryListeners.delete(listener)
      }),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    } as unknown as MediaQueryList
  })

  function setMatch(query: string, value: boolean) {
    state[query] = value
    for (const listener of listeners.get(query) ?? []) {
      listener({ matches: value, media: query } as MediaQueryListEvent)
    }
  }

  return { matchMedia, setMatch, listeners }
}

afterEach(async () => {
  vi.unstubAllGlobals()
  await act(async () => {
    await i18n.changeLanguage('en-CA')
  })
})

it('renders all scrolling homepage sections with one H1 and localized links', () => {
  render(<Home />)
  const home = resources['en-CA'].Home

  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(4)
  expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(6)

  expect(screen.getByRole('link', { name: home.work.exploreAll })).toHaveAttribute(
    'href',
    pageUrl('Projects', 'en-CA'),
  )
  expect(screen.getByRole('link', { name: home.contact.action })).toHaveAttribute(
    'href',
    pageUrl('Contact', 'en-CA'),
  )
})

it('enables motion only when desktop, hover, fine pointer and reduced-motion checks pass, and cleans up listeners', () => {
  const stub = createMatchMediaStub({
    '(min-width: 961px)': true,
    '(hover: hover)': true,
    '(pointer: fine)': true,
    '(prefers-reduced-motion: no-preference)': true,
  })
  vi.stubGlobal('matchMedia', stub.matchMedia)

  const { container, unmount } = render(<Home />)
  const root = container.querySelector('.home-page')
  expect(root).toHaveAttribute('data-motion', 'enabled')

  act(() => {
    stub.setMatch('(prefers-reduced-motion: no-preference)', false)
  })
  expect(root).toHaveAttribute('data-motion', 'disabled')

  act(() => {
    stub.setMatch('(prefers-reduced-motion: no-preference)', true)
  })
  expect(root).toHaveAttribute('data-motion', 'enabled')

  act(() => {
    stub.setMatch('(min-width: 961px)', false)
  })
  expect(root).toHaveAttribute('data-motion', 'disabled')

  unmount()
  for (const set of stub.listeners.values()) {
    expect(set.size).toBe(0)
  }
})
