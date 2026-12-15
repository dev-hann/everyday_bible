/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const require = createRequire(import.meta.url);

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // What the app needs to open with no network: itself, and the Bible. It is all asked for once,
    // on the first visit, and kept by the service worker of the page.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,woff2,json}'],
        // The Bible is 4.5 MB of JSON: more than Workbox keeps by default.
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: '/index.html',
        // The app registers the worker itself (injectRegister: false), which is why the plugin does
        // not set these: without them a new worker waits for the app to close, and the start after
        // a deploy shows the old web app until the next one.
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url).href) },
  },
  define: {
    // Two versions, never compared. The app's is the one the shell is released under, bumped
    // with the APK; the web app's is its own, raised by Changesets at each deploy
    // (docs/ARCHITECTURE.md, The Version of the Web App).
    __APP_VERSION__: JSON.stringify(require('../shell/gyo.config.json').version),
    __WEB_VERSION__: JSON.stringify(require('./package.json').version),
  },
  server: {
    host: true,
    port: 3000,
    strictPort: true,
  },
  test: {
    include: ['test/**/*.test.ts', 'test/**/*.test.tsx'],
    setupFiles: ['./test/setup.ts'],
  },
});
