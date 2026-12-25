import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';
import type { Choices } from '@/types/choices';

interface ChoicesContextType extends Choices {
  setPanelCount: (count: Choices['panelCount']) => void;
  setGridPower: (power: Choices['gridPower']) => void;
}

const ChoicesContext = createContext<ChoicesContextType | null>(null);

export function ChoicesProvider({ children }: { children: ReactNode }) {
  const [panelCount, setPanelCount] = useState<Choices['panelCount']>(12);
  const [gridPower, setGridPower] = useState<Choices['gridPower']>(1);

  const value = useMemo(
    () => ({ panelCount, gridPower, setPanelCount, setGridPower }),
    [panelCount, gridPower],
  );

  return <ChoicesContext.Provider value={value}>{children}</ChoicesContext.Provider>;
}

export function useChoices() {
  const context = useContext(ChoicesContext);
  if (!context) throw new Error('useChoices must be used within ChoicesProvider');
  return context;
}
