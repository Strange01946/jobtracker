import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

const proxy = { '/analysis': 'http://127.0.0.1:8000' }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
  build: {
    rolldownOptions: {
      input: ['index.html', 'help/index.html', 'contact/index.html', 'privacy-policy/index.html', 'terms-of-service/index.html']
        .map((page) => resolve(import.meta.dirname, page)),
    },
  },
})
