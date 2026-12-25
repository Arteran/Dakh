import type { CSSProperties } from 'react';
import { Clock } from './Clock';
import { GuideHead } from './GuideHead';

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

const COLORS: { name: string; text: string; code: string; style: CSSProperties }[] = [
  {
    name: 'Сонце',
    text: 'Вибране, увімкнене, світло у вікнах',
    code: '#ffc42e',
    style: { background: 'var(--sun)' },
  },
  {
    name: 'Темний синій',
    text: 'Текст і кнопки вдень',
    code: '#14213d',
    style: { background: 'var(--ink)', color: '#fff' },
  },
  {
    name: 'Місячне світло',
    text: 'Текст уночі',
    code: '#f2f4f8',
    style: { background: 'var(--ink-night)' },
  },
];

const token = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function GuideColors() {
  return (
    <>
      <GuideHead
        title="Небо змінюється з кожною секцією"
        text="П’ять станів неба йдуть один за одним, поки відвідувач гортає сторінку."
      />
      <div className="sg-sky">
        {SKIES.map(({ hour, name, text, from, to }) => (
          <div
            key={name}
            data-theme={hour > 19 ? 'night' : 'day'}
            style={{
              background: `linear-gradient(in oklab, var(--sky-${from}), var(--sky-${to}))`,
            }}
          >
            <h3>{name}</h3>
            <p>{text}</p>
            <code>{token(`--sky-${to}`)}</code>
            <Clock hour={hour} />
          </div>
        ))}
      </div>
      <div className="sg-colors">
        {COLORS.map(({ name, text, code, style }) => (
          <div key={name} style={style}>
            <b>{name}</b>
            <span>{text}</span>
            <code>{code}</code>
          </div>
        ))}
      </div>
    </>
  );
}
