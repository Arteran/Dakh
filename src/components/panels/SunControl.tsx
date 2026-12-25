import type { CSSProperties } from 'react';
import { formatHour } from '@/lib/time';
import type { PanelsLight } from '@/scene/sections/panels/scene';
import { DAY } from '@/scene/sections/panels/sunMap';
import { LightStrip } from './LightStrip';

interface SunControlProps {
  hour: number;
  onHourChange: (hour: number) => void;
  light: PanelsLight | null;
}

const SOUTH = 'на сонці';
const northText = (light: PanelsLight | null, hour: number) =>
  light?.isNorthDark(hour) ? 'весь у тіні' : 'слабке світло й тінь';

/** The sun of the day: slider, hours and the light of both slopes share one axis. */
export function SunControl({ hour, onHourChange, light }: SunControlProps) {
  const north = northText(light, hour);
  const position = { '--at': (hour - DAY.from) / (DAY.to - DAY.from) } as CSSProperties;

  return (
    <div className="panels__day" style={position}>
      <label htmlFor="panels-sun">Посуньте сонце і простежте за тінню</label>
      <div className="panels__axis">
        <input
          id="panels-sun"
          type="range"
          min={DAY.from}
          max={DAY.to}
          step={DAY.step}
          value={hour}
          onChange={(e) => onHourChange(e.target.valueAsNumber)}
          aria-describedby="panels-hint"
          aria-valuetext={`${formatHour(hour)}. Південний схил: ${SOUTH}. Північний схил: ${north}`}
        />
        <div className="panels__hours" aria-hidden="true">
          <span>8:00</span>
          <span>12:00</span>
          <span>16:00</span>
        </div>
        <div className="panels__strips" aria-hidden="true">
          <LightStrip name="Південний схил" text={SOUTH} gradient={light?.south} />
          <LightStrip name="Північний схил" text={north} gradient={light?.north} />
        </div>
      </div>
      <p className="field__hint" id="panels-hint">
        Це схема. Тіні на вашому даху порахуємо за адресою.
      </p>
    </div>
  );
}
