import clsx from 'clsx';
import { Choice } from '@/components/ui/Choice';
import { LOADS } from '@/constants/loads';
import type { SolarPackage } from '@/constants/packages';
import { useChoices } from '@/contexts/ChoicesContext';
import { LoadIcon } from './LoadIcon';

export function PackageChoice({ item }: { item: SolarPackage }) {
  const { panelCount, setPanelCount } = useChoices();
  const fed = LOADS.slice(0, item.loads).map((load) => load.label.toLowerCase());

  return (
    <Choice isPicked={item.count === panelCount} onClick={() => setPanelCount(item.count)}>
      <span className="choice__body">
        <b className="choice__title">{item.name}</b> {item.text}
      </span>
      <span className="choice__value">
        <span className="count">{item.count} панелей</span>
        <span className="loads">
          {LOADS.map(({ id }, i) => (
            <i key={id} className={clsx({ 'is-on': i < item.loads })}>
              <LoadIcon id={id} />
            </i>
          ))}
        </span>
        <span className="sr">Від сонця: {fed.join(', ')}</span>
      </span>
    </Choice>
  );
}
