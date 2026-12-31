// Renders the link-preview image for the website. Run: node scripts/share.mjs
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const font = readFileSync('../website/assets/fonts/bricolage-grotesque-latin-wght-normal.woff2').toString('base64');
const windows = Array.from({ length: 24 }, (_, i) => `<i style="background:${i > 6 ? '#ffb627' : '#1a4d3b'}"></i>`).join('');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${font});font-weight:200 800}body{margin:0;width:1200px;height:630px;background:#0c3b2d;color:#eaf5ee;font-family:B;display:flex;justify-content:space-between;overflow:hidden}main{padding:70px}svg{width:84px;height:84px}h1{font-size:122px;line-height:.94;letter-spacing:-5px;margin:44px 0 34px}span{color:#ffb627}p{font-size:35px;margin:0}div{display:grid;grid-template-columns:repeat(4,58px);gap:20px;padding:36px;background:#072a1f;border-radius:30px 30px 0 0;margin:56px 80px 0 0;height:600px;align-content:start}i{height:66px;border-radius:8px}</style><main>${readFileSync('public/logo.svg', 'utf8')}<h1>More flats.<br><span>More off.</span></h1><p>Book home services with your neighbours.</p></main><div>${windows}</div>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: '../website/assets/img/share.png' });
await browser.close();
