import React from 'react';
import { createRoot } from 'react-dom/client';
import { installCanvasRoundRectPolyfill } from '@/services/viewport';
import '@/styles/index.css';
import { App } from '@/ui/App';

installCanvasRoundRectPolyfill();

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root container #root not found');
}

createRoot(rootEl).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
