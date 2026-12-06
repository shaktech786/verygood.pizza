import { ABOUT } from '@/content/about';
import { LINKS } from '@/content/links';
import { SECTIONS, fail, hoursSince, open, pick, say, type Commands, type ConsoleLine, type SectionId } from '../types';

const SECTION_IDS = Object.keys(SECTIONS) as SectionId[];

const TIPS = [
  'Every line in the killfeed is a video. Tap one and it plays on the page.',
  'Tap any highlighted line in this console to run it. No typing needed.',
  'Press Tab to finish a command you have started typing.',
  'Arrow up brings back your last command.',
  '"random" plays a clip without making you choose.',
  '"filter peak" narrows the killfeed to one game. "filter all" brings everything back.',
  'There are secret commands that "help" never lists. "progress" counts the ones you have found.',
  'On a keyboard, the ~ key opens and closes this console from anywhere on the page.',
  '"theme kirby" exists. So does "theme ct".',
];

const KEYS: [string, string][] = [
  ['~ or `', 'open and close the console'],
  ['Enter', 'run the command'],
  ['Tab', 'finish the command you are typing'],
  ['Up / Down', 'walk through commands you already ran'],
  ['Esc', 'close the console'],
];

export const site: Commands = {
  status: {
    help: 'is Shak live right now',
    group: 'start',
    run: (_, { status, now }) => {
      const lines: ConsoleLine[] = [{ text: 'hostname: VGP | verygoodpizza' }];
      if (status.state === 'live') {
        lines.push(
          { text: `map     : ${status.game}` },
          { text: `players : ${status.viewers}` },
          { text: `uptime  : ${hoursSince(status.startedAt, now)}h` },
          { text: `title   : ${status.title}`, tone: 'dim' },
          { text: 'Shak is live. Tap here or type "connect" to join.', tone: 'accent', run: 'connect' },
        );
      } else if (status.state === 'offline') {
        lines.push({ text: 'server is offline' });
        if (status.lastBroadcast) {
          lines.push({
            text: `last game ${hoursSince(status.lastBroadcast.endedAt, now)}h ago: ${status.lastBroadcast.title}`,
            tone: 'dim',
            href: status.lastBroadcast.url,
          });
        }
        lines.push({ text: 'Watch a clip while you wait.', tone: 'accent', run: 'random' });
      } else {
        lines.push({ text: 'server status unavailable — "connect" still works', tone: 'dim', run: 'connect' });
      }
      return { lines };
    },
  },
  connect: {
    help: 'join the stream on Twitch',
    group: 'start',
    aliases: ['twitch', 'join', 'watch'],
    run: () => open('Connecting to twitch.tv/verygoodpizza...', LINKS.twitch),
  },
  discord: {
    help: 'join the Discord',
    group: 'start',
    run: () => open('Opening Discord invite...', LINKS.discord),
  },
  tour: {
    help: 'a one-minute walk through the site',
    group: 'start',
    aliases: ['tutorial', 'guide'],
    run: () => ({
      lines: [
        { text: 'The site in five stops. Tap a stop to jump there.' },
        { text: '1. Live status: the panel up top says if Shak is streaming right now.', run: 'goto live' },
        { text: '2. Games: everything Shak plays, with a link to each game’s clips.', run: 'goto games' },
        { text: '3. Killfeed: every line is a clip. Tap it and it plays on the page.', run: 'goto clips' },
        { text: '4. Prelive: the streaming tools Shak built.', run: 'goto prelive' },
        { text: '5. About: who Shak is.', run: 'goto about' },
        { text: 'This console can do all of that too. "menu" has the short list.', tone: 'dim', run: 'menu' },
      ],
    }),
  },
  about: {
    help: 'who Shak is, in two lines',
    group: 'start',
    run: () => ({
      lines: [
        { text: 'Shak: streamer, Counter-Strike 1.6 lifer, beatboxer, and the dev behind Prelive.' },
        { text: 'Live on Twitch, clips on YouTube, music at shakbbx.com.', tone: 'dim' },
        { text: 'Read the full message of the day.', run: 'motd' },
      ],
    }),
  },
  motd: {
    help: 'message of the day',
    group: 'start',
    run: () => ({ lines: ABOUT.map((text) => ({ text })) }),
  },
  links: {
    help: 'everywhere Shak is online',
    group: 'start',
    aliases: ['socials', 'social'],
    run: () => ({
      lines: [
        { text: 'Twitch    live streams', href: LINKS.twitch },
        { text: 'YouTube   clips and videos', href: LINKS.youtube },
        { text: 'TikTok    short clips', href: LINKS.tiktok },
        { text: 'Discord   hang out between streams', href: LINKS.discord },
        { text: 'Prelive   streaming tools Shak built', href: LINKS.prelive },
        { text: 'Music     shakbbx.com', href: LINKS.shakbbx },
      ],
    }),
  },
  goto: {
    help: 'jump to a part of the page',
    group: 'start',
    usage: `goto <${SECTION_IDS.join('|')}>`,
    args: SECTION_IDS,
    aliases: ['cd', 'jump'],
    run: ([section]) => {
      if (!section) {
        return {
          lines: [{ text: 'Where to?' }, ...SECTION_IDS.map((id) => ({ text: `${id.padEnd(9)}${SECTIONS[id]}`, run: `goto ${id}` }))],
        };
      }
      if (!SECTION_IDS.includes(section as SectionId)) return fail(`No section "${section}". Try: ${SECTION_IDS.join(', ')}`);
      return { lines: [{ text: `Jumping to ${section}...` }], action: { type: 'goto', section: section as SectionId } };
    },
  },
  top: {
    help: 'back to the top of the page',
    group: 'start',
    aliases: ['home'],
    run: () => ({ lines: [{ text: 'Back to the top.' }], action: { type: 'goto', section: 'top' } }),
  },
  share: {
    help: 'copy the link to this site',
    group: 'start',
    run: () => ({ lines: [{ text: `Copied ${LINKS.site}. Paste it to a friend.` }], action: { type: 'copy', text: LINKS.site } }),
  },
  tip: {
    help: 'one thing you might not know about this site',
    group: 'start',
    aliases: ['hint'],
    run: (_, ctx) => say(pick(TIPS, ctx)),
  },
  schedule: {
    help: 'when Shak streams',
    group: 'start',
    aliases: ['when'],
    run: (_, { status, now }) => {
      const lines: ConsoleLine[] = [];
      if (status.state === 'live') lines.push({ text: 'Right now. Shak is live.', tone: 'accent', run: 'connect' });
      lines.push({ text: 'No fixed schedule. Usually late at night.' });
      if (status.state === 'offline' && status.lastBroadcast) {
        lines.push({ text: `Last stream ended ${hoursSince(status.lastBroadcast.endedAt, now)}h ago.`, tone: 'dim' });
      }
      lines.push({ text: 'Follow on Twitch to get a ping when he goes live.', href: LINKS.twitch });
      return { lines };
    },
  },
  bind: {
    help: 'keyboard shortcuts for this console',
    group: 'start',
    aliases: ['keys', 'binds', 'shortcuts'],
    run: () => ({ lines: KEYS.map(([key, what]) => ({ text: `${key.padEnd(12)}${what}` })) }),
  },
  clear: { help: 'clear the console', group: 'start', aliases: ['cls'], run: () => ({ lines: [], action: { type: 'clear' } }) },
  quit: {
    help: 'close the console',
    group: 'start',
    aliases: ['exit', 'disconnect', 'close'],
    run: () => ({ lines: [], action: { type: 'close' } }),
  },
};
