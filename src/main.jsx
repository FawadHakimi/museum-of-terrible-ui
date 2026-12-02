import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MuseumProvider } from './context/MuseumContext';
import App from './App';
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* basename = the base path from vite.config.js ("/" locally, "/museum-of-terrible-ui/" on GitHub Pages) */}
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <MuseumProvider>
        <App />
      </MuseumProvider>
    </BrowserRouter>
  </StrictMode>,
);
