import i18n from '../src/i18n'
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vitest uses imported hooks, so Testing Library cannot register its global act setup.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

afterEach(async () => {
  cleanup()
  // Unmount subscribers before resetting the shared translation instance.
  if (i18n.language !== 'en-CA') await i18n.changeLanguage('en-CA')
})
