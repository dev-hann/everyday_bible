import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app';
import { settingsNotifier } from './provider/settings_notifier';
import './index.css';

// What the app needs to open with no network: kept before anything is shown.
registerSW({ immediate: true });
// The reader's theme is on the page before its first frame.
settingsNotifier();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
