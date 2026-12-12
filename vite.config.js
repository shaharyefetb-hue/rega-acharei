import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// base: './' keeps all paths relative, so the app works from any GitHub Pages address.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'רגע אחרי',
        short_name: 'רגע אחרי',
        description: 'איסוף פרטים מסודר אחרי תאונת דרכים',
        lang: 'he',
        dir: 'rtl',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        background_color: '#ffffff',
        theme_color: '#1f4e79',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,gz}'],
        // The old-phone OCR engine is downloaded only if a phone needs it.
        globIgnores: ['**/ocr/tesseract-core-lstm.wasm.js'],
        // The document scanner (OpenCV, ~13MB) and the OCR engine are kept on the phone for offline use.
        maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/ocr\/tesseract-core-lstm\.wasm\.js$/,
            handler: 'CacheFirst',
            options: { cacheName: 'ocr-fallback' }
          }
        ]
      }
    })
  ]
})
