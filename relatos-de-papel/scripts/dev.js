// Arranca a la vez el servidor del panel (API en :3000) y Vite (tienda en :5173).
// Sin dependencias extra; Ctrl+C detiene los dos.
import { spawn } from 'node:child_process'

const procesos = [
  spawn(process.execPath, ['--watch', 'server/server.js'], { stdio: 'inherit', env: { ...process.env, PORT: process.env.API_PORT || '3000', RP_DEV: '1' } }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { stdio: 'inherit' }),
]

const parar = () => procesos.forEach((p) => p.kill())
process.on('SIGINT', parar)
process.on('SIGTERM', parar)
procesos.forEach((p) => p.on('exit', (code) => { if (code) { parar(); process.exit(code) } }))
