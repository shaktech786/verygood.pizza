import { ABOUT } from '@/content/about';
import { CLIPS, type Clip } from '@/content/clips';
import { GAMES, type GameId } from '@/content/games';
import { LINKS } from '@/content/links';

export const SITE_URL = LINKS.site;
export const SITE_NAME = 'Very Good Pizza';
export const SITE_DESCRIPTION =
  "Shak's gaming stream: Counter-Strike 1.6, Minecraft, PEAK, Slay the Spire 2, retro games and whatever the squad is playing tonight. Live on Twitch, clips on YouTube.";

/** Games with at least one clip get their own page; a page with nothing to watch is not worth indexing. */
export const GAME_PAGES: readonly GameId[] = (Object.keys(GAMES) as GameId[]).filter((id) => CLIPS.some((c) => c.game === id));

export const gamePath = (id: GameId) => `/games/${id}`;
export const gameClips = (id: GameId) => CLIPS.filter((c) => c.game === id);

const newest = (clips: readonly Clip[]) => clips.reduce((latest, c) => (c.published > latest ? c.published : latest), '');

export interface SitemapEntry {
  url: string;
  lastModified: string;
  priority: number;
}

export function sitemapEntries(): SitemapEntry[] {
  return [
    { url: SITE_URL, lastModified: newest(CLIPS), priority: 1 },
    ...GAME_PAGES.map((id) => ({ url: `${SITE_URL}${gamePath(id)}`, lastModified: newest(gameClips(id)), priority: 0.7 })),
  ];
}

export interface JsonLdNode {
  '@type': string;
  [key: string]: unknown;
}

export interface JsonLdGraph {
  '@context': 'https://schema.org';
  '@graph': JsonLdNode[];
}

const PERSON_ID = `${SITE_URL}/#shak`;
const WEBSITE_ID = `${SITE_URL}/#website`;

const KIND_PHRASE = { short: 'A short clip', video: 'A video', stream: 'A full stream' } as const;

export function videoJsonLd(clip: Clip) {
  const game = clip.game ? GAMES[clip.game].name : undefined;
  return {
    '@type': 'VideoObject' as const,
    name: clip.title,
    description: `${KIND_PHRASE[clip.kind]}${game ? ` of ${game}` : ''} from Shak's Very Good Pizza stream on Twitch.`,
    thumbnailUrl: `https://i.ytimg.com/vi/${clip.id}/hqdefault.jpg`,
    uploadDate: `${clip.published}T00:00:00Z`,
    embedUrl: `https://www.youtube.com/embed/${clip.id}`,
    contentUrl: clip.kind === 'short' ? `https://www.youtube.com/shorts/${clip.id}` : `https://www.youtube.com/watch?v=${clip.id}`,
    creator: { '@id': PERSON_ID },
  };
}

const videoList = (name: string, clips: readonly Clip[]): JsonLdNode => ({
  '@type': 'ItemList',
  name,
  itemListElement: clips.map((clip, i) => ({ '@type': 'ListItem', position: i + 1, item: videoJsonLd(clip) })),
});

const person: JsonLdNode = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Shak',
  alternateName: ['verygoodpizza', 'Very Good Pizza'],
  description: ABOUT[0],
  url: SITE_URL,
  image: `${SITE_URL}/logo.png`,
  sameAs: [LINKS.twitch, LINKS.youtube, LINKS.tiktok, LINKS.shakbbx],
};

const website: JsonLdNode = {
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  inLanguage: 'en',
  publisher: { '@id': PERSON_ID },
};

export function homeJsonLd(): JsonLdGraph {
  // The first page of the killfeed: enough for rich results without tripling the HTML.
  return { '@context': 'https://schema.org', '@graph': [website, person, videoList('Clips from the Very Good Pizza stream', CLIPS.slice(0, 10))] };
}

export function gameJsonLd(id: GameId): JsonLdGraph {
  const game = GAMES[id];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      website,
      person,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: game.name, item: `${SITE_URL}${gamePath(id)}` },
        ],
      },
      videoList(`${game.name} clips from the Very Good Pizza stream`, gameClips(id)),
    ],
  };
}
