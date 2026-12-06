import { DEFAULT_PLAYER, THEMES, fail, pick, rand, say, type Commands, type Theme } from '../types';

const THEME_NOTES: Record<Theme, string> = {
  olive: 'the default: 2007 game client',
  ct: 'counter-terrorist blue',
  t: 'terrorist sand',
  kirby: 'pink, obviously',
  amber: 'amber terminal',
};

const EIGHT_BALL = [
  'Yes. Rush B.',
  'No. Save your money this round.',
  'Ask again after the next round.',
  'Signs point to an eco round.',
  'Definitely. Buy the AWP.',
  'Chat says no.',
  'Only if friends are in the call.',
  'The dog says yes. The dog will not leave.',
  'Outlook not so good. Like that PEAK climb.',
  'gg. Yes.',
];

const JOKES = [
  'Why did the CS player bring a ladder to de_dust2? Someone said the round was going long.',
  'I told my team I would carry. Nobody said what.',
  'My Minecraft dog has more hours on stream than my friends do.',
  'PEAK is a co-op game the way a group project is a co-op project.',
  'Golf With Your Friends: 18 holes, 0 friendships intact.',
  'I play Slay the Spire to relax. The spire has not been told.',
  'It is called an eco round because the only thing I save is face.',
];

const THROWS = ['rock', 'paper', 'scissors'] as const;
type Throw = (typeof THROWS)[number];
const BEATS: Record<Throw, Throw> = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

/** The verdict for the `reflex` reaction test. */
export function reflexVerdict(ms: number): string {
  const time = `${Math.round(ms)} ms.`;
  if (ms < 120) return `${time} Nobody is that fast. VAC is looking into it.`;
  if (ms < 220) return `${time} Clean. You win the aim duel.`;
  if (ms < 350) return `${time} Solid. Shak trades you.`;
  if (ms < 600) return `${time} You got peeked.`;
  return `${time} You were checking the scoreboard.`;
}

export const toys: Commands = {
  pizza: {
    help: 'it is in the name',
    group: 'fun',
    run: () => ({
      lines: [{ text: 'Very Good Pizza. It’s gaming. Not DiGiorno.' }, { text: 'Want a slice of something?', tone: 'dim', run: 'random' }],
      action: { type: 'fx', fx: 'pizza' },
    }),
  },
  order: {
    help: 'order a pizza',
    group: 'fun',
    usage: 'order <topping>',
    run: (_, __, raw) => ({
      lines: [
        { text: `Order received: 1 large ${raw || 'pepperoni'}.` },
        { text: 'Estimated delivery: never. This is a gaming channel.' },
        { text: 'The clips are fresh, though.', tone: 'dim', run: 'latest' },
      ],
    }),
  },
  coinflip: {
    help: 'flip a coin',
    group: 'fun',
    aliases: ['flip', 'coin'],
    run: (_, ctx) => say(rand(ctx) < 0.5 ? 'Heads. You start as Counter-Terrorists.' : 'Tails. You start as Terrorists.'),
  },
  roll: {
    help: 'roll a number',
    group: 'fun',
    usage: 'roll [max]   default 100',
    aliases: ['dice'],
    run: ([arg], ctx) => {
      if (arg !== undefined && !/^\d+$/.test(arg)) return fail('roll takes a number, e.g. "roll 6"');
      const max = Math.min(1_000_000, Math.max(2, Number(arg ?? 100)));
      return say(`${ctx.player ?? DEFAULT_PLAYER} rolls ${1 + Math.floor(rand(ctx) * max)} (1-${max})`);
    },
  },
  '8ball': {
    help: 'ask the magic 8-ball',
    group: 'fun',
    usage: '8ball <question>',
    aliases: ['eightball'],
    run: (_, ctx, raw) => (raw ? say(pick(EIGHT_BALL, ctx), 'accent') : fail('Ask it something, e.g. "8ball should I rush B?"')),
  },
  rps: {
    help: 'rock, paper, scissors against Shak',
    group: 'fun',
    usage: 'rps <rock|paper|scissors>',
    args: THROWS,
    run: ([arg], ctx) => {
      if (!THROWS.includes(arg as Throw)) return fail('Throw one: rps rock, rps paper or rps scissors');
      const you = arg as Throw;
      const shak = pick(THROWS, ctx);
      const outcome = you === shak ? 'Draw. Run it back.' : BEATS[you] === shak ? 'You win.' : 'You lose.';
      return say(`You: ${you}. Shak: ${shak}. ${outcome}`);
    },
  },
  knife: {
    help: 'knife round against Shak',
    group: 'fun',
    run: (_, ctx) => {
      const r = rand(ctx);
      if (r < 0.3) return say('You win the knife round. Pick a side.', 'accent');
      if (r < 0.9) return say('Shak wins the knife round. He picks CT.');
      return say('You both whiffed for 40 seconds. The round timed out.');
    },
  },
  reflex: {
    help: 'reaction test: how fast is your trigger finger',
    group: 'fun',
    aliases: ['aim', '1v1', 'duel'],
    run: () => ({ lines: [{ text: 'Reaction test. Wait for GO, then hit Enter (or tap Submit).' }], action: { type: 'reflex' } }),
  },
  gg: {
    help: 'good game',
    group: 'fun',
    aliases: ['ggwp', 'glhf'],
    run: (_, { player = DEFAULT_PLAYER }) => ({ lines: [{ text: `${player}: gg` }, { text: 'Shak: gg wp', tone: 'accent' }] }),
  },
  joke: { help: 'a joke, quality not guaranteed', group: 'fun', run: (_, ctx) => say(pick(JOKES, ctx)) },
  theme: {
    help: 'recolor the whole site',
    group: 'fun',
    usage: `theme <${THEMES.join('|')}>`,
    args: THEMES,
    run: ([name]) => {
      if (!name) return { lines: THEMES.map((t) => ({ text: `${t.padEnd(8)}${THEME_NOTES[t]}`, run: `theme ${t}` })) };
      if (!THEMES.includes(name as Theme)) return fail(`No theme "${name}". Try: ${THEMES.join(', ')}`);
      return { lines: [{ text: `Theme set to ${name}.` }], action: { type: 'theme', theme: name as Theme } };
    },
  },
  echo: { help: 'repeat after me', group: 'fun', usage: 'echo <text>', run: (_, __, raw) => say(raw) },
  history: {
    help: 'the commands you have run this visit',
    group: 'fun',
    run: (_, { history = [] }) =>
      history.length ? { lines: history.slice(-20).map((text) => ({ text, run: text })) } : say('Nothing yet. This is your first command.', 'dim'),
  },
};

export const toySecrets: Commands = {
  konami: {
    help: 'up up down down',
    group: 'secret',
    run: () => ({ lines: [{ text: '↑ ↑ ↓ ↓ ← → ← → B A', tone: 'accent' }, { text: '+30 lives. They do not carry over to PEAK.' }] }),
  },
  sudo: { help: 'ask nicely', group: 'secret', run: (_, { player = DEFAULT_PLAYER }) => say(`${player} is not in the sudoers file. Shak has been notified.`, 'error') },
  pineapple: {
    help: 'the forbidden topping',
    group: 'secret',
    run: () => ({ lines: [{ text: 'Vote called: pineapple on pizza.' }, { text: 'Cast your vote in Twitch chat.', tone: 'dim', run: 'connect' }] }),
  },
  rematch: {
    help: 'falco wants another go',
    group: 'secret',
    run: () => ({ lines: [{ text: 'falco requested a rematch.' }, { text: 'Vote failed. kirby is still better.', tone: 'accent', run: 'kirby' }] }),
  },
};
