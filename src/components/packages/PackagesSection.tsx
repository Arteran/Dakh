import { Tag } from '@/components/ui/Tag';
import { LOADS } from '@/constants/loads';
import { PACKAGES } from '@/constants/packages';
import { useChoices } from '@/contexts/ChoicesContext';
import { useSectionScene } from '@/hooks/useSectionScene';
import { createPackagesScene } from '@/scene/sections/packages/scene';
import { LoadIcon } from './LoadIcon';
import { PackageChoice } from './PackageChoice';
import { PackageOffer } from './PackageOffer';
import './packages.scss';
import { PackageStory } from './PackageStory';

export function PackagesSection() {
  const { setPanelCount } = useChoices();
  const { sectionRef, slotRef } = useSectionScene('packages', (ctx) =>
    createPackagesScene(ctx, [...ctx.slot.children] as HTMLElement[], { onPick: setPanelCount }),
  );

  return (
    <section ref={sectionRef} id="packages">
      <div className="wrap">
        <div className="head">
          <p className="time">13:00</p>
          <h2>Скільки сонця вам потрібно?</h2>
          <p className="lead">
            <span className="wide">
              Оберіть пакет у списку або натисніть на ряд просто на даху.
            </span>
            <span className="narrow">Оберіть пакет, і панелі ляжуть на дах.</span>
          </p>
        </div>
        <div ref={slotRef} className="house" data-slot>
          {LOADS.map(({ id, label }) => (
            <Tag key={id} aria-hidden="true" hidden>
              <LoadIcon id={id} />
              <span>{label}</span>
            </Tag>
          ))}
        </div>
        <div className="choices" role="group" aria-label="Пакет">
          {PACKAGES.map((item) => (
            <PackageChoice key={item.count} item={item} />
          ))}
        </div>
        <PackageStory />
        <PackageOffer />
      </div>
    </section>
  );
}
