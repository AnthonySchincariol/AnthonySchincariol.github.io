import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it('serializes Pages runs per ref before validation without interrupting a deployment', () => {
  const workflow = readFileSync('.github/workflows/pages.yml', 'utf8')
  const concurrency = /^concurrency:\n((?: +.+\n)+)/m.exec(workflow)?.[1].split('\n')
  expect(concurrency).toContain('  group: pages-${{ github.ref }}')
  expect(concurrency).toContain('  cancel-in-progress: false')
})
