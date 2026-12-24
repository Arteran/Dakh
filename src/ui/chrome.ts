import type { Section } from '../core/types';
import { createClock } from './clock';

const LOGO = '<a class="logo" href="#hero">Дах</a>';

/** Header, footer and the clock around the sections. */
export function createChrome(sections: Pick<Section, 'id' | 'nav'>[]) {
  const links = sections.filter((s) => s.nav);
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `${LOGO}<nav id="site-nav" aria-label="Головне меню">${links.map((s) => `<a href="#${s.id}">${s.nav}</a>`).join('')}</nav>`;
  if (links.length > 1) addMenu(header);

  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `<div>${LOGO}<span>Сонячні станції для приватних будинків</span><span>[ТЕЛЕФОН]</span><span>[МІСТО]</span><a href="#hero">Почати день спочатку</a></div>`;

  const clock = createClock();
  return { header, footer, clock: clock.el, setHour: clock.setHour };
}

/** Phones get a button that opens the links; wide screens always show them. */
function addMenu(header: HTMLElement) {
  header.classList.add('has-menu');
  const button = document.createElement('button');
  button.className = 'menu-btn'; button.type = 'button';
  button.setAttribute('aria-controls', 'site-nav');
  header.querySelector('nav')!.before(button);
  const set = (open: boolean) => {
    header.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open)); button.textContent = open ? 'Закрити' : 'Меню';
  };
  set(false);
  button.addEventListener('click', () => set(!header.classList.contains('is-open')));
  header.querySelector('nav')!.addEventListener('click', () => set(false));
  header.addEventListener('keydown', (e) => { if (e.key === 'Escape' && header.classList.contains('is-open')) { set(false); button.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (!header.contains(e.target as Node)) set(false); });
}
