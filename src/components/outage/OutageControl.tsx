import clsx from 'clsx';
import { Button } from '@/components/ui/Button';

interface OutageControlProps {
  isDark: boolean;
  /** Has the visitor pressed the button since they came here? */
  hasPressed: boolean;
  onToggle: () => void;
}

const MESSAGES = {
  start: 'Зараз світло є в усіх. Натисніть і подивіться, що зміниться.',
  dark: 'У сусідів темно. Ваш дім живить батарея, і\u00a0все потрібне працює.',
  back: 'Світло знову є в усіх. Батарея лишається напоготові.',
};

export function OutageControl({ isDark, hasPressed, onToggle }: OutageControlProps) {
  const lit = hasPressed ? MESSAGES.back : MESSAGES.start;

  return (
    <div className="outage__control">
      <Button onClick={onToggle}>{isDark ? 'Повернути світло' : 'Вимкнути світло в районі'}</Button>
      <p
        className={clsx('note', { 'note--on': isDark })}
        role="status"
        aria-live={hasPressed ? 'polite' : 'off'}
      >
        {isDark ? MESSAGES.dark : lit}
      </p>
      <p className="outage__small">
        Батарея є в пакеті «Автономний». На скільки вистачить заряду, залежить від її ємності
        та&nbsp;ввімкнених приладів.
      </p>
    </div>
  );
}
