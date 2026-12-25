import './panels.css';
import { Color } from 'three';
import { approach, lerp, smooth } from '../../core/math';
import { formatHour } from '../../core/time';
import type { Section } from '../../core/types';
import { createRoofMap, lightColor } from './roofmap';
import { CELLS, DAY, STEPS, type SlopeLight } from './sunmap';

/** The hour of this section when nobody touches the sun. */
const HOUR = 10;
const stepOf = (hour: number) => Math.round((hour - DAY.from) / DAY.step);

/** The light of one slope through the day, painted with the colours of the roof map. */
function dayStrip(light: SlopeLight) {
  const c = new Color(),
    stops: string[] = [];
  for (let s = 0; s < STEPS; s++) {
    let sum = 0;
    for (let i = 0; i < CELLS; i++) sum += light.cells[s * CELLS + i];
    stops.push(`${lightColor(sum / CELLS, c).getStyle()} ${((s / (STEPS - 1)) * 100).toFixed(1)}%`);
  }
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

export const panels: Section = {
  id: 'panels',
  nav: 'Як це працює',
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

  mount({ el, house, extras, scene, project }) {
    const find = <T extends HTMLElement>(q: string) => el.querySelector<T>(q)!;
    const map = createRoofMap(house, extras);
    const slider = find<HTMLInputElement>('#panels-sun'),
      control = find('.panels__day'),
      label = find('.time'),
      northText = find('[data-north]');
    const southTag = find('[data-tag="south"]'),
      northTag = find('[data-tag="north"]');
    /** Where the visitor put the sun, and where it is on its way there. */
    let chosen = HOUR,
      sun = HOUR,
      shownTime = '',
      tagsOn = false;

    function choose(hour: number) {
      chosen = hour;
      const north =
        map.north.shaded[stepOf(hour)] === CELLS ? 'весь у тіні' : 'слабке світло й тінь';
      slider.value = String(hour);
      slider.setAttribute(
        'aria-valuetext',
        `${formatHour(hour)}. Південний схил: на сонці. Північний схил: ${north}`,
      );
      control.style.setProperty('--at', String((hour - DAY.from) / (DAY.to - DAY.from)));
      northText.textContent = north;
    }
    find('[data-strip="south"]').style.background = dayStrip(map.south);
    find('[data-strip="north"]').style.background = dayStrip(map.north);
    choose(slider.valueAsNumber);
    slider.addEventListener('input', () => choose(slider.valueAsNumber));

    return ({ weight, state, dt, reducedMotion, slotRect }) => {
      // The visitor left: the sun waits at 10:00 for the next visit
      if (weight === 0 && chosen !== HOUR) {
        choose(HOUR);
        sun = HOUR;
      }
      if (sun !== chosen) {
        sun = reducedMotion ? chosen : approach(sun, chosen, 9, dt);
        if (Math.abs(sun - chosen) < 0.004) sun = chosen;
      }
      // Moving away brings the hour back to 10 along with the scroll, so the neighbouring sections get their usual light
      scene.hour = lerp(HOUR, sun, smooth(weight * 1.1));

      if (weight === 0) return;
      map.draw(sun, weight, reducedMotion);
      // The label shows the hour of the scene, whether the scroll or the slider moves it
      const time = formatHour(state.hour);
      if (time !== shownTime) {
        shownTime = time;
        label.textContent = time;
      }

      const on = weight > 0.85;
      if (on !== tagsOn) {
        tagsOn = on;
        southTag.hidden = northTag.hidden = !on;
      }
      if (weight < 0.5) return;
      const s = project(map.southAt),
        n = project(map.northAt);
      southTag.style.transform = `translate(${s.x - slotRect.left}px, ${s.y - slotRect.top}px)`;
      northTag.style.transform = `translate(${n.x - slotRect.left}px, ${n.y - slotRect.top}px)`;
    };
  },
};
