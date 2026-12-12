import { defineConfig } from 'vite'
export default defineConfig(({ mode }) => ({
  base: './',
  build: { chunkSizeWarningLimit: 1800, assetsInlineLimit: 0 },
  server: {
    proxy: {
      '/room': { target: mode === 'release' ? 'ws://127.0.0.1:4188' : 'ws://127.0.0.1:4173', ws: true },
    },
  },
}))
