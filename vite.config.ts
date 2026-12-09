/// <reference types="vitest/config" />
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // El registro lo hace main.tsx: con mocks activos MSW ya ocupa el service worker del scope "/".
      injectRegister: false,
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'FitCoach Pro',
        short_name: 'FitCoach',
        description: 'Gestiona alumnos, rutinas, dietas y progreso desde un solo lugar.',
        lang: 'es',
        theme_color: '#15171a',
        background_color: '#f3f2ee',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api/, /mockServiceWorker\.js$/],
      },
    }),
  ],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
