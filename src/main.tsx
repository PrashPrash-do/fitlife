import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import AuthGate from './AuthGate';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthGate />
  </React.StrictMode>
);

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
