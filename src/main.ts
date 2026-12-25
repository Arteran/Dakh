import './styles/index.css';
import Lenis from 'lenis';
import { createStage } from './core/stage';
import { createStore } from './core/store';
import type { Section } from './core/types';
import { createHouse } from './model/house';
import { sections as all } from './sections';
import { createChrome } from './ui/chrome';

const app = document.querySelector<HTMLElement>('#app')!,
  main = document.createElement('main');

function append(section: Section, id: string, className = '') {
  const el = document.createElement('section');
  el.id = id;
  el.className = className;
  el.innerHTML = section.html;
  main.append(el);
  return { section, el };
}

// ?only=panels shows one section, in development. An empty lead-in keeps the previous scene, so the scroll transition still plays.
const only = import.meta.env.DEV ? new URLSearchParams(location.search).get('only') : null;
const index = all.findIndex((s) => s.id === only),
  shown = index < 0 ? all : [all[index]];
const page: ReturnType<typeof append>[] = [];
if (index > 0) {
  const { id, scene, pose } = all[index - 1];
  page.push(
    append(
      { id, scene, pose, html: '<div data-slot></div>' },
      `before-${only}`,
      `lead-in lead-in-${id}`,
    ),
  );
}
page.push(...shown.map((s) => append(s, s.id)));

const chrome = createChrome(shown);
app.append(chrome.header, main, chrome.footer);
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();

async function start() {
  const stage = createStage(
    document.querySelector<HTMLCanvasElement>('#scene')!,
    createHouse(),
    createStore({ panelCount: 12, gridPower: 1 }),
  );
  page.forEach(({ section, el }) => stage.add(section, el));
  await stage.prepare().catch(console.warn); // only saves time later, the house is drawn without it too
  // One loop: the page scrolls first, then the house is drawn in its new place
  // The page follows the fingers closely: a trackpad already slows down smoothly by itself. Jumps by links stay slower, so the day can be seen passing
  const lenis = new Lenis({
    lerp: 0.25,
    anchors: { lerp: 0.1 },
    prevent: () => chrome.header.classList.contains('is-open'),
  });
  const tick = (now: number) => {
    requestAnimationFrame(tick);
    lenis.raf(now);
    stage.frame(now);
  };
  requestAnimationFrame(tick);
}
// Building the house takes a while, so the text is painted before it
requestAnimationFrame(() => setTimeout(start));
