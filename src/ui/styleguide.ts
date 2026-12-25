import '../styles/index.css';
import '../styles/styleguide.css';
import { sections } from '../sections';
import { createChrome } from './chrome';
import { clockSky, createClock } from './clock';

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;

// Header and footer are the real ones, not copies
const chrome = createChrome(sections),
  clock = createClock();
const hero = $('.sg-hero'),
  hourInput = $<HTMLInputElement>('#hour'),
  play = $<HTMLButtonElement>('#play');
hero.prepend(chrome.header);
document.body.append(chrome.footer);
document.querySelectorAll<HTMLAnchorElement>('.site-header a, .site-footer .logo').forEach((a) => {
  a.href = `/${a.getAttribute('href')}`;
});

$('.sg-hero__clock').append(clock.el);
function show(hour: number) {
  clock.setHour(hour);
  hero.style.background = clockSky(hour);
  hero.dataset.theme = hour < 5.76 || hour > 19.66 ? 'night' : 'day';
  const minutes = Math.round(hour * 12) * 5;
  hourInput.setAttribute(
    'aria-valuetext',
    `${Math.floor(minutes / 60) % 24} година ${minutes % 60} хвилин`,
  );
}
let run = 0;
const stop = () => {
  cancelAnimationFrame(run);
  run = 0;
  play.textContent = 'Показати день за 10 секунд';
};
hourInput.addEventListener('input', () => {
  stop();
  show(Number(hourInput.value));
});
play.addEventListener('click', () => {
  if (run) return stop();
  const start = performance.now(),
    from = Number(hourInput.value) > 23.5 ? 5 : Number(hourInput.value),
    length = ((24 - from) / 19) * 10000;
  play.textContent = 'Зупинити';
  const tick = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / length)),
      hour = from + (24 - from) * t;
    hourInput.value = String(hour);
    show(hour);
    if (t < 1) run = requestAnimationFrame(tick);
    else stop();
  };
  run = requestAnimationFrame(tick);
});
show(Number(hourInput.value));

const SKIES = [
  { hour: 7.4, name: 'Світанок', text: 'Дах іще порожній', from: 'dawn-top', to: 'dawn' },
  {
    hour: 10,
    name: 'Ранок',
    text: 'Панелі лягають на світлі місця',
    from: 'morning',
    to: 'morning',
  },
  {
    hour: 13,
    name: 'Полудень',
    text: 'Найбільше сонця, вибір пакета',
    from: 'morning',
    to: 'noon',
  },
  { hour: 18.8, name: 'Захід', text: 'Батарея заряджена', from: 'haze', to: 'sunset' },
  { hour: 23, name: 'Ніч', text: 'Будинок живе на власному струмі', from: 'evening', to: 'night' },
];
const css = getComputedStyle(document.documentElement);
for (const s of SKIES) {
  const el = document.createElement('div'),
    small = createClock(),
    night = s.hour > 19;
  el.dataset.theme = night ? 'night' : 'day';
  el.style.background = `linear-gradient(in oklab, var(--sky-${s.from}), var(--sky-${s.to}))`;
  el.innerHTML = `<h3>${s.name}</h3><p>${s.text}</p><code>${css.getPropertyValue(`--sky-${s.to}`)}</code>`;
  small.setHour(s.hour);
  el.append(small.el);
  $('.sg-sky').append(el);
}

const state = (label: string, html: string) =>
  `<div class="sg-state">${html}<span>${label}</span></div>`;
const buttons = (kind: string, text: string) =>
  `<div class="sg-row">${[
    ['звичайна', ''],
    ['під курсором', 'is-hover'],
    ['натиснута', 'is-active'],
    ['вибрана з клавіатури', 'is-focus'],
    ['недоступна', 'disabled'],
  ]
    .map(([label, s]) =>
      state(
        label,
        `<button type="button" class="btn ${kind} ${s === 'disabled' ? '' : s}" ${s === 'disabled' ? 'disabled' : ''}>${text}</button>`,
      ),
    )
    .join('')}</div>`;
const choice = (title: string, text: string, value: string, attrs = '', cls = '') =>
  `<button type="button" class="choice ${cls}" aria-pressed="false" ${attrs}><span class="choice__body"><span class="choice__title">${title}</span>${text}</span><span class="choice__value">${value}</span></button>`;
const field = (id: string, label: string, hint: string, attrs = '') =>
  `<div class="field"><label for="${id}">${label}</label><input id="${id}" aria-describedby="${id}-hint" autocomplete="off" ${attrs}><p class="field__hint" id="${id}-hint">${hint}</p></div>`;

// A flat roof to pin the tags to
const roof =
  '<svg viewBox="0 0 480 330" aria-hidden="true"><path class="r-wall" d="M84 178H396V300H84Z"/><path class="r-roof" d="M110 90H370L430 196H50Z"/><path class="r-roof" d="M316 48H348V100H316Z"/><path class="r-panel" d="M150 108H198L187 142H130ZM206 108H254V142H195ZM262 108H310L321 142H262ZM126 150H184L173 184H106ZM192 150H254V184H181ZM262 150H324L335 184H262Z"/><path class="r-window" d="M124 218H172V262H124Z"/><path class="r-door" d="M222 218H264V300H222Z"/><path class="r-battery" d="M326 226H362V286H326Z"/><path class="r-ground" d="M0 300H480V304H0Z"/></svg>';
const tag = (x: number, y: number, cls: string, text: string) =>
  `<span class="tag ${cls}" style="left:${x / 4.8}%;top:${y / 3.3}%">${text}</span>`;

const PARTS: { title: string; text: string; html: (night: boolean, key: string) => string }[] = [
  {
    title: 'Кнопки',
    text: 'Удень кнопка темна, як панель, і сонце накриває її під курсором. Уночі вона світиться сама. На сторінці одна головна кнопка, решта контурні.',
    html: () => buttons('', 'Розрахувати') + buttons('btn--quiet', 'До пакетів'),
  },
  {
    title: 'Вибір пакета',
    text: 'Великі рядки, у які легко влучити пальцем. Вибраний пакет заливає сонцем. Натисніть будь-який.',
    html: () => `<div class="choices">${choice('Базовий', 'Менший рахунок за світло', '6 панелей')}${choice('Оптимальний', 'Дім живе від сонця вдень', '12 панелей').replace('"false"', '"true"')}${choice('Автономний', 'Запас на вечір і відключення', '18 панелей')}</div>
      <div class="choices sg-states">${state('під курсором', choice('Базовий', 'Менший рахунок за світло', '6 панелей', 'tabindex="-1"', 'is-hover'))}${state('недоступний', choice('Автономний', 'Замало місця на даху', '18 панелей', 'disabled'))}</div>`,
  },
  {
    title: 'Поля форми',
    text: 'Підпис завжди над полем. Помилка пояснює, що виправити, і змінює не лише колір, а й текст.',
    html: (_, k) =>
      `<div class="sg-fields">${field(`${k}-a`, 'Адреса будинку', 'Вулиця, номер, місто', 'type="text"')}${field(`${k}-b`, 'Телефон', 'Щоб повідомити розрахунок', 'type="tel" class="is-focus" value="[ТЕЛЕФОН]"')}${field(`${k}-c`, 'Телефон', 'Не вистачає цифр. Перевірте номер', 'type="tel" value="067 123" aria-invalid="true"')}${field(`${k}-d`, 'Адреса будинку', 'Надсилаємо заявку', 'type="text" value="[АДРЕСА]" disabled')}</div>`,
  },
  {
    title: 'Підписи на будинку',
    text: 'Маленькі плашки прикріплені до 3D-моделі й рухаються разом із нею. Жовта означає, що прилад працює.',
    html: (night) =>
      `<div class="sg-roof">${roof}${
        night
          ? tag(148, 222, 'tag--lead tag--on', 'Лампи світять') +
            tag(344, 230, 'tag--lead', 'Батарея') +
            tag(243, 262, 'tag--off', 'Мережі немає')
          : tag(332, 52, 'tag--side', 'Димар') +
            tag(225, 124, 'tag--lead', '12 панелей') +
            tag(344, 250, 'tag--lead tag--on', 'Заряджається')
      }</div>`,
  },
  {
    title: 'Показники та стан',
    text: 'Число читається здалеку, пояснення стоїть поруч. Лампочка біля рядка показує, чи є струм.',
    html: (
      night,
    ) => `<div class="stats"><div class="stat"><span class="stat__value">12</span><span class="stat__label">панелей на даху</span></div><div class="stat"><span class="stat__value">[кВт·год]</span><span class="stat__label">виробіток на рік</span></div></div>
      <div><p class="note note--on">${night ? 'Мережі немає, але вдома світло. Працює батарея.' : 'Панелі заряджають батарею.'}</p><p class="note">${night ? 'У сусідів темно.' : 'Батарея ще порожня.'}</p><p class="note note--error">Заявку не надіслано. Перевірте з’єднання.</p></div>`,
  },
];
$('#parts').innerHTML = PARTS.map(
  (p, i) => `<div class="sg-head"><h2>${p.title}</h2><p class="lead">${p.text}</p></div>
  <div class="sg-pair"><div data-theme="day">${p.html(false, `d${i}`)}</div><div data-theme="night">${p.html(true, `n${i}`)}</div></div>`,
).join('');
document.querySelectorAll('.sg-pair .choices').forEach((group) =>
  group.addEventListener('click', (e) => {
    const picked = (e.target as HTMLElement).closest('.choice');
    if (picked)
      group
        .querySelectorAll('.choice')
        .forEach((c) => c.setAttribute('aria-pressed', String(c === picked)));
  }),
);
