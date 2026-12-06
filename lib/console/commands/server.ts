import { CS_SINCE, LINKS } from '@/content/links';
import { DEFAULT_PLAYER, fail, hoursSince, open, pick, rand, say, type Commands, type ConsoleResult, type Toggle } from '../types';
import { falcoGag } from './shak';

const BUY_MENU = [
  { label: 'Follow on Twitch', url: LINKS.twitch },
  { label: 'Subscribe on YouTube', url: LINKS.youtubeSubscribe },
  { label: 'Join the Discord', url: LINKS.discord },
  { label: 'Follow on TikTok', url: LINKS.tiktok },
];

const RADIO = [
  'Cover me!',
  'You take the point.',
  'Hold this position.',
  'Regroup, team.',
  'Follow me.',
  'Taking fire, need assistance!',
  'Go go go!',
  'Team, fall back!',
  'Stick together, team.',
  'Enemy spotted.',
  'Sector clear.',
  'Affirmative.',
  'Negative.',
];

const BOTS = ['[POD]Pepperoni', '[POD]Mozzarella', '[POD]Calzone', '[POD]Anchovy', '[POD]Stuffed_Crust', '[POD]Garlic_Knot'];

/** `<cvar>`, `<cvar> 0` and `<cvar> 1` for a page-wide flag. `invert` is for cvars where 0 means on. */
function toggle(flag: Toggle, arg: string | undefined, label: string, invert = false): ConsoleResult {
  if (arg !== undefined && !/^\d+$/.test(arg)) return fail(`${label} takes 0 or 1.`);
  const on = arg === undefined ? undefined : (Number(arg) > 0) !== invert;
  const state = on === undefined ? 'toggled' : on ? 'on' : 'off';
  return { lines: [{ text: `${label}: ${state}` }], action: on === undefined ? { type: 'toggle', flag } : { type: 'toggle', flag, on } };
}

const locked = (text: string): ConsoleResult => say(text, 'error');

export const server: Commands = {
  version: {
    help: 'how long Shak has been playing',
    group: 'server',
    run: (_, { now }) => say(`Counter-Strike since ${CS_SINCE} (${now.getUTCFullYear() - CS_SINCE} years)`),
  },
  uptime: {
    help: 'how long the stream has been up',
    group: 'server',
    run: (_, { status, now }) =>
      status.state === 'live'
        ? say(`Stream uptime: ${hoursSince(status.startedAt, now)}h`)
        : say(`Stream is down. Shak's Counter-Strike uptime: ${now.getUTCFullYear() - CS_SINCE} years.`),
  },
  ping: {
    help: 'check your connection to the server',
    group: 'server',
    run: (_, ctx) => say(`pong. ${5 + Math.floor(rand(ctx) * 30)} ms. LAN party quality.`),
  },
  net_graph: {
    help: 'show the fps and ping overlay',
    group: 'server',
    usage: 'net_graph [0|1]',
    args: ['0', '1'],
    aliases: ['netgraph', 'cl_showfps'],
    run: ([arg]) => toggle('netgraph', arg, 'net_graph'),
  },
  fps_max: {
    help: 'the only number that matters',
    group: 'server',
    run: () => ({ lines: [{ text: '"fps_max" is "100"' }, { text: 'Every 1.6 player knows why.', tone: 'dim' }] }),
  },
  sensitivity: {
    help: 'mouse sensitivity',
    group: 'server',
    aliases: ['sens'],
    run: () => ({ lines: [{ text: '"sensitivity" is classified.' }, { text: 'Ask in Twitch chat. Then copy it and still miss.', tone: 'dim', run: 'connect' }] }),
  },
  crosshair: {
    help: 'turn your cursor into a crosshair',
    group: 'server',
    usage: 'crosshair [0|1]',
    args: ['0', '1'],
    run: ([arg]) => toggle('crosshair', arg, 'crosshair'),
  },
  nightvision: {
    help: 'night vision goggles for the whole site',
    group: 'server',
    usage: 'nightvision [0|1]',
    args: ['0', '1'],
    aliases: ['nvg', 'nvgs'],
    run: ([arg]) => toggle('nightvision', arg, 'nightvision'),
  },
  cl_righthand: {
    help: 'switch the mascot to the other hand',
    group: 'server',
    usage: 'cl_righthand [0|1]',
    args: ['0', '1'],
    run: ([arg]) => toggle('lefty', arg, 'cl_righthand', true),
  },
  sv_gravity: {
    help: 'server gravity (default 800)',
    group: 'server',
    usage: 'sv_gravity [number]',
    run: ([arg]) => {
      if (arg === undefined) return { lines: [{ text: '"sv_gravity" is "800"' }, { text: 'Try "sv_gravity 200".', tone: 'dim', run: 'sv_gravity 200' }] };
      if (!/^\d+$/.test(arg)) return fail('sv_gravity takes a number.');
      const low = Number(arg) < 800;
      return {
        lines: [{ text: `"sv_gravity" changed to "${Number(arg)}"` }, { text: low ? 'The mascot is floating.' : 'Back on the ground.', tone: 'dim' }],
        action: { type: 'toggle', flag: 'lowgrav', on: low },
      };
    },
  },
  buy: {
    help: 'open the buy menu',
    group: 'server',
    usage: 'buy [1-4]',
    aliases: ['b', 'buymenu'],
    run: ([arg]) => {
      if (arg === undefined) {
        return {
          lines: [
            { text: 'Buy menu. You have $16000 and everything costs $0.' },
            ...BUY_MENU.map((item, i) => ({ text: `${i + 1}. ${item.label.padEnd(26, '.')} $0`, run: `buy ${i + 1}` })),
          ],
        };
      }
      const item = BUY_MENU[Number(arg) - 1];
      return item ? open(`Purchased: ${item.label}.`, item.url) : fail(`Nothing in slot ${arg}. Slots are 1 to ${BUY_MENU.length}.`);
    },
  },
  kill: {
    help: 'take the easy way out of the round',
    group: 'server',
    run: (_, { player = DEFAULT_PLAYER }) => say(`${player} died. Respawning next round.`),
  },
  say: {
    help: 'say something to the server',
    group: 'server',
    usage: 'say <message>',
    aliases: ['say_team'],
    run: (_, { player = DEFAULT_PLAYER }, raw) => {
      if (!raw) return fail('Say what? e.g. "say gg"');
      return { lines: [{ text: `${player}: ${raw}` }, { text: 'Only you can see this. Real chat is on Twitch.', tone: 'dim', run: 'connect' }] };
    },
  },
  name: {
    help: 'set your name on this server',
    group: 'server',
    usage: 'name <your name>',
    aliases: ['nick'],
    run: (_, { player = DEFAULT_PLAYER }, raw) => {
      if (!raw) return { lines: [{ text: `"name" is "${player}"` }, { text: 'Change it with: name <your name>', tone: 'dim' }] };
      const name = raw.slice(0, 20).trim();
      return { lines: [{ text: `${player} changed name to ${name}` }], action: { type: 'name', name } };
    },
  },
  rcon: {
    help: 'remote admin access',
    group: 'server',
    aliases: ['rcon_password'],
    run: () => locked('Bad rcon_password. Only Shak admins this server.'),
  },
  kick: {
    help: 'vote to kick a player',
    group: 'server',
    usage: 'kick <name>',
    aliases: ['votekick', 'ban'],
    run: ([who], _, raw) => {
      if (!who) return fail('Kick who? e.g. "kick falco"');
      if (who === 'falco') return falcoGag();
      if (who === 'shak' || who === 'verygoodpizza') return locked('You cannot kick the server host.');
      if (who === 'kirby') return locked('Vote failed. Kirby stays.');
      return say(`${raw} is not on this server.`);
    },
  },
  retry: {
    help: 'reconnect and refresh the live status',
    group: 'server',
    aliases: ['reconnect', 'refresh'],
    run: () => ({ lines: [{ text: 'Retrying connection...' }], action: { type: 'reload' } }),
  },
  timeleft: {
    help: 'time left on the current map',
    group: 'server',
    run: (_, { status, now }) =>
      status.state === 'live'
        ? say(`Stream uptime: ${hoursSince(status.startedAt, now)}h. No timelimit: it ends when Shak does.`)
        : { lines: [{ text: 'No map loaded.' }, { text: 'Watch a clip instead.', tone: 'dim', run: 'random' }] },
  },
  users: {
    help: 'who is on the server',
    group: 'server',
    aliases: ['listplayers', 'players'],
    run: (_, { status, player = DEFAULT_PLAYER }) => {
      if (status.state === 'live') return { lines: [{ text: `${status.viewers} watching on Twitch right now.` }, { text: 'Join them.', tone: 'accent', run: 'connect' }] };
      return { lines: [{ text: `0 players on the stream. 1 in this console: ${player}.` }] };
    },
  },
  bot_add: {
    help: 'add a bot to keep you company',
    group: 'server',
    aliases: ['bot_add_ct', 'bot_add_t'],
    run: (_, ctx) => say(`${pick(BOTS, ctx)} has joined the game`),
  },
  radio: {
    help: 'radio commands',
    group: 'server',
    aliases: ['radio1', 'radio2', 'radio3'],
    run: (_, ctx) => say(`(RADIO): ${pick(RADIO, ctx)}`, 'accent'),
  },
  record: {
    help: 'record a demo',
    group: 'server',
    aliases: ['demo'],
    run: () => ({
      lines: [{ text: 'recording to vgp.dem...' }, { text: 'The good rounds end up on YouTube. Here is the newest one.', tone: 'dim', run: 'latest' }],
    }),
  },
  flashbang: {
    help: 'throw a flashbang at your own screen',
    group: 'server',
    aliases: ['flash'],
    run: () => ({ lines: [{ text: 'Fire in the hole!' }], action: { type: 'fx', fx: 'flash' } }),
  },
  smoke: {
    help: 'pop a smoke grenade',
    group: 'server',
    aliases: ['smokegrenade'],
    run: () => ({ lines: [{ text: 'Smoke out.' }], action: { type: 'fx', fx: 'smoke' } }),
  },
  hegrenade: {
    help: 'throw an HE grenade',
    group: 'server',
    aliases: ['he', 'nade', 'grenade'],
    run: () => ({ lines: [{ text: 'Fire in the hole!' }], action: { type: 'fx', fx: 'shake' } }),
  },
  plant: {
    help: 'plant the bomb',
    group: 'server',
    aliases: ['c4', 'bomb'],
    run: () => ({
      lines: [{ text: 'The bomb has been planted.', tone: 'accent' }, { text: 'Type "defuse" before it goes off.', tone: 'dim', run: 'defuse' }],
      action: {
        type: 'script',
        cancelable: true,
        steps: [
          { delay: 1500, lines: [{ text: 'beep' }] },
          { delay: 3000, lines: [{ text: 'beep' }] },
          { delay: 4200, lines: [{ text: 'beep beep' }] },
          { delay: 5200, lines: [{ text: 'beepbeepbeepbeep' }] },
          { delay: 6000, lines: [{ text: 'Terrorists win.', tone: 'error' }], fx: 'shake' },
        ],
      },
    }),
  },
  defuse: {
    help: 'defuse the bomb',
    group: 'server',
    run: () => ({
      lines: [],
      action: {
        type: 'defuse',
        defused: [{ text: 'The bomb has been defused. Counter-Terrorists win.', tone: 'accent' }],
        idle: [{ text: 'There is no bomb. Type "plant" first.', tone: 'dim', run: 'plant' }],
      },
    }),
  },
};

export const serverSecrets: Commands = {
  sv_cheats: { help: 'nice try', group: 'secret', run: () => locked('sv_cheats is locked on this server. Shak plays clean.') },
  noclip: { help: 'walk through walls', group: 'secret', run: () => locked('noclip needs sv_cheats 1, and sv_cheats is locked.') },
  god: {
    help: 'god mode',
    group: 'secret',
    run: () => ({ lines: [{ text: 'godmode OFF', tone: 'error' }, { text: 'Shak takes fall damage like everyone else.', tone: 'dim', run: 'falls' }] }),
  },
  impulse: { help: 'impulse 101', group: 'secret', run: () => locked('impulse 101: all weapons and $16000 denied. Cheats are off.') },
  unbindall: { help: 'the oldest trick on the server', group: 'secret', run: () => say('Everyone gets talked into typing this once. Your keys are safe here.') },
};
