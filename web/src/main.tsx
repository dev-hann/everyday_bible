import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app';
import { settingsNotifier } from './provider/settings_notifier';
import { lastTabUseCase } from './service/service_locator';
import { openOn } from './utils/router';
import './index.css';

// What the app needs to open with no network: kept before anything is shown.
registerSW({ immediate: true });
// The reader's theme is on the page before its first frame.
settingsNotifier();
// And the app opens on the tab shown last, with no other page in between.
openOn(lastTabUseCase().load());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
