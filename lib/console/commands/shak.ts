import { LINKS } from '@/content/links';
import { DEFAULT_PLAYER, open, type Commands, type ConsoleResult } from '../types';

/** The kirby-vs-falco short the whole gag comes from. */
const KIRBY_VS_FALCO = '2H9MPrOoYc0';

export const falcoGag = (): ConsoleResult => ({
  lines: [{ text: 'falco connected' }],
  action: { type: 'effect', effect: 'falco', after: [{ text: 'falco was kicked (reason: kirby is better)', tone: 'accent' }] },
});

export const shak: Commands = {
  prelive: {
    help: 'the streaming tool Shak built',
    group: 'shak',
    run: () => open('Opening prelive.ai...', LINKS.prelive),
  },
  deck: {
    help: 'Prelive Deck, the soundboard Shak uses on stream',
    group: 'shak',
    aliases: ['soundboard', 'soundpad'],
    run: () => open('Opening Prelive Deck...', LINKS.preliveDeck),
  },
  music: {
    help: 'Shak also makes music',
    group: 'shak',
    aliases: ['shakbbx', 'songs'],
    run: () => open('Opening shakbbx.com: beatboxer, vocalist, producer.', LINKS.shakbbx),
  },
  beatbox: {
    help: 'drop a beat',
    group: 'shak',
    aliases: ['bbx'],
    run: () => ({
      lines: [{ text: 'boots' }],
      action: {
        type: 'script',
        steps: [
          { delay: 350, lines: [{ text: '      cats' }] },
          { delay: 700, lines: [{ text: 'boots' }] },
          { delay: 1050, lines: [{ text: '      cats' }] },
          { delay: 1400, lines: [{ text: 'boots boots' }] },
          { delay: 1750, lines: [{ text: '            cats' }] },
          {
            delay: 2400,
            lines: [
              { text: 'Shak: 2017 American Beatbox Championships, Loopstation Vice-Champion.', tone: 'accent' },
              { text: 'Hear the real thing at shakbbx.com', href: LINKS.shakbbx },
            ],
          },
        ],
      },
    }),
  },
  ted: {
    help: 'Shak’s TEDx talk on beatboxing',
    group: 'shak',
    aliases: ['tedx'],
    run: () => open('Opening "Language Arts: BeatBox 101"...', LINKS.tedTalk),
  },
  melon: {
    help: 'calm little web games Shak made',
    group: 'shak',
    aliases: ['verygoodmelon'],
    run: () => open('Opening verygoodmelon.fun...', LINKS.melon),
  },
  whoami: {
    help: 'who you are on this server',
    group: 'shak',
    run: (_, { player = DEFAULT_PLAYER, found = [] }) => ({
      lines: [
        { text: `${player}, spectator on VGP | verygoodpizza. ${found.length} commands found.` },
        ...(player === DEFAULT_PLAYER ? [{ text: 'Pick a name with: name <your name>', tone: 'dim' as const }] : []),
      ],
    }),
  },
  credits: {
    help: 'who made this',
    group: 'shak',
    run: () => ({
      lines: [
        { text: 'verygood.pizza: built by Shak.' },
        { text: 'Styled after a 2007 game client. No UI kit, a lot of olive.', tone: 'dim' },
        { text: 'It’s gaming. Not DiGiorno.', tone: 'dim' },
      ],
    }),
  },
  falco: { help: 'pick your main', group: 'shak', run: falcoGag },
  kirby: {
    help: 'pick the correct main',
    group: 'shak',
    run: () => ({
      lines: [
        { text: 'kirby connected', tone: 'accent' },
        { text: 'kirby inhaled falco.' },
        { text: 'Watch it happen: kirby vs falco', run: `play ${KIRBY_VS_FALCO}` },
        { text: 'Theme set to kirby. "theme olive" puts it back.', tone: 'dim', run: 'theme olive' },
      ],
      action: { type: 'theme', theme: 'kirby' },
    }),
  },
};
