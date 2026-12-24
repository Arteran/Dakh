import './panels.css';
import { Color } from 'three';
import { approach, lerp, smooth } from '../../core/math';
import type { Section } from '../../core/types';
import { formatTime } from '../../ui/clock';
import { createRoofMap, lightColor, type RoofMap } from './roofmap';
import { CELLS, DAY, STEPS, type SlopeLight } from './sunmap';

/** The hour of this section when nobody touches the sun. */
const HOUR = 10;
const time = (hour: number) => formatTime(Math.round(hour * 12) * 5);

let map: RoofMap;
let slider: HTMLInputElement, control: HTMLElement, label: HTMLElement, northText: HTMLElement;
let southTag: HTMLElement, northTag: HTMLElement, slot: HTMLElement;
/** Where the visitor put the sun, and where it is on its way there. */
let chosen = HOUR, sun = HOUR, labelStep = -1, tagsOn = false;

const stepOf = (hour: number) => Math.round((hour - DAY.from) / DAY.step);
const northState = (hour: number) => (map.north.shaded[stepOf(hour)] === CELLS ? 'весь у тіні' : 'слабке світло й тінь');

function choose(hour: number) {
  chosen = hour;
  const state = northState(hour);
  slider.value = String(hour);
  slider.setAttribute('aria-valuetext', `${time(hour)}. Південний схил: на сонці. Північний схил: ${state}`);
  control.style.setProperty('--at', String((hour - DAY.from) / (DAY.to - DAY.from)));
  northText.textContent = state;
}

/** The light of one slope through the day, painted with the colours of the roof map. */
function dayStrip(light: SlopeLight) {
  const c = new Color(), stops: string[] = [];
  for (let s = 0; s < STEPS; s++) {
    let sum = 0; for (let i = 0; i < CELLS; i++) sum += light.cells[s * CELLS + i];
    stops.push(`${lightColor(sum / CELLS, c).getStyle()} ${((s / (STEPS - 1)) * 100).toFixed(1)}%`);
  }
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

export const panels: Section = {
  id: 'panels', nav: 'Як це працює',
  scene: { hour: HOUR, panels: 1, open: 0, home: 0, neighbors: 0 },
  // From above and from the west: the only side that shows both slopes, the chimney and its shadow
  pose: { yaw: -0.98, pitch: 0.86, zoom: 1 },
  html: `
    <div class="wrap panels">
      <div class="panels__text">
        <p class="time">10:00</p>
        <h2>Панелі лягають туди, де немає тіні</h2>
        <p class="lead">Димар затінює північний схил, і сонце там лише ковзає. Південний схил світлий увесь день, тому панелі тут.</p>
      </div>
      <div class="panels__slot" data-slot>
        <p class="tag tag--lead" data-tag="north" hidden>Північний схил</p>
        <p class="tag tag--lead tag--on" data-tag="south" hidden>Південний схил</p>
      </div>
      <div class="panels__day">
        <label for="panels-sun">Посуньте сонце і простежте за тінню</label>
        <div class="panels__axis">
          <input id="panels-sun" type="range" min="${DAY.from}" max="${DAY.to}" step="${DAY.step}" value="${HOUR}" aria-describedby="panels-hint">
          <div class="panels__hours" aria-hidden="true"><span>8:00</span><span>12:00</span><span>16:00</span></div>
          <div class="panels__strips" aria-hidden="true">
            <p><b>Південний схил</b> <span>на сонці</span></p><i data-strip="south"></i>
            <p><b>Північний схил</b> <span data-north></span></p><i data-strip="north"></i>
          </div>
        </div>
        <p class="field__hint" id="panels-hint">Це схема. Тіні на вашому даху порахуємо за адресою.</p>
      </div>
    </div>`,

  mount({ el, house, extras }) {
    const find = <T extends HTMLElement>(q: string) => el.querySelector<T>(q)!;
    map = createRoofMap(house, extras);
    slider = find('#panels-sun'); control = find('.panels__day'); label = find('.time'); northText = find('[data-north]');
    slot = find('[data-slot]'); southTag = find('[data-tag="south"]'); northTag = find('[data-tag="north"]');
    find('[data-strip="south"]').style.background = dayStrip(map.south);
    find('[data-strip="north"]').style.background = dayStrip(map.north);
    choose(HOUR);
    slider.addEventListener('input', () => choose(slider.valueAsNumber));
  },

  frame({ weight, state, dt, reducedMotion }, { project }) {
    // The visitor left: the sun waits at 10:00 for the next visit
    if (weight === 0 && chosen !== HOUR) { choose(HOUR); sun = HOUR; }
    if (sun !== chosen) { sun = reducedMotion ? chosen : approach(sun, chosen, 9, dt); if (Math.abs(sun - chosen) < 0.004) sun = chosen; }
    // Moving away brings the hour back to 10 along with the scroll, so the neighbouring sections get their usual light
    panels.scene.hour = lerp(HOUR, sun, smooth(weight * 1.1));

    if (weight === 0) return;
    map.draw(sun, weight, reducedMotion);
    // The label repeats the clock, whatever the scroll and the slider do
    const step = Math.round(state.hour * 12);
    if (step !== labelStep) { labelStep = step; label.textContent = time(state.hour); }

    const on = weight > 0.85;
    if (on !== tagsOn) { tagsOn = on; southTag.hidden = northTag.hidden = !on; }
    if (weight < 0.5) return;
    const box = slot.getBoundingClientRect(), s = project(map.southAt), n = project(map.northAt);
    southTag.style.transform = `translate(${s.x - box.left}px, ${s.y - box.top}px)`;
    northTag.style.transform = `translate(${n.x - box.left}px, ${n.y - box.top}px)`;
  },
};
