// Screenshot a page in headless Chrome.
// node tools/shot.mjs <url> <out.png> [--size 1280x800] [--scroll #id|px] [--eval "js"] [--wait ms] [--full]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const [url, out, ...rest] = process.argv.slice(2);
const opt = (n, d) => { const i = rest.indexOf(`--${n}`); return i < 0 ? d : rest[i + 1]; };
const [w, h] = opt('size', '1280x800').split('x').map(Number);
const wait = Number(opt('wait', 1200)), scroll = opt('scroll'), code = opt('eval');
const dir = mkdtempSync(join(tmpdir(), 'shot-'));
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--hide-scrollbars', '--use-angle=metal', `--window-size=${w},${h}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
try {
  const ws = await new Promise((ok, no) => { let s = ''; const t = setTimeout(() => no(new Error('Chrome did not start')), 20000); chrome.stderr.on('data', (d) => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) { clearTimeout(t); ok(m[0]); } }); });
  const base = `http://${new URL(ws).host}`;
  const page = (await (await fetch(`${base}/json`)).json()).find((t) => t.type === 'page');
  const sock = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { sock.onopen = r; });
  let id = 0; const pend = new Map();
  sock.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') { failed = true; console.error('PAGE ERROR', m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); }
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'log'].includes(m.params.type)) console.log(`[${m.params.type}]`, ...m.params.args.map((a) => a.value ?? a.description)); };
  const send = (method, params = {}) => new Promise((r) => { pend.set(++id, r); sock.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) { failed = true; console.error('EVAL ERROR', r.result.exceptionDetails.exception?.description); } return r.result.result?.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  await send('Page.navigate', { url }); await sleep(wait);
  if (scroll) { await run(scroll.startsWith('#') ? `(()=>{const s=document.querySelector('${scroll} [data-slot]')??document.querySelector('${scroll}');const r=s.getBoundingClientRect();scrollTo({top:scrollY+r.top+r.height/2-innerHeight/2,behavior:'instant'})})()` : `scrollTo({top:${Number(scroll)},behavior:'instant'})`); await sleep(1500); }
  if (code) { const v = await run(code); if (v !== undefined) console.log('=>', v); await sleep(1200); }
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: rest.includes('--full') });
  mkdirSync(dirname(resolve(out)), { recursive: true }); writeFileSync(out, Buffer.from(shot.result.data, 'base64')); console.log('saved', out); sock.close();
} catch (e) { failed = true; console.error(e.message); }
chrome.kill(); await sleep(300); try { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch {}
process.exit(failed ? 1 : 0);
