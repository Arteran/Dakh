// Run every branch side by side: npm run review, then open http://localhost:5179
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const vite = join(root, 'node_modules/vite/bin/vite.js');
const list = JSON.parse(readFileSync(join(root, 'tools/branches.json'), 'utf8'))
  .map((b) => ({ ...b, dir: b.branch === 'main' ? root : join(root, '.worktrees', b.branch.replace('/', '-')) }))
  .filter((b) => existsSync(b.dir));
const children = list.map((b) => spawn(process.execPath, [vite, '--port', String(b.port), '--strictPort', '--clearScreen', 'false'], { cwd: b.dir, stdio: ['ignore', 'ignore', 'inherit'] }));
const stop = () => { children.forEach((c) => c.kill()); process.exit(); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);

const page = `<!doctype html><html lang="uk"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Дах: перегляд гілок</title>
<style>body{margin:0;padding:48px clamp(20px,5vw,72px);font:17px/1.5 system-ui;color:#14213d;background:#eef4f8}h1{margin:0 0 8px;font-size:36px}p{margin:0 0 32px;max-width:60ch}ul{margin:0;padding:0;list-style:none;max-width:900px}li{display:grid;grid-template-columns:minmax(110px,150px) 1fr auto;gap:8px 24px;align-items:center;padding:18px 0;border-top:1px solid #a9bac8}code{display:block;font-size:14px;color:#46566f}a{display:inline-block;padding:12px 20px;background:#14213d;color:#fff;text-decoration:none}a:focus-visible{outline:3px solid #ffc42e}</style>
<h1>Дах: перегляд гілок</h1><p>Кожна гілка відкривається окремо. Секції мають свій вхідний відступ зверху, щоб було видно перехід на скролі.</p>
<ul>${list.map((b) => `<li><b>${b.title}</b><span>${b.what}<code>${b.branch}</code></span><a href="http://localhost:${b.port}${b.path}" target="_blank">Відкрити</a></li>`).join('')}</ul></html>`;
createServer((_, res) => { res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(page); }).listen(5179, () => console.log('Review: http://localhost:5179'));
