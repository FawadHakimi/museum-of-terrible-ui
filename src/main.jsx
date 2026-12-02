import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MuseumProvider } from './context/MuseumContext';
import App from './App';
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <MuseumProvider>
        <App />
      </MuseumProvider>
    </BrowserRouter>
  </StrictMode>,
);
