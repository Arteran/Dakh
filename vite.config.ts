import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = import.meta.dirname;

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': resolve(root, 'src') } },
  // Own cache per checkout, so several branches can run side by side
  cacheDir: resolve(root, '.vite'),
  server: {
    fs: { allow: [root, resolve(root, '../..')] },
    watch: { ignored: [resolve(root, '.worktrees/**'), resolve(root, '.shots/**')] },
  },
});
