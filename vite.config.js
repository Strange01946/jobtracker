import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const proxy = { '/analysis': 'http://127.0.0.1:8000' }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
})
