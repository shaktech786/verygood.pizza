import { expect, test as base, type APIResponse, type Page } from '@playwright/test';
import { CLIPS } from '../content/clips';
import { GAME_PAGES, gamePath } from '../lib/seo';

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

const EMBED_FEATURES = ['autoplay', 'encrypted-media', 'fullscreen', 'picture-in-picture'];

// CSP is applied before a request leaves the browser, so stubbing YouTube keeps the test offline without weakening it.
const test = base.extend<{ violations: string[] }>({
  violations: [
    async ({ context }, use) => {
      const violations: string[] = [];
      await context.route('https://i.ytimg.com/**', (route) => route.fulfill({ contentType: 'image/png', body: PIXEL }));
      await context.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>player stub</title>' }));
      await context.exposeFunction('reportViolation', (violation: string) => violations.push(violation));
      await context.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (e) => {
          (window as unknown as { reportViolation: (v: string) => void }).reportViolation(`${e.violatedDirective} blocked ${e.blockedURI} on ${location.pathname}`);
        });
      });
      context.on('console', (message) => {
        if (/content security policy|permissions policy violation/i.test(message.text())) violations.push(message.text());
      });
      context.on('weberror', (error) => violations.push(error.error().message));
      await use(violations);
      expect(violations).toEqual([]);
    },
    { auto: true },
  ],
});

function expectSecurityHeaders(response: APIResponse | Awaited<ReturnType<Page['goto']>>) {
  const headers = response!.headers();
  const directives = headers['content-security-policy']?.split(';').map((d) => d.trim());
  expect(directives, response!.url()).toEqual(
    expect.arrayContaining(["default-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"]),
  );
  expect(headers['content-security-policy']).not.toContain('unsafe-eval');
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['permissions-policy']).toContain('camera=()');
  expect(headers['permissions-policy']).toContain('autoplay=(self "https://www.youtube-nocookie.com")');
}

async function visit(page: Page, path: string, status = 200) {
  const response = await page.goto(path);
  expect(response!.status()).toBe(status);
  expectSecurityHeaders(response);
  await page.waitForLoadState('networkidle');
}

async function loadEveryImage(page: Page) {
  for (const image of await page.locator('img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  }
}

async function expectPlayerAllowed(page: Page) {
  const iframe = page.locator('ol iframe');
  await expect(iframe).toBeVisible();
  const frame = await (await iframe.elementHandle())!.contentFrame();
  await expect.poll(() => frame!.title()).toBe('player stub');
  const allowed = await frame!.evaluate((features) => {
    const { featurePolicy } = document as unknown as { featurePolicy: { allowsFeature: (f: string) => boolean } };
    return features.filter((f) => featurePolicy.allowsFeature(f));
  }, EMBED_FEATURES);
  expect(allowed).toEqual(EMBED_FEATURES);
}

async function runCommand(page: Page, command: string) {
  await page.getByLabel('Console command').fill(command);
  await page.keyboard.press('Enter');
}

test('the home page works under the policy, clips and player included', async ({ page }) => {
  await visit(page, '/');
  await page.getByRole('button', { name: /^Show \d+ more/ }).click();
  await loadEveryImage(page);
  await page.getByRole('button', { name: `Play: ${CLIPS[0].title}` }).click();
  await expectPlayerAllowed(page);
});

test('the console and its effects work under the policy', async ({ page }) => {
  await visit(page, '/');
  await page.getByRole('button', { name: /^Console/ }).click();
  await runCommand(page, 'net_graph 1');
  await runCommand(page, 'theme kirby');
  await runCommand(page, 'flashbang');
  await runCommand(page, 'pizza');
  await runCommand(page, 'falco');
  await expect(page.getByTestId('falco-gag').locator('svg')).toBeVisible();
  await runCommand(page, 'play 2');
  await expectPlayerAllowed(page);
});

for (const game of GAME_PAGES) {
  test(`${gamePath(game)} works under the policy`, async ({ page }) => {
    await visit(page, gamePath(game));
    await loadEveryImage(page);
    await page.getByRole('button', { name: /^Play: / }).click();
    await expectPlayerAllowed(page);
  });
}

test('client-side navigation works under the policy', async ({ page }) => {
  await visit(page, '/');
  await page.getByRole('region', { name: 'What I play' }).getByRole('link', { name: 'Minecraft', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Minecraft clips' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Very Good Pizza' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Very Good Pizza' })).toBeVisible();
  await page.waitForLoadState('networkidle');
});

for (const path of ['/no-such-page', '/games/gta6']) {
  test(`the 404 page at ${path} works under the policy`, async ({ page }) => {
    // The browser logs the 404 itself as a console error, which is not a violation.
    await visit(page, path, 404);
  });
}

// The image optimizer replaces the CSP with its own, so frame-ancestors has to be set there as well.
test('optimized images cannot be framed either', async ({ request }) => {
  const response = await request.get('/_next/image?url=%2Fshak-pixel.png&w=640&q=75');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(response.headers()['content-security-policy']).toContain('sandbox');
  expect(response.headers()['x-content-type-options']).toBe('nosniff');
});

test('files and assets carry the headers too', async ({ page, request }) => {
  await page.goto('/');
  const chunk = await page.locator('script[src^="/_next/static/"]').first().getAttribute('src');
  const paths = [
    '/robots.txt',
    '/sitemap.xml',
    '/manifest.webmanifest',
    '/llms.txt',
    '/opengraph-image',
    '/BingSiteAuth.xml',
    '/googleb3d0dbb979e52eff.html',
    '/shak-pixel.png',
    chunk!,
  ];
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expectSecurityHeaders(response);
  }
});

const REDIRECTS = [
  { path: '/discord', host: undefined, status: 307, location: 'https://discord.gg/MQ7zAJH6wt' },
  { path: '/games/cs', host: 'www.verygood.pizza', status: 308, location: 'https://verygood.pizza/games/cs' },
  { path: '/anything', host: 'discord.verygood.pizza', status: 307, location: 'https://discord.gg/MQ7zAJH6wt' },
];

// No header assertions here: `next start` drops custom headers from redirect responses, unlike Vercel's router.
for (const { path, host, status, location } of REDIRECTS) {
  test(`${host ?? 'the site'}${path} still redirects`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0, headers: host ? { host } : {} });
    expect(response.status()).toBe(status);
    expect(response.headers().location).toBe(location);
  });
}
