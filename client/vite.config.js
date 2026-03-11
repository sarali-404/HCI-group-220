import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import os from 'os'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Move Vite cache out of node_modules to prevent antivirus from
  // quarantining pre-bundled files (Avast flags @react-three/drei)
  cacheDir: path.join(os.tmpdir(), 'vite-roomplanner-cache'),
  optimizeDeps: {
    include: [
      'three',
      '@react-three/fiber',
      '@react-three/drei',
    ],
  },
  server: {
    port: 5173,
    strictPort: false,
  },
})
