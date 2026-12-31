import { Capacitor } from '@capacitor/core';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/figtree';
import './styles.css';
import { App } from './App';
import { setUpBackButton } from './native';
import { StoreProvider } from './store';

setUpBackButton();

createRoot(document.getElementById('root')!).render(<StoreProvider><App /></StoreProvider>);

if (import.meta.env.PROD && 'serviceWorker' in navigator && !Capacitor.isNativePlatform()) {
  navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}
