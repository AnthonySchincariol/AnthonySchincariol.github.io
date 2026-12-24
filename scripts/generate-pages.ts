import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pages, routes } from '../src/routes.ts'
import { resources } from '../src/i18n/resources.ts'
import { languages } from '../src/i18n/language.ts'

function escapeHtml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function generatePages(root: string) {
  const template = readFileSync('templates/page.html', 'utf8')
  const inputs: string[] = []
  for (const language of languages) {
    const messages = resources[language]
    for (const page of pages) {
      const path = routes[language][page]
      const directory = resolve(root, path)
      const file = resolve(directory, 'index.html')
      const fields: Record<string, string> = {
        language,
        requested: path === '' ? 'auto' : language,
        title: messages.common.nav[page],
        description: messages[page].description,
        entry: page.toLowerCase(),
      }
      const html = template.replace(/{{(\w+)}}/g, (_, key: string) => escapeHtml(fields[key]))
      mkdirSync(directory, { recursive: true })
      writeFileSync(file, html)
      inputs.push(file)
    }
  }
  return inputs
}
