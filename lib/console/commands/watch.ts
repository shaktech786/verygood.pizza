import { CLIPS, type Clip, type ClipKind } from '@/content/clips';
import { GAMES, LIBRARY, type GameId } from '@/content/games';
import { CS_SINCE, LINKS } from '@/content/links';
import { fail, open, pick, type Commands, type ConsoleLine, type ConsoleResult } from '../types';

export const GAME_IDS = Object.keys(GAMES) as GameId[];
const isGame = (value: string | undefined): value is GameId => !!value && GAME_IDS.includes(value as GameId);

const KIND_LABEL: Record<ClipKind, string> = { short: 'short', video: 'video', stream: 'full stream' };

/** One clip as a console line. The number is its place in the full list, so `play 7` always means the same clip. */
export function clipLine(clip: Clip): ConsoleLine {
  const n = String(CLIPS.indexOf(clip) + 1).padStart(2);
  return { text: `${n}. [${clip.game ? GAMES[clip.game].tag : '--'}] ${clip.title}`, run: `play ${clip.id}` };
}

function clipList(clips: readonly Clip[], empty: string): ConsoleResult {
  if (!clips.length) return { lines: [{ text: empty, tone: 'dim' }] };
  return { lines: [...clips.map(clipLine), { text: 'Tap a clip to play it on the page.', tone: 'dim' }] };
}

const play = (clip: Clip): ConsoleResult => ({
  lines: [{ text: `Playing: ${clip.title}` }, { text: `${clip.game ? GAMES[clip.game].name : 'Clip'} · ${KIND_LABEL[clip.kind]}`, tone: 'dim' }],
  action: { type: 'play', clip: clip.id },
});

const unknownGame = (game: string) => fail(`Unknown game "${game}". Try: ${GAME_IDS.join(', ')}`);

const titled = (pattern: RegExp, game?: GameId) => CLIPS.filter((c) => (!game || c.game === game) && pattern.test(c.title));

const byKind = (kind: ClipKind) => CLIPS.filter((c) => c.kind === kind);

/** One command per game: its note, a few clips, and a way to see the rest. */
function gameCommand(id: GameId): Commands[string] {
  const game = GAMES[id];
  return {
    help: `${game.name}: notes and clips`,
    group: 'games',
    run: () => {
      const clips = CLIPS.filter((c) => c.game === id);
      const lines: ConsoleLine[] = [{ text: `${game.name} · ${game.genre}`, tone: 'accent' }];
      if (game.note) lines.push({ text: game.note });
      if (clips.length) {
        lines.push(...clips.slice(0, 5).map(clipLine));
        lines.push({ text: `Show all ${clips.length} in the killfeed.`, tone: 'dim', run: `filter ${id}` });
      } else if (game.upcoming) {
        lines.push({ text: 'Not on PC yet, so no clips yet.', tone: 'dim' });
      } else {
        lines.push({ text: 'No clips yet. Catch it live on Twitch.', tone: 'dim', run: 'connect' });
      }
      return { lines };
    },
  };
}

export const watch: Commands = {
  clips: {
    help: 'list clips, or the clips of one game',
    group: 'watch',
    usage: `clips [${GAME_IDS.join('|')}]`,
    args: GAME_IDS,
    run: ([game]) => {
      if (game && !isGame(game)) return unknownGame(game);
      return clipList(CLIPS.filter((c) => !game || c.game === game).slice(0, game ? undefined : 8), 'No clips for that game yet.');
    },
  },
  play: {
    help: 'play a clip right here on the page',
    group: 'watch',
    usage: 'play [number|game]   e.g. "play 3" or "play peak"',
    args: GAME_IDS,
    aliases: ['clip'],
    run: ([arg], _, raw) => {
      if (!arg) return play(CLIPS[0]);
      const byId = CLIPS.find((c) => c.id === raw);
      if (byId) return play(byId);
      if (/^\d+$/.test(arg)) {
        const clip = CLIPS[Number(arg) - 1];
        return clip ? play(clip) : fail(`There are ${CLIPS.length} clips. Pick a number from 1 to ${CLIPS.length}.`);
      }
      if (isGame(arg)) {
        const clip = CLIPS.find((c) => c.game === arg);
        return clip ? play(clip) : fail(`No ${GAMES[arg].name} clips yet.`);
      }
      return fail(`Can't find "${raw}". Try "clips" for the list, or "play peak".`);
    },
  },
  random: {
    help: 'play a random clip',
    group: 'watch',
    usage: `random [${GAME_IDS.join('|')}]`,
    args: GAME_IDS,
    aliases: ['slice', 'surprise', 'playdemo'],
    run: ([game], ctx) => {
      if (game && !isGame(game)) return unknownGame(game);
      const pool = CLIPS.filter((c) => !game || c.game === game);
      return pool.length ? play(pick(pool, ctx)) : fail(`No ${GAMES[game as GameId].name} clips yet.`);
    },
  },
  latest: {
    help: 'play the newest upload',
    group: 'watch',
    aliases: ['newest', 'new'],
    run: () => play([...CLIPS].sort((a, b) => b.published.localeCompare(a.published))[0]),
  },
  shorts: { help: 'the short clips', group: 'watch', run: () => clipList(byKind('short').slice(0, 12), 'No shorts yet.') },
  uploads: { help: 'the longer edited videos', group: 'watch', run: () => clipList(byKind('video'), 'No videos yet.') },
  streams: { help: 'full streams saved to YouTube', group: 'watch', run: () => clipList(byKind('stream'), 'No full streams yet.') },
  search: {
    help: 'search clip titles',
    group: 'watch',
    usage: 'search <words>   e.g. "search dog"',
    aliases: ['grep'],
    run: (_, __, raw) => {
      if (!raw) return fail('Search for what? e.g. "search dog"');
      const needle = raw.toLowerCase();
      return clipList(CLIPS.filter((c) => c.title.toLowerCase().includes(needle)), `No clips match "${raw}". "clips" lists them all.`);
    },
  },
  aces: {
    help: 'Counter-Strike multi-kills',
    group: 'watch',
    run: () => clipList(titled(/ace|\dk\b|kill|sniper/i, 'cs'), 'No aces yet.'),
  },
  falls: {
    help: 'PEAK climbs that ended badly',
    group: 'watch',
    run: () => clipList(titled(/fall|fell|death|wrath|pissed/i, 'peak'), 'Nobody has fallen yet.'),
  },
  dog: {
    help: 'the Minecraft dog that would not leave',
    group: 'watch',
    run: () => clipList(titled(/dog|pets|animal/i, 'minecraft'), 'The dog left.'),
  },
  nt: {
    help: '"nice try": the consolation clips',
    group: 'watch',
    run: () => clipList(titled(/\bnt\b/i), 'Everyone made their shots.'),
  },
  stats: {
    help: 'the clip library in numbers',
    group: 'watch',
    run: (_, { now }) => {
      const counts = GAME_IDS.map((id) => ({ id, count: CLIPS.filter((c) => c.game === id).length }))
        .filter((g) => g.count > 0)
        .sort((a, b) => b.count - a.count);
      return {
        lines: [
          { text: `${CLIPS.length} clips: ${byKind('short').length} shorts, ${byKind('video').length} videos, ${byKind('stream').length} full streams` },
          ...counts.map(({ id, count }) => ({ text: `${GAMES[id].name.padEnd(26)}${count}`, run: `filter ${id}` })),
          { text: `Counter-Strike since ${CS_SINCE}: ${now.getUTCFullYear() - CS_SINCE} years and counting.`, tone: 'dim' as const },
        ],
      };
    },
  },
  killfeed: {
    help: 'jump to the clips on the page',
    group: 'watch',
    aliases: ['feed', 'reels'],
    run: () => ({ lines: [{ text: 'Jumping to the killfeed. Every line is a clip: tap one to play it.' }], action: { type: 'goto', section: 'clips' } }),
  },
  filter: {
    help: 'show one game in the killfeed',
    group: 'watch',
    usage: `filter <all|${GAME_IDS.join('|')}>`,
    args: ['all', ...GAME_IDS],
    aliases: ['changelevel', 'map'],
    run: ([game]) => {
      if (game === 'all') return { lines: [{ text: 'Killfeed: showing every game.' }], action: { type: 'filter', game: 'all' } };
      if (!isGame(game)) return game ? unknownGame(game) : fail(`Filter by what? Try: all, ${GAME_IDS.join(', ')}`);
      return { lines: [{ text: `Killfeed: showing ${GAMES[game].name}.` }], action: { type: 'filter', game } };
    },
  },
  videos: {
    help: 'open the YouTube channel',
    group: 'watch',
    aliases: ['youtube', 'yt'],
    run: () => open('Opening YouTube...', LINKS.youtube),
  },
  subscribe: {
    help: 'subscribe on YouTube for new clips',
    group: 'watch',
    aliases: ['sub'],
    run: () => open('Opening the YouTube subscribe page...', LINKS.youtubeSubscribe),
  },
  tiktok: { help: 'short clips on TikTok', group: 'watch', run: () => open('Opening TikTok...', LINKS.tiktok) },
  vods: { help: 'past streams on Twitch', group: 'watch', run: () => open('Opening past broadcasts on Twitch...', LINKS.twitchVideos) },
  follow: {
    help: 'follow on Twitch to get pinged when Shak goes live',
    group: 'watch',
    run: () => open('Opening Twitch. Hit Follow to get the go-live ping.', LINKS.twitch),
  },
  last: {
    help: 'watch the most recent stream',
    group: 'watch',
    run: (_, { status }) => {
      if (status.state === 'live') return open('Shak is live right now. Connecting...', LINKS.twitch);
      if (status.state === 'offline' && status.lastBroadcast) return open(`Opening the last stream: ${status.lastBroadcast.title}`, status.lastBroadcast.url);
      return open('Opening past broadcasts on Twitch...', LINKS.twitchVideos);
    },
  },
};

export const games: Commands = {
  games: {
    help: 'what Shak plays',
    group: 'games',
    run: () => ({
      lines: LIBRARY.map((g) => ({ text: `${GAMES[g].name.padEnd(26)}${GAMES[g].genre}`, tone: GAMES[g].upcoming ? ('dim' as const) : undefined, run: g })),
    }),
  },
  ...Object.fromEntries(GAME_IDS.map((id) => [id, gameCommand(id)])),
  maps: {
    help: 'every game with clips, as a map list',
    group: 'games',
    run: () => ({
      lines: GAME_IDS.map((id) => ({ id, count: CLIPS.filter((c) => c.game === id).length }))
        .filter((g) => g.count > 0)
        .map(({ id, count }) => ({ text: `${id.padEnd(11)}${GAMES[id].name} (${count})`, run: `filter ${id}` })),
    }),
  },
  nextmap: {
    help: 'the next game on the list',
    group: 'games',
    run: () => {
      const next = GAME_IDS.find((id) => GAMES[id].upcoming);
      if (!next) return { lines: [{ text: 'nextmap: whatever chat votes for.' }] };
      return { lines: [{ text: `nextmap: ${GAMES[next].name}` }, { text: GAMES[next].note ?? 'Coming up.', tone: 'dim' }] };
    },
  },
};
