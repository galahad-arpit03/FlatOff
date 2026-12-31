import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

/** Android's Back button: close an open sheet, then go back a screen, then leave the app. */
export function setUpBackButton() {
  if (!Capacitor.isNativePlatform()) return;
  void App.addListener('backButton', ({ canGoBack }) => {
    const sheet = [...document.querySelectorAll('dialog[open]')].pop();
    if (sheet) sheet.dispatchEvent(new Event('cancel', { cancelable: true }));
    else if (location.hash.replace(/^#\/?/, '') === '') void App.exitApp();
    else if (canGoBack) history.back();
    else location.hash = '';
  });
}
