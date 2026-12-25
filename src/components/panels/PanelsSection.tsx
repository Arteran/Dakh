import { Tag } from '@/components/ui/Tag';
import { usePanelsScene } from '@/hooks/usePanelsScene';
import './panels.scss';
import { SunControl } from './SunControl';

export function PanelsSection() {
  const { sectionRef, slotRef, southTagRef, northTagRef, hour, setHour, time, light } =
    usePanelsScene();

  return (
    <section ref={sectionRef} id="panels">
      <div className="wrap panels">
        <div className="panels__text">
          <p className="time">{time}</p>
          <h2>Панелі лягають туди, де немає тіні</h2>
          <p className="lead">
            Димар затінює північний схил, і сонце там лише ковзає. Південний схил світлий увесь
            день, тому панелі тут.
          </p>
        </div>
        <div ref={slotRef} className="panels__slot" data-slot>
          <Tag ref={northTagRef} hasLead data-tag="north" hidden>
            Північний схил
          </Tag>
          <Tag ref={southTagRef} hasLead isOn data-tag="south" hidden>
            Південний схил
          </Tag>
        </div>
        <SunControl hour={hour} onHourChange={setHour} light={light} />
      </div>
    </section>
  );
}
