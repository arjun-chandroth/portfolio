import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  build: {
    outDir: 'scene-dist',
    rollupOptions: { input: resolve('scene.html') }
  }
});
