import { afterEach, expect, it, vi } from 'vitest'
import {
  detectLanguage,
  initialLanguage,
  languageKey,
  rememberLanguage,
} from '../src/i18n/language'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

it.each([
  { preferences: ['fr-CA', 'en-CA'], expected: 'fr-CA' },
  { preferences: ['en-US', 'fr'], expected: 'en-CA' },
  { preferences: ['de', 'FR-fr'], expected: 'fr-CA' },
  { preferences: ['es'], expected: 'es-ES' },
  { preferences: ['es-MX', 'fr'], expected: 'es-ES' },
  { preferences: ['de'], expected: 'en-CA' },
  { preferences: [], expected: 'en-CA' },
])('selects $expected for $preferences', ({ preferences, expected }) => {
  expect(detectLanguage(preferences)).toBe(expected)
})
it('only overrides the browser for a valid explicit choice', () => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr'])
  localStorage.setItem(languageKey, 'invalid')
  expect(initialLanguage()).toBe('fr-CA')
  rememberLanguage('en-CA')
  expect(initialLanguage()).toBe('en-CA')
})
it('works when the browser blocks local storage', () => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr'])
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new Error('Blocked')
  })
  expect(initialLanguage()).toBe('fr-CA')
  expect(() => rememberLanguage('en-CA')).not.toThrow()
})
