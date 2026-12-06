import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SITE = 'https://verygood.pizza';

const meta = (page: Page, selector: string) => page.locator(`head ${selector}`).first().getAttribute(selector.includes('link') ? 'href' : 'content');

const structuredTypes = async (page: Page) => {
  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  const graph: { '@type': string }[] = JSON.parse(raw!)['@graph'];
  return graph.map((node) => node['@type']);
};

test('the home page has a canonical URL, a share card and structured data', async ({ page, request }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Very Good Pizza.*Twitch/);
  expect(await meta(page, 'link[rel="canonical"]')).toBe(SITE);
  expect(await meta(page, 'meta[name="twitter:card"]')).toBe('summary_large_image');
  expect(await meta(page, 'meta[name="robots"]')).toContain('index');

  const image = await meta(page, 'meta[property="og:image"]');
  expect(image).toContain('/opengraph-image');
  const card = await request.get(new URL(image!).pathname + new URL(image!).search);
  expect(card.status()).toBe(200);
  expect(card.headers()['content-type']).toBe('image/png');

  expect(await structuredTypes(page)).toEqual(expect.arrayContaining(['WebSite', 'Person', 'ItemList']));
});

test('robots.txt and the sitemap point crawlers at every page', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  expect(robots).not.toContain('Disallow: /');

  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain(`<loc>${SITE}</loc>`);
  for (const game of ['cs', 'minecraft', 'peak', 'spire', 'golf']) expect(sitemap).toContain(`<loc>${SITE}/games/${game}</loc>`);
  expect(sitemap).not.toContain('2025-01-27');
});

test('llms.txt describes the site for AI search', async ({ request }) => {
  const res = await request.get('/llms.txt');
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain('twitch.tv/verygoodpizza');
});

test('a game has its own page with its own title, canonical and clips', async ({ page }) => {
  await page.goto('/games/peak');
  await expect(page).toHaveTitle('PEAK clips and streams | Very Good Pizza');
  await expect(page.getByRole('heading', { level: 1, name: 'PEAK clips' })).toBeVisible();
  expect(await meta(page, 'link[rel="canonical"]')).toBe(`${SITE}/games/peak`);
  expect(await meta(page, 'meta[property="og:image"]')).toContain('/opengraph-image');
  expect(await meta(page, 'meta[name="description"]')).toContain('PEAK');
  expect(new Set(await page.locator('ol [data-tag]').allTextContents())).toEqual(new Set(['PEAK']));
  expect(await structuredTypes(page)).toEqual(expect.arrayContaining(['BreadcrumbList', 'ItemList']));
});

test('a game without clips has no page', async ({ request }) => {
  expect((await request.get('/games/gta6')).status()).toBe(404);
  expect((await request.get('/games/not-a-game')).status()).toBe(404);
});

test('the games list links each game to its page, and the page links back', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('region', { name: 'What I play' }).getByRole('link', { name: 'Minecraft', exact: true }).click();
  await expect(page).toHaveURL(/\/games\/minecraft$/);
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Very Good Pizza' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('from a game page, the top bar and the console still reach the home page', async ({ page }) => {
  await page.goto('/games/golf');
  await page.getByRole('button', { name: /^Console/ }).click();
  await page.getByLabel('Console command').fill('play 1');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/#clip\//);
  await expect(page.locator('ol iframe')).toBeVisible();

  await page.goto('/games/golf');
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/\/#about$/);
});

for (const width of [360, 1440]) {
  test(`a game page fits and passes axe at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/games/cs');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  });
}
