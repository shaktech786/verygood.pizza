import { describe, expect, it } from 'vitest';
import { CLIPS } from '@/content/clips';
import { GAMES } from '@/content/games';
import { REPOSTED_IDS } from '@/content/reposted';
import { GAME_PAGES, SITE_URL, gameJsonLd, gamePath, homeJsonLd, sitemapEntries, videoJsonLd } from '@/lib/seo';

describe('game pages', () => {
  it('exist for every game with clips and for no game without', () => {
    expect(GAME_PAGES).toContain('peak');
    expect(GAME_PAGES).toContain('cs');
    expect(GAME_PAGES).not.toContain('gta6');
    expect(GAME_PAGES).not.toContain('hitandrun');
    for (const id of GAME_PAGES) expect(CLIPS.some((c) => c.game === id), id).toBe(true);
  });
});

describe('sitemap', () => {
  const entries = sitemapEntries();

  it('lists the home page and every game page with absolute URLs', () => {
    const urls = entries.map((e) => e.url);
    expect(urls).toContain(SITE_URL);
    for (const id of GAME_PAGES) expect(urls).toContain(`${SITE_URL}${gamePath(id)}`);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('dates each page by its newest clip, so lastmod moves when content does', () => {
    const newest = [...CLIPS].sort((a, b) => b.published.localeCompare(a.published))[0].published;
    expect(entries.find((e) => e.url === SITE_URL)?.lastModified).toBe(newest);
    const peak = CLIPS.filter((c) => c.game === 'peak').sort((a, b) => b.published.localeCompare(a.published))[0].published;
    expect(entries.find((e) => e.url.endsWith('/games/peak'))?.lastModified).toBe(peak);
  });
});

describe('structured data', () => {
  it('describes a clip as a VideoObject with everything Google requires', () => {
    const short = CLIPS.find((c) => c.kind === 'short')!;
    const data = videoJsonLd(short);
    expect(data['@type']).toBe('VideoObject');
    expect(data.name).toBe(short.title);
    expect(data.description.length).toBeGreaterThan(20);
    expect(data.thumbnailUrl).toContain(short.id);
    expect(data.uploadDate).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(data.embedUrl).toBe(`https://www.youtube.com/embed/${short.id}`);
    expect(data.contentUrl).toBe(`https://www.youtube.com/shorts/${short.id}`);
  });

  it('home page graph names the site, the streamer and his channels', () => {
    const graph = homeJsonLd()['@graph'];
    const types = graph.map((node) => node['@type']);
    expect(types).toEqual(expect.arrayContaining(['WebSite', 'Person', 'ItemList']));
    const person = graph.find((node) => node['@type'] === 'Person')!;
    expect(person.sameAs).toEqual(
      expect.arrayContaining(['https://www.twitch.tv/verygoodpizza', 'https://www.youtube.com/@verygoodpizzaofficial', 'https://shakbbx.com']),
    );
  });

  it('never puts a reposted video in structured data', () => {
    const json = JSON.stringify([homeJsonLd(), ...GAME_PAGES.map(gameJsonLd)]);
    for (const id of REPOSTED_IDS) expect(json).not.toContain(id);
  });

  it('game page graph lists only that game’s videos, with a breadcrumb home', () => {
    const graph = gameJsonLd('golf')['@graph'];
    const list = graph.find((node) => node['@type'] === 'ItemList')!;
    expect(list.itemListElement).toHaveLength(CLIPS.filter((c) => c.game === 'golf').length);
    expect(list.name).toContain(GAMES.golf.name);
    expect(graph.some((node) => node['@type'] === 'BreadcrumbList')).toBe(true);
  });
});
