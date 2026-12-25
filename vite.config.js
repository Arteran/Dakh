import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const root = import.meta.dirname;

export default defineConfig({
  // Own cache per checkout, so several branches can run side by side
  cacheDir: resolve(root, '.vite'),
  server: { fs: { allow: [root, resolve(root, '../..')] }, watch: { ignored: [resolve(root, '.worktrees/**'), resolve(root, '.shots/**')] } },
});
