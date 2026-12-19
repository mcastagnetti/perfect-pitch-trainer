import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import { manifest } from './src/pwa/manifest.ts';

export default defineConfig({
  base: '/perfect-pitch-trainer/',
  plugins: [
    vue(),
    VitePWA({
      // The page only reloads when the user accepts the banner (never mid-session).
      registerType: 'prompt',
      manifest: { ...manifest, icons: [...manifest.icons] },
      includeAssets: ['icons/apple-touch-icon.png', 'icons/icon.svg'],
      workbox: {
        // App shell, every lazy Tone chunk and all piano samples (~0.5 MB).
        globPatterns: ['**/*.{js,css,html,svg,png,mp3,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
    css: true, // keeps `?raw` CSS imports readable in tests
  },
});
