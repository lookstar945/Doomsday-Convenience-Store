import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1800, assetsInlineLimit: 0 },
  server: { proxy: { '/room': { target: 'ws://127.0.0.1:4173', ws: true } } },
})
