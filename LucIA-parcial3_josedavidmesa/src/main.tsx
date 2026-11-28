import React from 'react';
import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import App from './App';

// En el celular, al tocar un campo de texto, desplazarlo al centro para que el teclado no lo tape
document.addEventListener('focusin', (e) => {
  const el = e.target as HTMLElement | null;
  if (!el || !el.matches('input, textarea')) return;
  window.setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
});

createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);