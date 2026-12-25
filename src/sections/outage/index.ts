import './outage.css';
import { Object3D } from 'three';
import { approach } from '../../core/math';
import type { Section, SectionContext, SectionFrame } from '../../core/types';
import { random } from '../../model/geo';
import { createWiring, type Device } from './wiring';

const COPY = {
  on: { button: 'Вимкнути світло в районі', battery: 'Батарея заряджена за день' },
  off: { button: 'Повернути світло', battery: 'Батарея живить дім' },
  start: 'Зараз світло є в усіх. Натисніть і подивіться, що зміниться.',
  dark: 'У сусідів темно. Ваш дім живить батарея, і\u00a0все потрібне працює.',
  back: 'Світло знову є в усіх. Батарея лишається напоготові.',
};
const DEVICES: [Device, string][] = [
  ['fridge', 'Холодильник'],
  ['router', 'Роутер'],
  ['lamp', 'Лампа'],
];
/** From the anchor to the top edge of the object: the label touches it there and does not cover it. */
const RISE = { battery: 0.27, fridge: 0.215, router: 0.05, lamp: 0.08 };

/** Seconds after the press: the district is dark (model/neighbors.ts), then the battery lights its wires. */
const TAKEOVER = 1.15,
  SPEED = 1.9;
/** Labels stand in a staircase above the ridge: distance to the first step and between steps, px. */
const FIRST = 12,
  STEP = 37;

interface Tag {
  el: HTMLElement;
  name: 'battery' | Device;
  pin: Object3D;
  width: number;
  x: number;
  y: number;
  at: string;
  lead: number;
  flip: boolean;
  shift: number;
}

const rnd = random(20);
/** Stars marked "wide" or "tall" would shine through the text of the wide or the phone layout and are left out there. */
const stars = Array.from({ length: 110 }, () => {
  const x = rnd(0, 100),
    y = rnd(0, 100),
    s = rnd(1.2, 2.6).toFixed(1),
    over = `${x < 40 && y < 82 ? 'wide' : ''} ${y < 42 || y > 74 ? 'tall' : ''}`;
  return `<rect class="${over}" x="${x.toFixed(1)}%" y="${y.toFixed(1)}%" width="${s}" height="${s}" opacity="${rnd(0.35, 1).toFixed(2)}"/>`;
}).join('');

function mount(ctx: SectionContext): SectionFrame {
  const { el, store, house } = ctx,
    $ = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
  const button = $<HTMLButtonElement>('.btn'),
    note = $('.note'),
    layer = $('.outage__tags'),
    wiring = createWiring(ctx.extras),
    wire = wiring.uniforms;
  const tags: Tag[] = [...layer.querySelectorAll<HTMLElement>('.tag')].map((t) => {
    const name = t.dataset.at as Tag['name'],
      pin = new Object3D();
    house.anchors[name].getWorldPosition(pin.position);
    pin.position.y += RISE[name];
    ctx.extras.add(pin);
    return { el: t, name, pin, width: 0, x: 0, y: 0, at: '', lead: -1, flip: false, shift: 0 };
  });
  const tagOf = (name: Tag['name']) => tags.find((t) => t.name === name)!,
    battery = tagOf('battery'),
    fridge = tagOf('fridge');
  const measure = () =>
    tags.forEach((t) => {
      t.width = t.el.offsetWidth;
    });
  let off = false,
    since = 0;

  function render(message: string) {
    const copy = off ? COPY.off : COPY.on;
    el.classList.toggle('is-off', off);
    button.textContent = copy.button;
    note.textContent = message;
    note.classList.toggle('note--on', off);
    battery.el.textContent = copy.battery;
    battery.el.classList.toggle('tag--on', off);
    battery.width = battery.el.offsetWidth;
  }
  function press() {
    off = !off;
    since = 0;
    note.setAttribute('aria-live', 'polite');
    store.set({ gridPower: off ? 0 : 1 });
    render(off ? COPY.dark : COPY.back);
  }
  /** Power comes back by itself when the visitor leaves, so the other hours of the day are not affected. */
  function leave() {
    if (!off && note.textContent === COPY.start) return;
    if (off) store.set({ gridPower: 1 });
    off = false;
    note.setAttribute('aria-live', 'off');
    render(COPY.start);
  }
  button.addEventListener('click', press);
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) leave();
  }).observe(el);
  document.fonts.ready.then(measure);
  addEventListener('resize', measure);
  render(COPY.start);

  return ({ weight, dt, reducedMotion }) => {
    if (weight < 0.06) leave();
    since += dt;

    const reach = !off ? 0 : reducedMotion ? 9 : Math.max(0, since - TAKEOVER) * SPEED;
    if (off) wire.uReach.value = reach;
    wire.uAlpha.value = off ? 1 : approach(wire.uAlpha.value, 0, 7, dt);
    if (!reducedMotion) wire.uPulse.value = (wire.uPulse.value + dt * 0.42) % 0.55;

    const near = weight > 0.9;
    if (!near && battery.el.hidden) return;
    const box = layer.getBoundingClientRect(),
      ridge = ctx.project(house.anchors.ridge).y,
      top = ridge + (innerHeight < 500 ? 58 : -FIRST); // on a phone held sideways they stand on the roof
    const right = document.documentElement.clientWidth;
    for (const t of tags) {
      const p = ctx.project(t.pin);
      t.x = p.x;
      t.y = p.y;
    }
    // Turned by hand so far that the walls hide the room: the labels wait until the house turns back
    const facing = fridge.x - battery.x > (battery.y - ridge) * 0.43;
    for (const t of tags) {
      // The rightmost label takes the lowest step, so no leader line runs through another label
      let row = 0;
      for (const o of tags) if (o !== t && o.x > t.x) row++;
      const at = `translate(${Math.round(t.x - box.left)}px, ${Math.round(t.y - box.top)}px)`,
        lead = Math.max(20, Math.round(t.y - top + row * STEP));
      if (at !== t.at) t.el.style.transform = t.at = at;
      if (lead !== t.lead) t.el.style.setProperty('--lead', `${(t.lead = lead)}px`);
      const over = Math.max(0, Math.round(t.x + t.width - (right - 8))),
        flip = over > 0 && t.x - t.width > 8,
        shift = flip ? 0 : over;
      if (shift !== t.shift) t.el.style.setProperty('--shift', `${(t.shift = shift)}px`);
      if (flip !== t.flip) t.el.classList.toggle('is-flipped', (t.flip = flip));
      const hidden =
        !near || !facing || (t.name !== 'battery' && (!off || reach < wiring.arrival[t.name]));
      if (t.el.hidden !== hidden) t.el.hidden = hidden;
    }
  };
}

export const outage: Section = {
  id: 'outage',
  nav: 'Без світла',
  scene: { hour: 20.5, panels: 1, open: 1, home: 1, neighbors: 1 },
  pose: { yaw: 0.2, pitch: 0.34, zoom: 1.2 },
  html: `
    <svg class="outage__stars" aria-hidden="true" fill="currentColor">${stars}</svg>
    <div class="wrap outage__grid">
      <div class="outage__text">
        <p class="time">20:30</p>
        <h2>Що буде, коли вимкнуть світло?</h2>
        <p class="lead">Удень панелі зарядили батарею на&nbsp;стіні. Увечері від неї працюють лампи, холодильник і роутер.</p>
      </div>
      <div class="outage__house" data-slot></div>
      <div class="outage__control">
        <button class="btn" type="button">${COPY.on.button}</button>
        <p class="note" role="status">${COPY.start}</p>
        <p class="outage__small">Батарея є в пакеті «Автономний». На скільки вистачить заряду, залежить від її ємності та&nbsp;ввімкнених приладів.</p>
      </div>
      <div class="outage__tags" aria-hidden="true"><span class="tag tag--lead" data-at="battery" hidden></span>${DEVICES.map(([at, name]) => `<span class="tag tag--lead" data-at="${at}" hidden>${name}</span>`).join('')}</div>
    </div>`,
  mount,
};
