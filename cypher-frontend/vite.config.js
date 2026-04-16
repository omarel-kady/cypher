import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  server: {
    // Use polling so Vite immediately detects file changes on Windows
    // (fixes the "needs server restart" problem)
    watch: {
      usePolling: true,
      interval: 100,
    },
    hmr: true,
  },

  optimizeDeps: {
    // @vladmandic/face-api ships its own TF.js bundle — exclude from Vite's
    // pre-bundler so it is loaded as-is without CJS↔ESM transform conflicts.
    exclude: ['@vladmandic/face-api'],
  },

  build: {
    // Raise the chunk-size warning threshold — TF.js models are intentionally large
    chunkSizeWarningLimit: 4000,
  },
})
