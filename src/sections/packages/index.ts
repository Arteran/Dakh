import './packages.css';
import { ramp } from '../../core/math';
import type { Section } from '../../core/types';
import { icon, LOADS, PACKAGES } from './data';
import { createRoofPick } from './roofpick';
import { createSunline } from './sunline';

const row = LOADS.map((_, i) => i);
const choices = PACKAGES.map((p) => `
  <button class="choice" type="button" aria-pressed="false" data-count="${p.count}">
    <span class="choice__body"><b class="choice__title">${p.name}</b> ${p.text}</span>
    <span class="choice__value"><span class="count">${p.count} панелей</span>
      <span class="loads">${row.map((i) => `<i${i < p.loads ? ' class="is-on"' : ''}>${icon(i)}</i>`).join('')}</span>
      <span class="sr">Від сонця: ${LOADS.slice(0, p.loads).map((l) => l.label.toLowerCase()).join(', ')}</span></span>
  </button>`).join('');

let current = PACKAGES[1];
let step: ((weight: number, dt: number, time: number, calm: boolean) => void) | undefined;

export const packages: Section = {
  id: 'packages', nav: 'Пакети',
  scene: { hour: 13, panels: 1, open: 0, home: 0, neighbors: 0 },
  pose: { yaw: -0.16, pitch: 0.44, zoom: 1.18 },
  html: `
    <div class="wrap">
      <div class="head"><p class="time">13:00</p><h2>Скільки сонця вам потрібно?</h2>
        <p class="lead"><span class="wide">Оберіть пакет у списку або натисніть на ряд просто на даху.</span><span class="narrow">Оберіть пакет, і панелі ляжуть на дах.</span></p></div>
      <div class="house" data-slot>${LOADS.map((l, i) => `<div class="tag" aria-hidden="true" hidden>${icon(i)}<span>${l.label}</span></div>`).join('')}</div>
      <div class="choices" role="group" aria-label="Пакет">${choices}</div>
      <div class="caption"><div class="stack">${PACKAGES.map((p) => `<p data-for="${p.count}">${p.story}</p>`).join('')}</div>
        <p class="caption__small">Це схема. Точний перелік порахуємо для вашого дому.</p></div>
      <div class="next"><dl><div><dt>Ціна</dt><dd>[ЦІНА]</dd></div><div><dt>Виробіток</dt><dd>[кВт·год на рік]</dd></div></dl>
        <a class="btn" href="#estimate"></a></div>
    </div>`,

  mount(ctx) {
    const { el, store } = ctx, slot = el.querySelector<HTMLElement>('[data-slot]')!, button = el.querySelector<HTMLElement>('.next .btn')!;
    const cards = [...el.querySelectorAll<HTMLButtonElement>('.choice')], stories = [...el.querySelectorAll<HTMLElement>('.stack p')], tags = [...el.querySelectorAll<HTMLElement>('.tag')];
    const line = createSunline(LOADS.length); ctx.extras.add(line.root);
    const roof = createRoofPick(ctx, slot, (r) => store.set({ panelCount: PACKAGES[r].count }));
    cards.forEach((card, i) => card.addEventListener('click', () => store.set({ panelCount: PACKAGES[i].count })));
    store.subscribe(({ panelCount }) => {
      const next = PACKAGES.find((p) => p.count === panelCount)!;
      if (next === current && button.textContent) return;
      current = next; button.textContent = `Порахувати «${next.name}»`;
      cards.forEach((card, i) => card.setAttribute('aria-pressed', String(PACKAGES[i] === next)));
      stories.forEach((p, i) => p.classList.toggle('is-on', PACKAGES[i] === next));
    });

    const lit = tags.map(() => false); let home = true;
    step = (weight, dt, time, calm) => {
      const alpha = ramp(weight, 0.6, 0.95), here = weight > 0.9;
      if (here !== home) { home = here; el.classList.toggle('is-away', !here); }
      line.update(current.loads, alpha, dt, time, calm); roof(current.count / 6, alpha, dt, calm);
      if (alpha <= 0.001) { if (!tags[0].hidden) tags.forEach((t) => { t.hidden = true; }); return; }
      const box = slot.getBoundingClientRect();
      // The signs show only while the house stands in its place and is seen from the front: otherwise they would lie on the text or on the house
      let last = -Infinity, front = weight > 0.985;
      for (let i = 0; i < tags.length; i++) {
        const p = ctx.project(line.stops[i]);
        tags[i].style.transform = `translate(${(p.x - box.left).toFixed(1)}px, ${(p.y - box.top).toFixed(1)}px)`;
        if (p.x - last < 48) front = false; last = p.x;
        const on = line.lit(i); if (on !== lit[i]) { lit[i] = on; tags[i].classList.toggle('tag--on', on); }
      }
      for (const t of tags) if (t.hidden === front) t.hidden = !front;
    };
  },
  frame({ weight, dt, time, reducedMotion }) { step?.(weight, dt, time, reducedMotion); },
};
