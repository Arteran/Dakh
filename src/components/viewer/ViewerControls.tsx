import { PACKAGES } from '@/constants/packages';
import { SECTIONS } from '@/constants/sections';
import { useChoices } from '@/contexts/ChoicesContext';
import type { View } from '@/hooks/useModelViewer';
import { formatHour } from '@/lib/time';
import type { SceneState, SectionId, SectionView } from '@/types/scene';

interface ViewerControlsProps {
  view: View;
  onChange: (change: Partial<SceneState>) => void;
  onSectionPick: (section: SectionView) => void;
}

const NAMES: Record<SectionId, string> = {
  hero: 'Світанок',
  panels: 'Панелі',
  packages: 'Пакети',
  outage: 'Без світла',
  estimate: 'Ніч',
};

const percent = (value: number) => `${Math.round(value * 100)}%`;
const SLIDERS: {
  key: keyof SceneState;
  label: string;
  min: number;
  max: number;
  show: (value: number) => string;
}[] = [
  { key: 'hour', label: 'Година', min: 6, max: 24, show: formatHour },
  { key: 'panels', label: 'Укладання панелей', min: 0, max: 1, show: percent },
  { key: 'open', label: 'Відкрита стіна', min: 0, max: 1, show: percent },
  { key: 'home', label: 'Світло вдома', min: 0, max: 1, show: percent },
  { key: 'neighbors', label: 'Світло в сусідів', min: 0, max: 1, show: percent },
];

export function ViewerControls({ view, onChange, onSectionPick }: ViewerControlsProps) {
  const { panelCount, gridPower, setPanelCount, setGridPower } = useChoices();
  const isDark = gridPower === 0;

  return (
    <aside className="controls" aria-label="Керування моделлю">
      <h1>Модель будинку</h1>
      <h2>Сцени сайту</h2>
      <div className="row">
        {SECTIONS.map((section) => (
          <button key={section.id} type="button" onClick={() => onSectionPick(section)}>
            {NAMES[section.id]}
          </button>
        ))}
      </div>
      <h2>Кількість панелей</h2>
      <div className="row">
        {PACKAGES.map(({ count }) => (
          <button
            key={count}
            type="button"
            aria-pressed={count === panelCount}
            onClick={() => setPanelCount(count)}
          >
            {count}
          </button>
        ))}
      </div>
      <h2>Мережа</h2>
      <div className="row">
        <button type="button" aria-pressed={isDark} onClick={() => setGridPower(isDark ? 1 : 0)}>
          {isDark ? 'Повернути світло в районі' : 'Вимкнути світло в районі'}
        </button>
      </div>
      <h2>Налаштування</h2>
      {SLIDERS.map(({ key, label, min, max, show }) => (
        <label key={key}>
          {label}
          <output>{show(view[key])}</output>
          <input
            type="range"
            min={min}
            max={max}
            step="0.01"
            value={view[key]}
            onChange={(e) => onChange({ [key]: e.target.valueAsNumber })}
          />
        </label>
      ))}
    </aside>
  );
}
