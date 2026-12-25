import { Choice } from '@/components/ui/Choice';
import { describePackage, PACKAGES } from '@/constants/packages';
import { useChoices } from '@/contexts/ChoicesContext';

/** The package was already picked in the shop, here it is only confirmed or changed. */
export function PackagePicker() {
  const { panelCount, setPanelCount } = useChoices();

  return (
    <div className="request__pack" role="group" aria-labelledby="estimate-pack">
      <p id="estimate-pack">
        Ваш вибір: <b>{describePackage(panelCount)}</b>
      </p>
      <div className="choices">
        {PACKAGES.map(({ count, name }) => (
          <Choice key={count} isPicked={count === panelCount} onClick={() => setPanelCount(count)}>
            <span className="choice__title">
              {count}
              <span className="sr"> панелей</span>
            </span>
            <span>{name}</span>
          </Choice>
        ))}
      </div>
    </div>
  );
}
