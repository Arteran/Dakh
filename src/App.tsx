import { ChoicesProvider } from '@/contexts/ChoicesContext';
import { MenuProvider } from '@/contexts/MenuContext';
import { StageProvider } from '@/contexts/StageContext';
import { Home } from '@/pages/Home';

export function App() {
  return (
    <ChoicesProvider>
      <MenuProvider>
        <StageProvider>
          <Home />
        </StageProvider>
      </MenuProvider>
    </ChoicesProvider>
  );
}
