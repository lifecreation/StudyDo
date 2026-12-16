import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'StudyDo — Syllabus Checklist & Study Vault',
        short_name: 'StudyDo',
        description: 'Turn syllabus PDFs into interactive checklists and keep all subject files in one place.',
        theme_color: '#2563EB',
        background_color: '#F6F8FC',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
  optimizeDeps: {
    include: ['pdfjs-dist'],
  },
});
