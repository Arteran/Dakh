import type { Section } from '../core/types';

/** Header, footer and the clock around the sections. */
export function createChrome(sections: Section[]) {
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `<a class="logo" href="#hero">Дах</a><nav aria-label="Головне меню">${sections.filter((s) => s.nav).map((s) => `<a href="#${s.id}">${s.nav}</a>`).join('')}</nav>`;
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = '<span>Дах, сонячні станції</span><span>[ТЕЛЕФОН]</span><span>[МІСТО]</span>';
  const clock = document.createElement('div');
  clock.className = 'clock'; clock.setAttribute('aria-hidden', 'true');
  return {
    header, footer, clock,
    setHour(hour: number) {
      const m = Math.round(hour * 12) * 5, text = `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      if (clock.textContent !== text) clock.textContent = text;
    },
  };
}
