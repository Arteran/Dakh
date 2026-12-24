import './styles/index.css';
import Lenis from 'lenis';
import { createStage } from './core/stage';
import { createStore } from './core/store';
import type { Section } from './core/types';
import { createHouse } from './model/house';
import { sections as all } from './sections';
import { createChrome } from './ui/chrome';

const app = document.querySelector<HTMLElement>('#app')!;
const store = createStore({ panelCount: 12, gridPower: 1 });
const stage = createStage(document.querySelector<HTMLCanvasElement>('#scene')!, createHouse(), store);

function mount(section: Section, id: string, html: string, className = '') {
  const el = document.createElement('section');
  el.id = id; el.className = className; el.innerHTML = html;
  app.append(el); stage.add(section, el);
}

// ?only=panels shows one section. An empty lead-in keeps the previous scene, so the scroll transition still plays.
const only = new URLSearchParams(location.search).get('only');
const index = all.findIndex((s) => s.id === only);
const shown = index < 0 ? all : [all[index]];
const chrome = createChrome(index < 0 ? all : shown);
app.append(chrome.header);
if (index > 0) { const prev = all[index - 1]; mount({ id: prev.id, scene: prev.scene, pose: prev.pose, html: '' }, `before-${only}`, '<div data-slot></div>', `lead-in lead-in-${prev.id}`); }
shown.forEach((s) => mount(s, s.id, s.html));
app.append(chrome.footer, chrome.clock);
stage.onHour(chrome.setHour);

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) new Lenis({ autoRaf: true, anchors: true });
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
