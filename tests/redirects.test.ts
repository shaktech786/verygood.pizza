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

  it('sends /discord to the same invite as the subdomain', async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects.find((r) => r.source === '/discord')?.destination).toBe(
      'https://discord.gg/MQ7zAJH6wt',
    );
  });
});
