import { expect, test, type Page } from '@playwright/test';

let errors: string[] = [];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
});
test.afterEach(() => expect(errors).toEqual([]));

async function signIn(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByLabel('Mobile number').fill('9876543210');
  await page.getByRole('button', { name: 'Get code' }).click();
  await page.getByLabel('4-digit code').fill(await page.getByTestId('otp').innerText());
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Your name').fill('Kiran');
  await page.getByLabel('Flat number').fill('b-204');
  await page.getByLabel('Society invite code').fill('palm14');
  await page.getByRole('button', { name: 'Join society' }).click();
  await expect(page.getByRole('heading', { name: 'Hi, Kiran' })).toBeVisible();
}
async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}
const click = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).first().click();

test('sign-in rejects bad details', async ({ page }) => {
  await page.goto('/');
  await click(page, 'Get started');
  await page.getByLabel('Mobile number').fill('12345');
  await click(page, 'Get code');
  await expect(page.getByRole('alert')).toContainText('10-digit');
});

test('resident starts a group and takes it from deposit to warranty claim', async ({ page }) => {
  await signIn(page); await fits(page);
  await page.getByRole('link', { name: /Deep cleaning from/ }).click();
  await click(page, 'Start this group');
  await click(page, /Pay ₹99/);
  await expect(page.getByText('4 more to confirm at ₹3,149')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Invite on WhatsApp' })).toHaveAttribute('href', /wa\.me/);
  await click(page, '5 neighbours'); await click(page, '5 neighbours');
  await expect(page.locator('.huge')).toHaveText('₹2,899');
  await fits(page);
  await click(page, 'Close the group now');
  await click(page, 'Assign a provider');
  await expect(page.getByText('is your time slot')).toBeVisible();
  await click(page, 'Start my job'); await click(page, 'Finish my job');
  await click(page, 'Pay ₹2,800'); await click(page, /simulated/);
  await expect(page.getByText(/Warranty until/)).toBeVisible();
  await page.getByRole('button', { name: '5 stars' }).click();
  await click(page, 'Send rating');
  await expect(page.getByText('You rated this 5 out of 5.')).toBeVisible();
  await click(page, /Make a claim/);
  await click(page, 'Send claim');
  await expect(page.locator('.toast')).toContainText('at least 10');
  await page.getByLabel('What went wrong?').fill('The kitchen tiles are still greasy.');
  await click(page, 'Send claim');
  await expect(page.getByText('Your claim is being reviewed.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Your claim is being reviewed.')).toBeVisible();
  await page.getByRole('link', { name: 'Profile' }).click();
  await expect(page.locator('.huge')).toHaveText('₹600');
  await fits(page);
});

test('resident joins and leaves with a refund', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: /RO servicing.*7 homes/ }).click();
  await click(page, 'One more');
  await click(page, /Join for/); await click(page, /Pay ₹99/);
  await expect(page.getByRole('heading', { name: '8 homes in' })).toBeVisible();
  await click(page, 'Leave this group');
  await expect(page.getByText('will be refunded in full')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Leave group' }).click();
  await expect(page.getByRole('heading', { name: '7 homes in' })).toBeVisible();
  await page.getByRole('link', { name: 'Bookings' }).click();
  await expect(page.getByText('Cancelled')).toBeVisible();
});

test('provider accepts a group, adds an extra and finishes a job', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Profile' }).click();
  await click(page, 'Provider');
  await click(page, 'Accept all 12');
  await page.getByRole('link', { name: 'Schedule' }).click();
  await expect(page.locator('.job')).toHaveCount(12);
  await fits(page);
  await page.getByRole('button', { name: 'Start', exact: true }).first().click();
  await click(page, 'Finish or add extras');
  await click(page, 'Request');
  await page.getByLabel(/4-digit code/).fill('0000');
  await click(page, 'Finish job');
  await expect(page.locator('.toast')).toContainText('doesn’t match');
  await page.getByLabel(/4-digit code/).fill(await page.locator('.note .code').innerText());
  await click(page, 'Finish job');
  await expect(page.locator('.job').getByText('Paid')).toBeVisible();
  await page.getByRole('link', { name: 'Earnings' }).click();
  await expect(page.locator('.huge')).not.toHaveText('₹0');
});

test('admin approves people, edits prices and refunds a group', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Profile' }).click();
  await click(page, 'Admin'); await fits(page);
  await click(page, 'Cancel and refund');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel and refund' }).click();
  await expect(page.locator('.toast')).toContainText('refunded');
  await page.getByRole('link', { name: 'People' }).click(); await fits(page);
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(4);
  await click(page, 'Approve');
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(3);
  await page.getByRole('link', { name: 'Services' }).click(); await fits(page);
  await click(page, 'Edit prices');
  await page.getByLabel('5+ homes').fill('700');
  await click(page, 'Save prices');
  await expect(page.locator('.toast')).toContainText('lower price');
  await page.getByLabel('5+ homes').fill('529');
  await click(page, 'Save prices');
  await expect(page.getByText('₹529')).toBeVisible();
  await page.getByRole('link', { name: 'Claims' }).click();
  await expect(page.getByText('No claims')).toBeVisible();
});

test('unknown links and damaged storage are handled', async ({ page }) => {
  await signIn(page);
  await page.goto('/#/drive/nope');
  await expect(page.getByText('We can’t find this group')).toBeVisible();
  await page.evaluate(() => localStorage.setItem('flatoff.state', '{broken'));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
});
