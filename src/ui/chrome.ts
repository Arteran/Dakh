import { CONTACTS } from '../core/contacts';
import type { Section } from '../core/types';

const LOGO = '<a class="logo" href="#hero">Дах</a>';

/** Header and footer around the sections. */
export function createChrome(sections: Pick<Section, 'id' | 'nav'>[]) {
  const links = sections.filter((s) => s.nav);
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `${LOGO}<nav id="site-nav" aria-label="Головне меню">${links.map((s) => `<a href="#${s.id}">${s.nav}</a>`).join('')}</nav>`;
  if (links.length > 1) addMenu(header);

  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `<div>${LOGO}<span>Сонячні станції для приватних будинків</span><a class="site-footer__phone" href="tel:${CONTACTS.phone.replace(/\s/g, '')}">${CONTACTS.phone}</a><span>${CONTACTS.city}</span><a href="#hero">Почати день спочатку</a></div>`;

  return { header, footer };
}

/** Phones get a button that opens the links; wide screens always show them. */
function addMenu(header: HTMLElement) {
  header.classList.add('has-menu');
  const button = document.createElement('button');
  button.className = 'menu-btn';
  button.type = 'button';
  button.setAttribute('aria-controls', 'site-nav');
  header.querySelector('nav')!.before(button);
  const set = (open: boolean) => {
    header.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Закрити' : 'Меню';
    // The page behind the open menu is only seen: no scroll (see chrome.css), no focus
    document.querySelectorAll<HTMLElement>('main, .site-footer').forEach((el) => {
      el.inert = open;
    });
  };
  set(false);
  button.addEventListener('click', () => set(!header.classList.contains('is-open')));
  header.querySelector('nav')!.addEventListener('click', () => set(false));
  header.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('is-open')) {
      set(false);
      button.focus();
    }
  });
  // The shade over the page belongs to the header, so a tap on it is a tap on the header itself
  header.addEventListener('click', (e) => {
    if (e.target === header) set(false);
  });
  matchMedia('(min-width: 701px)').addEventListener('change', () => set(false));
}
