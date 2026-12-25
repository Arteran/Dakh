import { type ComponentProps, type ComponentType, type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Choice } from '@/components/ui/Choice';
import { Field } from '@/components/ui/Field';
import { Tag } from '@/components/ui/Tag';
import { PACKAGES } from '@/constants/packages';
import { GuideHead } from './GuideHead';
import { GuideRoof } from './GuideRoof';

interface PartProps {
  isNight: boolean;
}

function State({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="sg-state">
      {children}
      <span>{label}</span>
    </div>
  );
}

const BUTTON_STATES = [
  { label: 'звичайна', className: '' },
  { label: 'під курсором', className: 'is-hover' },
  { label: 'натиснута', className: 'is-active' },
  { label: 'вибрана з клавіатури', className: 'is-focus' },
];

function ButtonRow({
  variant,
  children,
}: Pick<ComponentProps<typeof Button>, 'variant' | 'children'>) {
  return (
    <div className="sg-row">
      {BUTTON_STATES.map(({ label, className }) => (
        <State key={label} label={label}>
          <Button variant={variant} className={className}>
            {children}
          </Button>
        </State>
      ))}
      <State label="недоступна">
        <Button variant={variant} disabled>
          {children}
        </Button>
      </State>
    </div>
  );
}

function Buttons() {
  return (
    <>
      <ButtonRow>Розрахувати</ButtonRow>
      <ButtonRow variant="quiet">До пакетів</ButtonRow>
    </>
  );
}

interface SampleChoiceProps extends ComponentProps<typeof Choice> {
  name: string;
  text: string;
  count: number;
}

function SampleChoice({ name, text, count, ...props }: SampleChoiceProps) {
  return (
    <Choice {...props}>
      <span className="choice__body">
        <span className="choice__title">{name}</span>
        {text}
      </span>
      <span className="choice__value">{count} панелей</span>
    </Choice>
  );
}

function Choices() {
  const [picked, setPicked] = useState(12);
  const [small, , large] = PACKAGES;

  return (
    <>
      <div className="choices">
        {PACKAGES.map(({ name, text, count }) => (
          <SampleChoice
            key={count}
            {...{ name, text, count }}
            isPicked={count === picked}
            onClick={() => setPicked(count)}
          />
        ))}
      </div>
      <div className="choices sg-states">
        <State label="під курсором">
          <SampleChoice
            name={small.name}
            text={small.text}
            count={small.count}
            isPicked={false}
            className="is-hover"
            tabIndex={-1}
          />
        </State>
        <State label="недоступний">
          <SampleChoice
            name={large.name}
            text="Замало місця на даху"
            count={large.count}
            isPicked={false}
            disabled
          />
        </State>
      </div>
    </>
  );
}

function Fields({ isNight }: PartProps) {
  const id = isNight ? 'night' : 'day';

  return (
    <div className="sg-fields">
      <Field id={`${id}-usual`} label="Адреса будинку" hint="Вулиця, номер, місто" type="text" />
      <Field
        id={`${id}-focus`}
        label="Телефон"
        hint="Щоб повідомити розрахунок"
        type="tel"
        className="is-focus"
        defaultValue="[ТЕЛЕФОН]"
      />
      <Field
        id={`${id}-error`}
        label="Телефон"
        hint=""
        error="Не вистачає цифр. Перевірте номер"
        type="tel"
        defaultValue="067 123"
      />
      <Field
        id={`${id}-off`}
        label="Адреса будинку"
        hint="Надсилаємо заявку"
        type="text"
        defaultValue="[АДРЕСА]"
        disabled
      />
    </div>
  );
}

/** Per cent of the roof drawing. */
const at = (x: number, y: number) => ({ left: `${x / 4.8}%`, top: `${y / 3.3}%` });

function Tags({ isNight }: PartProps) {
  return (
    <div className="sg-roof">
      <GuideRoof />
      {isNight ? (
        <>
          <Tag hasLead isOn style={at(148, 222)}>
            Лампи світять
          </Tag>
          <Tag hasLead style={at(344, 230)}>
            Батарея
          </Tag>
          <Tag className="tag--off" style={at(243, 262)}>
            Мережі немає
          </Tag>
        </>
      ) : (
        <>
          <Tag className="tag--side" style={at(332, 52)}>
            Димар
          </Tag>
          <Tag hasLead style={at(225, 124)}>
            12 панелей
          </Tag>
          <Tag hasLead isOn style={at(344, 250)}>
            Заряджається
          </Tag>
        </>
      )}
    </div>
  );
}

function Status({ isNight }: PartProps) {
  return (
    <>
      <div className="stats">
        <div className="stat">
          <span className="stat__value">12</span>
          <span className="stat__label">панелей на даху</span>
        </div>
        <div className="stat">
          <span className="stat__value">[кВт·год]</span>
          <span className="stat__label">виробіток на рік</span>
        </div>
      </div>
      <div>
        <p className="note note--on">
          {isNight
            ? 'Мережі немає, але вдома світло. Працює батарея.'
            : 'Панелі заряджають батарею.'}
        </p>
        <p className="note">{isNight ? 'У сусідів темно.' : 'Батарея ще порожня.'}</p>
        <p className="note note--error">Заявку не надіслано. Перевірте з’єднання.</p>
      </div>
    </>
  );
}

const PARTS: { title: string; text: string; Part: ComponentType<PartProps> }[] = [
  {
    title: 'Кнопки',
    text: 'Удень кнопка темна, як панель, і сонце накриває її під курсором. Уночі вона світиться сама. На сторінці одна головна кнопка, решта контурні.',
    Part: Buttons,
  },
  {
    title: 'Вибір пакета',
    text: 'Великі рядки, у які легко влучити пальцем. Вибраний пакет заливає сонцем. Натисніть будь-який.',
    Part: Choices,
  },
  {
    title: 'Поля форми',
    text: 'Підпис завжди над полем. Помилка пояснює, що виправити, і змінює не лише колір, а й текст.',
    Part: Fields,
  },
  {
    title: 'Підписи на будинку',
    text: 'Маленькі плашки прикріплені до 3D-моделі й рухаються разом із нею. Жовта означає, що прилад працює.',
    Part: Tags,
  },
  {
    title: 'Показники та стан',
    text: 'Число читається здалеку, пояснення стоїть поруч. Лампочка біля рядка показує, чи є струм.',
    Part: Status,
  },
];

/** Every shared component, by day and by night. */
export function GuideParts() {
  return PARTS.map(({ title, text, Part }) => (
    <div key={title}>
      <GuideHead title={title} text={text} />
      <div className="sg-pair">
        <div data-theme="day">
          <Part isNight={false} />
        </div>
        <div data-theme="night">
          <Part isNight />
        </div>
      </div>
    </div>
  ));
}
