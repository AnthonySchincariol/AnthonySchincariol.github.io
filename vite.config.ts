import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  base: '/',
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: ['index.html', 'about/index.html', 'projects/index.html', 'contact/index.html'].map(
        (file) => resolve(file),
      ),
    },
  },
})
