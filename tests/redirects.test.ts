import { describe, expect, it } from 'vitest';
import nextConfig from '../next.config';

describe('redirects', () => {
  it('sends every path on discord.verygood.pizza to the permanent Discord invite', async () => {
    const redirects = await nextConfig.redirects!();
    const subdomain = redirects.find((r) =>
      r.has?.some((h) => h.type === 'host' && h.value === 'discord.verygood.pizza'),
    );
    expect(subdomain).toMatchObject({
      source: '/:path*',
      destination: 'https://discord.gg/MQ7zAJH6wt',
    });
  });

  it('sends www to the same path on the apex domain for good', async () => {
    const redirects = await nextConfig.redirects!();
    const www = redirects.find((r) => r.has?.some((h) => h.type === 'host' && h.value === 'www.verygood.pizza'));
    expect(www).toMatchObject({ source: '/:path*', destination: 'https://verygood.pizza/:path*', permanent: true });
  });

  it('sends /discord to the same invite as the subdomain', async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects.find((r) => r.source === '/discord')?.destination).toBe(
      'https://discord.gg/MQ7zAJH6wt',
    );
  });
});
