export type SkillCategoryId = 'software' | 'ai' | 'tools'

export interface SkillCategorySpec {
  id: SkillCategoryId
  code: string
  technologies: readonly string[]
}

export const skillCategories: readonly SkillCategorySpec[] = [
  {
    id: 'software',
    code: '01',
    technologies: ['TypeScript', 'React', 'HTML5', 'CSS', 'Node.js', 'SVG'],
  },
  {
    id: 'ai',
    code: '02',
    technologies: ['Python', 'LLM APIs', 'JSON Schema', 'Prompt Eval', 'Embeddings'],
  },
  {
    id: 'tools',
    code: '03',
    technologies: ['Git', 'Vite', 'Vitest', 'Playwright', 'ESLint', 'Linux'],
  },
] as const

export type ShowcaseId = 'topology' | 'workbench' | 'canvas'
export type ShowcaseLayout = 'visual-left' | 'visual-right' | 'wide-banner'

export interface SampleShowcaseSpec {
  id: ShowcaseId
  number: string
  layout: ShowcaseLayout
  stack: readonly string[]
}

/**
 * Temporary demonstration showcases used solely to explore homepage visual
 * composition. Kept separate from src/projects/catalog.ts and project routes.
 */
export const sampleShowcases: readonly SampleShowcaseSpec[] = [
  {
    id: 'topology',
    number: '01',
    layout: 'visual-left',
    stack: ['TypeScript', 'React', 'Vite', 'i18next'],
  },
  {
    id: 'workbench',
    number: '02',
    layout: 'visual-right',
    stack: ['Python', 'JSON Schema', 'CLI', 'Vitest'],
  },
  {
    id: 'canvas',
    number: '03',
    layout: 'wide-banner',
    stack: ['SVG', 'CSS', 'TypeScript', 'Playwright'],
  },
] as const
