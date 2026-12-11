import { test, expect, type Page } from '@playwright/test';

const GAP = 8; // 0.5rem at default root font size
const EDGE = 16; // 1rem

const toasts = (page: Page) => page.locator('[role="alertdialog"].announcement');

async function setup(page: Page, config: Record<string, unknown> = {}) {
  await page.evaluate(cfg => new (window as any).Announcer(cfg), config);
}

async function announce(page: Page, init: Record<string, unknown>) {
  await page.evaluate(i => new (window as any).Announcement(i), init);
}

async function boxOf(page: Page, message: string) {
  const toast = toasts(page).filter({ hasText: message });
  const box = await toast.boundingBox();
  expect(box).not.toBeNull();
  return box!;
}

function expectGap(upper: { y: number; height: number }, lower: { y: number }) {
  expect(Math.abs(lower.y - (upper.y + upper.height) - GAP)).toBeLessThan(1.5);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/tests/fixture.html');
});

test('renders a toast with flexible header and always-visible close button', async ({ page }) => {
  await setup(page);
  await announce(page, { title: 'Hello', message: 'I am a toast' });

  const toast = toasts(page);
  await expect(toast).toHaveCount(1);
  await expect(toast).toBeVisible();
  await expect(toast.locator('h1')).toHaveText('Hello');
  await expect(toast.locator('.announcement-message')).toHaveText('I am a toast');

  const header = toast.locator('header');
  expect(await header.evaluate(el => getComputedStyle(el).display)).toBe('flex');

  const close = toast.locator('header button');
  await expect(close).toBeVisible();

  const toastBox = (await toast.boundingBox())!;
  const closeBox = (await close.boundingBox())!;
  const titleBox = (await toast.locator('h1').boundingBox())!;
  expect(closeBox.x).toBeGreaterThan(titleBox.x);
  // expect(Math.abs(toastBox.x + toastBox.width - EDGE - (closeBox.x + closeBox.width))).toBeLessThan(2);

  await page.waitForTimeout(1200);
});

test('applies severity colors', async ({ page }) => {
  await setup(page);
  await announce(page, { message: 'Something broke', severity: 'error' });
  await announce(page, { message: 'All good', severity: 'success' });
  await announce(page, { message: 'Careful', severity: 'warning' });

  const bg = (message: string) =>
    toasts(page).filter({ hasText: message }).evaluate(el => getComputedStyle(el).backgroundColor);

  expect(await bg('Something broke')).toBe('rgb(252, 50, 50)');
  expect(await bg('All good')).toBe('rgb(33, 186, 114)');
  expect(await bg('Careful')).toBe('rgb(254, 217, 69)');

  await page.waitForTimeout(1500);
});

test('stacks new toasts above previous and realigns when one is closed', async ({ page }) => {
  await setup(page);
  await announce(page, { message: 'First' });
  await announce(page, { message: 'Second' });
  await announce(page, { message: 'Third' });
  await expect(toasts(page)).toHaveCount(3);

  const viewport = page.viewportSize()!;
  let first = await boxOf(page, 'First');
  let second = await boxOf(page, 'Second');
  let third = await boxOf(page, 'Third');

  expect(third.y).toBeLessThan(second.y);
  expect(second.y).toBeLessThan(first.y);
  expect(Math.abs(first.y + first.height - (viewport.height - EDGE))).toBeLessThan(1.5);
  expectGap(third, second);
  expectGap(second, first);

  await page.waitForTimeout(1500);

  await toasts(page).filter({ hasText: 'Second' }).locator('header button').click();
  await expect(toasts(page)).toHaveCount(2);

  first = await boxOf(page, 'First');
  third = await boxOf(page, 'Third');
  expect(Math.abs(first.y + first.height - (viewport.height - EDGE))).toBeLessThan(1.5);
  expectGap(third, first);

  await page.waitForTimeout(1200);
});

test('ignores duplicate messages while visible', async ({ page }) => {
  await setup(page);
  await announce(page, { message: 'Only once' });
  await announce(page, { message: 'Only once' });
  await expect(toasts(page)).toHaveCount(1);
  await page.waitForTimeout(800);
});

test('auto-hides and realigns the rest', async ({ page }) => {
  await setup(page, { autoHideDuration: 600 });
  await announce(page, { message: 'Short lived' });
  await announce(page, { message: 'Stays', duration: 60_000 });
  await expect(toasts(page)).toHaveCount(2);
  await page.waitForTimeout(300);

  await expect(toasts(page)).toHaveCount(1);
  await expect(toasts(page)).toHaveText(/Stays/);

  const viewport = page.viewportSize()!;
  const stays = await boxOf(page, 'Stays');
  expect(Math.abs(stays.y + stays.height - (viewport.height - EDGE))).toBeLessThan(1.5);

  await page.waitForTimeout(1000);
});

test('announcer default duration survives a per-announcement override', async ({ page }) => {
  await setup(page, { autoHideDuration: 500 });
  await announce(page, { message: 'Long', duration: 60_000 });
  await announce(page, { message: 'Default' });
  await page.waitForTimeout(800);

  await expect(toasts(page)).toHaveCount(1);
  await expect(toasts(page)).toHaveText(/Long/);
  await page.waitForTimeout(800);
});

test('top-start alignment: newest at the top edge, older below', async ({ page }) => {
  await setup(page, { verticalAlignment: 'top', horizontalAlignment: 'start' });
  await announce(page, { message: 'First' });
  await announce(page, { message: 'Second' });
  await announce(page, { message: 'Third' });

  const first = await boxOf(page, 'First');
  const second = await boxOf(page, 'Second');
  const third = await boxOf(page, 'Third');

  expect(Math.abs(third.y - EDGE)).toBeLessThan(1.5);
  expect(Math.abs(third.x - EDGE)).toBeLessThan(1.5);
  expect(third.y).toBeLessThan(second.y);
  expect(second.y).toBeLessThan(first.y);
  expectGap(third, second);
  expectGap(second, first);

  await page.waitForTimeout(1500);

  await toasts(page).filter({ hasText: 'Third' }).locator('header button').click();
  const newSecond = await boxOf(page, 'Second');
  expect(Math.abs(newSecond.y - EDGE)).toBeLessThan(1.5);

  await page.waitForTimeout(1200);
});

test('announcements inside a modal dialog: above backdrop, stack, and die with the dialog', async ({ page }) => {
  await setup(page);
  await page.locator('#open-modal').click();
  const dialog = page.locator('dialog#modal');
  await expect(dialog).toBeVisible();

  await announce(page, { title: 'In dialog', message: 'Above the backdrop' });
  await announce(page, { message: 'Second in dialog' });
  await expect(toasts(page)).toHaveCount(2);

  for (const message of ['Above the backdrop', 'Second in dialog']) {
    const toast = toasts(page).filter({ hasText: message });
    await expect(toast).toBeVisible();
    expect(await toast.evaluate(el => el.closest('dialog')?.id)).toBe('modal');
  }

  const lower = await boxOf(page, 'Above the backdrop');
  const upper = await boxOf(page, 'Second in dialog');
  expect(upper.y).toBeLessThan(lower.y);
  expectGap(upper, lower);

  await page.waitForTimeout(1500);

  // toast close button works while the dialog is open, dialog stays
  await toasts(page).filter({ hasText: 'Second in dialog' }).locator('header button').click();
  await expect(toasts(page)).toHaveCount(1);
  await expect(dialog).toBeVisible();

  await page.waitForTimeout(1200);

  // closing the dialog removes the remaining announcement
  await page.locator('#close-modal').click();
  await expect(dialog).not.toBeVisible();
  await expect(toasts(page)).toHaveCount(0);

  await page.waitForTimeout(800);
});
