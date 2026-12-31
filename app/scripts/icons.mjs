// Renders every PNG icon from public/logo.svg. Run: node scripts/icons.mjs
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync('public/logo.svg', 'utf8');
const mark = svg.replace(/<rect width="96"[^>]*>/, '');
const browser = await chromium.launch();
const page = await browser.newPage();
async function render(path, size, art, scale, bg, radius = 0) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0"><div style="width:${size}px;height:${size}px;display:grid;place-items:center;background:${bg};border-radius:${radius}">${art.replace('<svg', `<svg width="${size * scale}" height="${size * scale}"`)}</div>`);
  await page.screenshot({ path, omitBackground: true });
}
const deep = '#0c3b2d';
await render('public/icon-192.png', 192, svg, 1, 'transparent');
await render('public/icon-512.png', 512, svg, 1, 'transparent');
await render('public/icon-maskable.png', 512, mark, 0.72, deep);
const res = 'android/app/src/main/res';
if (existsSync(res)) {
  for (const [name, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
    const dir = `${res}/mipmap-${name}`;
    mkdirSync(dir, { recursive: true });
    await render(`${dir}/ic_launcher.png`, 48 * k, svg, 1, 'transparent');
    await render(`${dir}/ic_launcher_round.png`, 48 * k, mark, 0.78, deep, '50%');
    await render(`${dir}/ic_launcher_foreground.png`, 108 * k, mark, 0.56, 'transparent');
  }
}
await browser.close();
