import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { ChoicesProvider } from './contexts/ChoicesContext';
import { ModelViewer } from './pages/ModelViewer';

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <ChoicesProvider>
      <ModelViewer />
    </ChoicesProvider>
  </StrictMode>,
);
