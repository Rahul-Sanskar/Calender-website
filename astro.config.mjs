import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://daypress.app',
  output: 'static',
  compressHTML: true,
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ['pdf-lib', 'lucide-react', 'lz-string', 'idb'],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (id.includes('exceljs')) return 'vendor-excel';
            if (id.includes('pdf-lib') || id.includes('@pdf-lib')) return 'vendor-pdf';
            if (id.includes('fabric')) return 'vendor-fabric';
            if (id.includes('@react-three')) return 'vendor-r3f';
            if (id.includes('/three/') || id.includes('\\three\\')) return 'vendor-three';
            if (id.includes('gsap') || id.includes('lenis')) return 'vendor-motion';
            if (id.includes('react-dom') || id.includes('/react/') || id.includes('\\react\\')) {
              return 'vendor-react';
            }
          },
        },
      },
    },
  },
});
