import { expect, test, type Page } from '@playwright/test';
import { CLIPS } from '../content/clips';

// Guards for visitors who have never seen a Counter-Strike console or killfeed:
// the clips must read as video, and the console must work without typing.

const openConsole = async (page: Page) => {
  await page.getByRole('button', { name: /^Console/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Console' });
  await expect(dialog).toBeVisible();
  return dialog;
};

const type = async (page: Page, command: string) => {
  await page.getByLabel('Console command').fill(command);
  await page.keyboard.press('Enter');
};

for (const width of [390, 1440]) {
  test(`the top bar links to the clips in plain words at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Clips' }).click();
    await expect(page.getByRole('heading', { name: 'Clips' })).toBeInViewport();
  });
}

test('the first clip is already showing as a video, and Play starts it in place', async ({ page }) => {
  await page.goto('/');
  const play = page.getByRole('button', { name: `Play: ${CLIPS[0].title}` });
  await expect(play).toBeVisible();
  await expect(page.locator('ol iframe')).toHaveCount(0);
  await play.click();
  await expect(page.locator('ol iframe')).toHaveAttribute('src', new RegExp(`/embed/${CLIPS[0].id}\\?`));
});

test('every clip line carries a thumbnail', async ({ page }) => {
  await page.goto('/');
  const rows = page.locator('ol > li > button');
  await expect(rows).toHaveCount(10);
  await expect(rows.locator('img')).toHaveCount(10);
});

test('the hero offers the clips for when Shak is offline', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Watch clips right here' }).click();
  await expect(page.getByRole('heading', { name: 'Clips' })).toBeInViewport();
});

test('the console works by tapping alone: chip, then menu line', async ({ page }) => {
  await page.goto('/');
  const dialog = await openConsole(page);
  await dialog.getByRole('group', { name: 'Suggested commands' }).getByRole('button', { name: 'menu' }).click();
  await dialog.getByRole('button', { name: /What Shak plays/ }).click();
  await expect(dialog).toContainText('Slay the Spire 2');
});

test('suggestions follow what is typed', async ({ page }) => {
  await page.goto('/');
  const dialog = await openConsole(page);
  await page.getByLabel('Console command').fill('fal');
  const chips = dialog.getByRole('group', { name: 'Suggested commands' }).getByRole('button');
  await expect(chips).toHaveText(['falco', 'falls']);
});

test('a typo offers the right command as a tap', async ({ page }) => {
  await page.goto('/');
  const dialog = await openConsole(page);
  await type(page, 'gmes');
  await dialog.getByRole('button', { name: 'Did you mean "games"?' }).click();
  await expect(dialog).toContainText('Slay the Spire 2');
});

test('play from the console closes it and plays the clip on the page', async ({ page }) => {
  await page.goto('/');
  const dialog = await openConsole(page);
  await type(page, 'play 14');
  await expect(dialog).toBeHidden();
  const row = page.locator(`[id="clip-row-${CLIPS[13].id}"]`);
  await expect(row).toBeInViewport();
  await expect(row).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('ol iframe')).toHaveAttribute('src', new RegExp(`/embed/${CLIPS[13].id}\\?`));
});

test('filter from the console narrows the killfeed', async ({ page }) => {
  await page.goto('/');
  await openConsole(page);
  await type(page, 'filter golf');
  await expect(page.getByRole('button', { name: 'Golf With Your Friends', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(new Set(await page.locator('ol [data-tag]').allTextContents())).toEqual(new Set(['GOLF']));
});

test('the console keeps its log after closing and reopening', async ({ page }) => {
  await page.goto('/');
  let dialog = await openConsole(page);
  await type(page, 'echo still here');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  dialog = await openConsole(page);
  await expect(dialog).toContainText('still here');
});

test('the About section opens the console for people who never find the top-bar button', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open the console' }).click();
  await expect(page.getByRole('dialog', { name: 'Console' })).toBeVisible();
});

test('theme recolors the site and survives a reload', async ({ page }) => {
  await page.goto('/');
  await openConsole(page);
  await type(page, 'theme kirby');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'kirby');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'kirby');
});

test('screen effects play and clean up after themselves', async ({ page }) => {
  await page.goto('/');
  const dialog = await openConsole(page);
  await type(page, 'flashbang');
  const fx = dialog.locator('[data-fx="flash"][aria-hidden="true"]');
  await expect(fx).toBeAttached();
  await expect(fx).toHaveCount(0, { timeout: 6000 });
});

test('the bomb can be defused before it goes off', async ({ page }) => {
  await page.goto('/');
  const dialog = await openConsole(page);
  await type(page, 'plant');
  await type(page, 'defuse');
  await expect(dialog).toContainText('Counter-Terrorists win');
  await page.waitForTimeout(6500);
  await expect(dialog).not.toContainText('beepbeepbeepbeep');
});

test('the reaction test times the Enter key', async ({ page }) => {
  await page.goto('/');
  const dialog = await openConsole(page);
  await type(page, 'reflex');
  await expect(dialog).toContainText('GO!', { timeout: 6000 });
  await page.keyboard.press('Enter');
  await expect(dialog).toContainText(/\d+ ms\./);
});
