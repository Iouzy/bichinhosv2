import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // funciona em qualquer subpasta
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
});
