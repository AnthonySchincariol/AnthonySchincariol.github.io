import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cpSync } from 'node:fs'
import { basename, resolve } from 'node:path'

export default defineConfig({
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
    copyPublicDir: false,
    rolldownOptions: {
      input: ['index.html', 'about/index.html', 'projects/index.html', 'contact/index.html'].map(
        (file) => resolve(file),
      ),
    },
  },
})
