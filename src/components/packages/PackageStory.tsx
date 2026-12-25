import clsx from 'clsx';
import { PACKAGES } from '@/constants/packages';
import { useChoices } from '@/contexts/ChoicesContext';

/** All the stories share one cell, so the choice never moves the layout. */
export function PackageStory() {
  const { panelCount } = useChoices();

  return (
    <div className="caption">
      <div className="stack">
        {PACKAGES.map(({ count, story }) => (
          <p key={count} className={clsx({ 'is-on': count === panelCount })}>
            {story}
          </p>
        ))}
      </div>
      <p className="caption__small">Це схема. Точний перелік порахуємо для вашого дому.</p>
    </div>
  );
}
