import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Writes a service worker that caches this build's files, so the app opens offline. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.html') && !f.endsWith('.map'));
      const id = Date.now().toString(36);
      this.emitFile({
        type: 'asset', fileName: 'sw.js',
        source: `const C='flatoff-app-${id}',F=${JSON.stringify(['./', './logo.svg', './manifest.webmanifest', './icon-192.png', ...files.map((f) => `./${f}`)])};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('flatoff-app-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
if(r.mode==='navigate')e.respondWith(fetch(r).catch(()=>caches.match('./')));else e.respondWith(caches.match(r).then(m=>m||fetch(r)));});`,
      });
    },
  };
}

export default defineConfig({ base: './', plugins: [react(), offline()], build: { target: 'es2020' } });
