import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// En desarrollo, Vite (5173) reenvía la API y los archivos subidos al servidor
// Node del panel (3000). En producción, server/server.js sirve todo junto.
const API = `http://localhost:${process.env.API_PORT || 3000}`

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': API,
      '/uploads': API,
    },
  },
})
