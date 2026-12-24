import { expect, it } from 'vitest'
import { formatDate, formatNumber } from '../src/i18n/format'

it('uses regional date and number conventions in each language', () => {
  const date = new Date(2026, 6, 1)
  expect(formatDate(date, 'en-CA', { dateStyle: 'long' })).toBe('July 1, 2026')
  expect(formatDate(date, 'fr-CA', { dateStyle: 'long' })).toBe('1 juillet 2026')
  expect(formatDate(date, 'es-ES', { dateStyle: 'long' })).toBe('1 de julio de 2026')
  expect(formatNumber(12345.67, 'es-ES')).toBe('12.345,67')
  expect(formatNumber(12345.67, 'en-CA')).toBe('12,345.67')
  expect(formatNumber(12345.67, 'fr-CA')).toMatch(/^12\s345,67$/)
})
