import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// El front (carpeta front/) se compila a public/ y Express sirve esa carpeta.
export default defineConfig({
  root: 'front',
  plugins: [vue()],
  build: {
    outDir: '../public',
    emptyOutDir: true,
    assetsDir: 'assets',
  },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3300' },
  },
});
