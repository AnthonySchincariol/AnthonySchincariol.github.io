import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cpSync } from 'node:fs'
import { basename, resolve } from 'node:path'

import { generatePages } from './scripts/generate-pages.ts'

const root = resolve('.generated')

export default defineConfig({
  root,
  publicDir: resolve('public'),
  envDir: resolve('.'),
  resolve: { alias: { '/src': resolve('src') } },
  base: '/',
  plugins: [
    react(),
    {
      name: 'copy-public-assets',
      apply: 'build',
      writeBundle({ dir }) {
        if (!dir) throw new Error('Expected a build output directory')
        cpSync('public', dir, {
          recursive: true,
          filter(source) {
            const name = basename(source)
            return (
              !['.DS_Store', '.AppleDouble', '.LSOverride'].includes(name) && !name.startsWith('._')
            )
          },
        })
      },
    },
  ],
  build: {
    outDir: resolve('dist'),
    emptyOutDir: true,
    copyPublicDir: false,
    rolldownOptions: {
      input: generatePages(root),
    },
  },
})
