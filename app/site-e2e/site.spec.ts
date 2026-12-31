import { expect, test } from '@playwright/test';

const PAGES = ['', 'contact.html', 'privacy.html', '404.html'];
for (const path of PAGES) {
  test(`${path || 'home'} loads cleanly at every width`, async ({ page, request }) => {
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
    await page.goto(path);
    for (const width of [320, 360, 414, 600, 768, 961, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width}px`).toBeLessThanOrEqual(0);
    }
    const links = await page.locator('a[href]').evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href));
    for (const link of new Set(links)) {
      if (!link.startsWith('http://localhost')) continue;
      const [url, hash] = link.split('#');
      const res = await request.get(url);
      expect(res.status(), link).toBe(200);
      if (hash) expect(await res.text(), link).toContain(`id="${hash}"`);
    }
    expect(problems).toEqual([]);
  });
}
test('price demo follows the slider', async ({ page }) => {
  await page.goto('');
  const set = (n: number) => page.locator('#homes').fill(String(n));
  await set(4); await expect(page.locator('#price')).toHaveText('₹599'); await expect(page.locator('#hint')).toContainText('needs 1 more flat to go ahead');
  await set(20); await expect(page.locator('#price')).toHaveText('₹449'); await expect(page.locator('#hint')).toContainText('₹3,000');
  await expect(page.locator('#tower .on')).toHaveCount(20);
  await page.getByRole('button', { name: 'Deep cleaning' }).click(); await expect(page.locator('#price')).toHaveText('₹2,699');
});
test('contact form checks the message, then opens a ready-written post', async ({ page, context }) => {
  await context.route('https://github.com/**', (r) => r.fulfill({ body: 'ok' }));
  await page.goto('contact.html?topic=provider');
  await expect(page.getByLabel('Working with you')).toBeChecked();
  await page.getByRole('button', { name: 'Continue on GitHub' }).click();
  await expect(page.getByRole('alert')).toContainText('at least 10');
  await page.getByLabel('City').fill('Pune');
  await page.getByLabel('Message').fill('We run a team of AC technicians & would like to join.');
  const popup = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Continue on GitHub' }).click();
  const url = new URL((await popup).url());
  expect(url.pathname).toBe('/galahad-arpit03/FlatOff/issues/new');
  expect(url.searchParams.get('body')).toBe('We run a team of AC technicians & would like to join.\n\nCity: Pune');
});
test('the app opens under /app/ and works offline', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'offline emulation needs Chromium');
  await page.goto('app/');
  await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
});
