import { expect, it } from 'vitest'
import { resources } from '../src/i18n/resources'

type Messages = string | { [key: string]: Messages }

function checkKeys(english: Messages, french: Messages, path: string) {
  if (typeof english === 'string') {
    expect(english, path).toMatch(/\S/)
    expect(french, path).toMatch(/\S/)
    // These words are spelled identically in both languages.
    if (!['common.menu', 'common.nav.Contact', 'Projects.label'].includes(path)) {
      expect(french, path).not.toBe(english)
    }
    return
  }
  if (typeof french === 'string') throw new Error(path)
  expect(Object.keys(french).sort(), path).toEqual(Object.keys(english).sort())
  for (const key of Object.keys(english)) {
    checkKeys(english[key], french[key], path ? path + '.' + key : key)
  }
}
it('provides matching, nonempty translations for every page and shared key', () => {
  checkKeys(resources['en-CA'], resources['fr-CA'], '')
})
