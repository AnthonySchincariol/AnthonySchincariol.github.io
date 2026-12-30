import 'i18next'
import type { resources } from './resources'
import type NeuronLab from './locales/en/neuronLab.json'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common'
    resources: (typeof resources)['en-CA'] & { NeuronLab: typeof NeuronLab }
    strictKeyChecks: true
  }
}
