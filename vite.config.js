import { defineConfig } from 'vite';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = import.meta.dirname;
const pages = readdirSync(root).filter((f) => f.endsWith('.html'));

export default defineConfig({
  // Own cache per checkout, so several branches can run side by side
  cacheDir: resolve(root, '.vite'),
  server: { fs: { allow: [root, resolve(root, '../..')] }, watch: { ignored: [resolve(root, '.worktrees/**'), resolve(root, '.shots/**')] } },
  build: { rollupOptions: { input: pages.map((p) => resolve(root, p)) } },
});
