import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import '@fontsource-variable/plus-jakarta-sans';
import './styles/index.css';
import { App } from './App';
import { ScanProvider } from './state/ScanContext';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element in index.html');

// Hosts that serve the build at a fixed path (e.g. a hosted preview) use an in-memory router.
const Router = import.meta.env.VITE_ROUTER === 'memory' ? MemoryRouter : BrowserRouter;

createRoot(root).render(
  <StrictMode>
    <Router>
      <ScanProvider>
        <App />
      </ScanProvider>
    </Router>
  </StrictMode>,
);
