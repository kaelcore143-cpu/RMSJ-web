import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Rutas relativas: el build funciona en la raíz del dominio o en una subcarpeta.
  base: './',
  plugins: [react()],
  // La escena 3D (three + fiber) va en su propio chunk diferido; no bloquea la carga.
  build: { chunkSizeWarningLimit: 1100 },
})
