import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: false,
    proxy: {
      '/api': {
        target: globalThis.process?.env?.VITE_API_TARGET || 'http://localhost:3050',
        changeOrigin: true,
      },
    },
  },
})
