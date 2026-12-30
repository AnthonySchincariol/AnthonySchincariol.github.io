import { expect, it } from 'vitest'
import { resources } from '../src/i18n/resources'
import { languages, type Language } from '../src/i18n/language'

type Messages = { [key: string]: string | Messages }

function variables(text: string) {
  const names = Array.from(text.matchAll(/{{-?\s*([^,}]+)[^}]*}}/g), (match) => match[1].trim())
  return new Set(names)
}

function collect(messages: Messages, locale: Language) {
  const entries = new Map<string, Map<string, string>>()
  function visit(group: Messages, prefix: string) {
    for (const [key, value] of Object.entries(group)) {
      const path = prefix + key
      if (typeof value !== 'string') {
        visit(value, path + '.')
        continue
      }
      expect(value, path).toMatch(/\S/)
      const suffix = /_(zero|one|two|few|many|other)$/.exec(key)
      const id = suffix ? path.slice(0, -suffix[0].length) : path
      const forms = entries.get(id) ?? new Map<string, string>()
      forms.set(suffix?.[1] ?? 'plain', value)
      entries.set(id, forms)
    }
  }
  visit(messages, '')
  for (const [id, forms] of entries) {
    if (forms.size === 1 && forms.has('plain')) continue
    const type = id.endsWith('_ordinal') ? 'ordinal' : 'cardinal'
    const required = new Intl.PluralRules(locale, { type }).resolvedOptions().pluralCategories
    const allowed = new Set<string>(required)
    // i18next also supports a dedicated zero message for cardinal counts.
    if (type === 'cardinal' && forms.has('zero')) allowed.add('zero')
    if (forms.has('plain')) allowed.add('plain')
    expect(new Set(forms.keys()), locale + ' ' + id).toEqual(allowed)
  }
  return entries
}

function checkKeys(english: Messages, translated: Messages, locale: Language = 'fr-CA') {
  const en = collect(english, 'en-CA')
  const localized = collect(translated, locale)
  expect(new Set(localized.keys())).toEqual(new Set(en.keys()))
  for (const [id, source] of en) {
    const target = localized.get(id)!
    expect(target.has('plain'), id).toBe(source.has('plain'))
    expect(target.has('other'), id).toBe(source.has('other'))
    for (const form of new Set([...source.keys(), ...target.keys()])) {
      // Compare locale-specific categories against the other language's fallback.
      const a = source.get(form) ?? source.get('other')!
      const b = target.get(form) ?? target.get('other')!
      expect(variables(b), id + ' ' + form).toEqual(variables(a))
      if (['Home.heading', 'Home.linkedin', 'Home.github'].includes(id)) {
        // Personal and platform names keep the same spelling in all three languages.
        expect(b, id).toBe(a)
      } else if (
        locale !== 'fr-CA' ||
        ![
          'common.menu',
          'common.nav.Contact',
          'Projects.label',
          'Home.contact',
          'Home.agent',
          'Home.introduction',
          'Home.simulation',
        ].includes(id)
      ) {
        expect(b, id).not.toBe(a)
      }
    }
  }
}

it('matches keys, interpolation variables and plural categories across translations', () => {
  for (const locale of languages) {
    if (locale !== 'en-CA') checkKeys(resources['en-CA'], resources[locale], locale)
  }
})

it('accepts reordered variables and rejects missing or renamed variables', () => {
  const en = { greeting: 'Hello {{name}}, {{amount, number}}' }
  checkKeys(en, { greeting: '{{amount}} pour {{ name }}' })
  expect(() => checkKeys(en, { greeting: 'Bonjour {{name}}' })).toThrow()
  expect(() => checkKeys(en, { greeting: '{{amount}} pour {{user}}' })).toThrow()
})

it('requires the cardinal forms of each locale and checks their variables', () => {
  const en = { items_one: 'One item', items_other: '{{count}} items' }
  const fr = { items_one: 'Un article', items_other: '{{count}} articles' }
  const complete = { ...fr, items_many: '{{count}} articles' }
  checkKeys(en, complete)
  expect(() => checkKeys(en, fr)).toThrow()
  expect(() => checkKeys(en, { ...complete, items_many: '{{total}} articles' })).toThrow()
  expect(() => checkKeys({ ...en, items_few: 'A few items' }, complete)).toThrow()
})
