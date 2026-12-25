import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { SECTIONS } from '@/constants/sections';
import { useDayPlayback } from '@/hooks/useDayPlayback';
import { clockSky } from '@/lib/sky';
import { Clock } from './Clock';

const isNight = (hour: number) => hour < 5.76 || hour > 19.66;

function sayHour(hour: number) {
  const minutes = Math.round(hour * 12) * 5;
  return `${Math.floor(minutes / 60) % 24} година ${minutes % 60} хвилин`;
}

export function GuideHero() {
  const { hour, isPlaying, chooseHour, togglePlaying } = useDayPlayback(7.42);

  return (
    <div
      className="sg-hero"
      data-theme={isNight(hour) ? 'night' : 'day'}
      style={{ background: clockSky(hour) }}
    >
      <Header sections={SECTIONS} base="/" />
      <div className="sg-hero__text">
        <h1>З чого складається «Дах»</h1>
        <p className="sg-hero__lead">
          Небо, шрифт, кнопки, поля й годинник. Посуньте сонце, щоб побачити весь день.
        </p>
        <div className="sg-day">
          <label htmlFor="hour">Час на годиннику</label>
          <input
            id="hour"
            type="range"
            min="5"
            max="24"
            step="any"
            value={hour}
            aria-valuetext={sayHour(hour)}
            onChange={(e) => chooseHour(e.target.valueAsNumber)}
          />
          <Button variant="quiet" onClick={togglePlaying}>
            {isPlaying ? 'Зупинити' : 'Показати день за 10 секунд'}
          </Button>
        </div>
      </div>
      <div className="sg-hero__clock">
        <Clock hour={hour} />
      </div>
    </div>
  );
}
