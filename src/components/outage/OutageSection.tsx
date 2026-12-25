import clsx from 'clsx';
import { Tag } from '@/components/ui/Tag';
import { useOutage } from '@/hooks/useOutage';
import './outage.scss';
import { OutageControl } from './OutageControl';
import { StarField } from './StarField';

export function OutageSection() {
  const { sectionRef, slotRef, tagsRef, isDark, hasPressed, togglePower } = useOutage();

  return (
    <section ref={sectionRef} id="outage" className={clsx({ 'is-off': isDark })}>
      <StarField />
      <div className="wrap outage__grid">
        <div className="outage__text">
          <p className="time">20:30</p>
          <h2>Що буде, коли вимкнуть світло?</h2>
          <p className="lead">
            Удень панелі зарядили батарею на&nbsp;стіні. Увечері від неї працюють лампи, холодильник
            і роутер.
          </p>
        </div>
        <div ref={slotRef} className="outage__house" data-slot />
        <OutageControl isDark={isDark} hasPressed={hasPressed} onToggle={togglePower} />
        <div ref={tagsRef} className="outage__tags" aria-hidden="true">
          <Tag data-tag="battery" hasLead isOn={isDark} hidden>
            {isDark ? 'Батарея живить дім' : 'Батарея заряджена за день'}
          </Tag>
          <Tag data-tag="fridge" hasLead hidden>
            Холодильник
          </Tag>
          <Tag data-tag="router" hasLead hidden>
            Роутер
          </Tag>
          <Tag data-tag="lamp" hasLead hidden>
            Лампа
          </Tag>
        </div>
      </div>
    </section>
  );
}
