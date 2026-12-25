import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { MenuProvider } from './contexts/MenuContext';
import { StyleGuide } from './pages/StyleGuide';

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <MenuProvider>
      <StyleGuide />
    </MenuProvider>
  </StrictMode>,
);
