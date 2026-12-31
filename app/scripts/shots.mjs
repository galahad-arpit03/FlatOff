// Saves app screenshots. Run `npx vite preview --port 4173`, then: node scripts/shots.mjs <folder>
import { chromium } from '@playwright/test';

const out = process.argv[2] ?? 'shots';
const browser = await chromium.launch();
async function run(tag, viewport, colorScheme) {
  const page = await (await browser.newContext({ viewport, deviceScaleFactor: 2, colorScheme })).newPage();
  const shot = async (name) => { await page.waitForTimeout(650); await page.screenshot({ path: `${out}/${tag}-${name}.png` }); };
  const tap = (name) => page.getByRole('button', { name }).first().click();
  const nav = (name) => page.getByRole('link', { name, exact: true }).click();
  await page.goto('http://localhost:4173/');
  await shot('welcome');
  await tap('Get started');
  await page.getByLabel('Mobile number').fill('9876543210'); await tap('Get code');
  await page.getByLabel('4-digit code').fill(await page.getByTestId('otp').innerText()); await tap('Continue');
  await page.getByLabel('Your name').fill('Kiran'); await page.getByLabel('Flat number').fill('B-204');
  await page.getByLabel('Society invite code').fill('PALM14'); await shot('join'); await tap('Join society');
  await page.getByRole('heading', { name: 'Hi, Kiran' }).waitFor(); await shot('home');
  await page.getByRole('link', { name: /AC servicing.*17 homes/ }).click();
  await tap(/Join for/); await shot('deposit'); await tap(/Pay ₹99/);
  await page.locator('.toast').waitFor({ state: 'hidden' }); await shot('drive');
  await tap('5 neighbours'); await tap('Close the group now'); await tap('Assign a provider'); await tap('Start my job'); await tap('Finish my job');
  await page.locator('.toast').waitFor({ state: 'hidden' }).catch(() => {}); await shot('bill');
  await nav('Home'); await page.getByRole('link', { name: /Pest control from/ }).click(); await shot('start');
  await nav('Profile'); await shot('profile');
  await tap('Provider'); await shot('requests'); await tap(/Accept all/); await nav('Schedule');
  await page.locator('.toast').waitFor({ state: 'hidden' }); await shot('schedule');
  await tap('Back to resident'); await tap('Admin'); await shot('admin'); await nav('Services'); await shot('services');
}
await Promise.all([run('phone', { width: 390, height: 844 }, 'light'), run('dark', { width: 390, height: 844 }, 'dark'), run('desk', { width: 1280, height: 800 }, 'light')]);
await browser.close();
