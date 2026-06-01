import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Lens runs fully client-side — no backend, no proxy, no secrets.
// The optional AI narration calls api.anthropic.com directly from the browser.
export default defineConfig({
  plugins: [react()],
  server: { port: 5174 },
})
