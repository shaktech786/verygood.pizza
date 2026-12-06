import { describe, expect, it } from 'vitest';
import { CLIPS } from '@/content/clips';
import { GAMES, type GameId } from '@/content/games';
import {
  COMMAND_NAMES,
  GROUPS,
  STARTERS,
  complete,
  describeCommand,
  reflexVerdict,
  resolve,
  runCommand,
  type ConsoleContext,
} from '@/lib/console';

const now = new Date('2026-11-22T03:00:00Z');
const live: ConsoleContext = {
  status: { state: 'live', title: 'one bad round and we switch games', game: 'Counter-Strike', viewers: 12, startedAt: '2026-11-22T01:00:00Z' },
  now,
};
const offline: ConsoleContext = { status: { state: 'offline' }, now };
const withVod: ConsoleContext = {
  status: { state: 'offline', lastBroadcast: { title: 'late spire', url: 'https://www.twitch.tv/videos/1', endedAt: '2026-11-21T03:00:00Z' } },
  now,
};

const text = (ctx: ConsoleContext, input: string) => runCommand(input, ctx).lines.map((l) => l.text).join('\n');

/** The 13 commands the console shipped with before the expansion. */
const ORIGINAL = ['help', 'status', 'connect', 'games', 'clips', 'videos', 'prelive', 'discord', 'version', 'sv_cheats', 'falco', 'clear', 'quit'];

describe('command registry', () => {
  it('keeps the original 13 commands and adds 100 more', () => {
    for (const name of ORIGINAL) expect(COMMAND_NAMES).toContain(name);
    expect(COMMAND_NAMES.length).toBe(ORIGINAL.length + 100);
    expect(new Set(COMMAND_NAMES).size).toBe(COMMAND_NAMES.length);
  });

  it('gives every command help text and a known group', () => {
    const groups = GROUPS.map((g) => g.id);
    for (const name of COMMAND_NAMES) {
      const info = describeCommand(name);
      expect(info, name).not.toBeNull();
      expect(info!.help.length, name).toBeGreaterThan(3);
      expect(groups, name).toContain(info!.group);
    }
  });

  it('runs every command with no arguments, live and offline, without throwing', () => {
    for (const ctx of [live, offline, withVod]) {
      for (const name of COMMAND_NAMES) {
        const result = runCommand(name, ctx);
        expect(result.lines.length > 0 || result.action !== undefined, name).toBe(true);
        for (const line of result.lines) expect(line.text, name).not.toContain('undefined');
      }
    }
  });

  it('only suggests follow-up commands that exist', () => {
    for (const ctx of [live, offline]) {
      for (const name of COMMAND_NAMES) {
        for (const line of runCommand(name, ctx).lines) {
          if (line.run) expect(resolve(line.run.split(' ')[0]), `${name} -> ${line.run}`).not.toBeNull();
        }
      }
    }
    for (const starter of STARTERS) expect(resolve(starter)).not.toBeNull();
  });

  it('resolves aliases to their command', () => {
    expect(resolve('exit')).toBe('quit');
    expect(resolve('cls')).toBe('clear');
    expect(resolve('youtube')).toBe('videos');
    expect(resolve('soundboard')).toBe('deck');
    expect(resolve('nope-not-real')).toBeNull();
  });
});

describe('help', () => {
  it('opens with the groups and a few starters instead of a wall of 113 lines', () => {
    const result = runCommand('help', offline);
    const out = result.lines.map((l) => l.text).join('\n');
    for (const group of GROUPS.filter((g) => g.id !== 'secret')) expect(out).toContain(group.id);
    expect(result.lines.length).toBeLessThan(30);
    expect(result.lines.some((l) => l.run === 'menu')).toBe(true);
  });

  it('help all lists every visible command and no secret ones', () => {
    const out = text(offline, 'help all');
    for (const cmd of ['status', 'connect', 'games', 'clips', 'videos', 'prelive', 'discord', 'clear', 'play', 'random']) expect(out).toContain(cmd);
    expect(out).not.toContain('konami');
  });

  it('help <group> lists that group, each line runnable', () => {
    const result = runCommand('help watch', offline);
    expect(result.lines.some((l) => l.run === 'random')).toBe(true);
    expect(result.lines.some((l) => l.run === 'ping')).toBe(false);
  });

  it('help <command> explains one command, through an alias too', () => {
    expect(text(offline, 'help play')).toContain('play');
    expect(text(offline, 'help exit')).toContain('quit');
  });

  it('find searches command names and descriptions', () => {
    const result = runCommand('find twitch', offline);
    expect(result.lines.some((l) => l.run === 'connect')).toBe(true);
    expect(text(offline, 'find zzzz')).toContain('No commands match');
  });

  it('menu is numbered, and typing the number runs that entry', () => {
    const menu = runCommand('menu', offline);
    const first = menu.lines.find((l) => l.text.trimStart().startsWith('1'));
    expect(first?.run).toBeDefined();
    expect(runCommand('1', offline)).toEqual(runCommand(first!.run!, offline));
  });
});

describe('the original commands', () => {
  it('prints a CS-style status block when live', () => {
    const out = text(live, 'status');
    expect(out).toContain('hostname: VGP | verygoodpizza');
    expect(out).toContain('map     : Counter-Strike');
    expect(out).toContain('players : 12');
  });

  it('says the server is empty when offline', () => {
    expect(text(offline, 'status')).toContain('offline');
  });

  it('connect opens Twitch', () => {
    expect(runCommand('connect', offline).action).toEqual({ type: 'open', url: 'https://www.twitch.tv/verygoodpizza' });
  });

  it('clips <game> lists only that game, and each line plays its clip on the site', () => {
    const result = runCommand('clips cs', offline);
    const out = result.lines.map((l) => l.text).join('\n');
    expect(out).toContain('6 kill streak');
    expect(out).not.toContain('peak with me');
    expect(result.lines.find((l) => l.text.includes('6 kill streak'))?.run).toBe('play 7vAqnQFewf8');
  });

  it('games lists every game with its genre', () => {
    const out = text(offline, 'games');
    expect(out).toContain('Slay the Spire 2');
    expect(out).toContain('Deckbuilder');
  });

  it('prelive opens prelive.ai', () => {
    expect(runCommand('prelive', offline).action).toEqual({ type: 'open', url: 'https://prelive.ai' });
  });

  it('clips with an unknown game lists valid games', () => {
    const out = text(offline, 'clips fortnite');
    expect(out).toContain('Unknown game "fortnite"');
    expect(out).toContain('peak');
  });

  it('is case- and whitespace-insensitive', () => {
    expect(runCommand('  CONNECT ', offline).action).toEqual({ type: 'open', url: 'https://www.twitch.tv/verygoodpizza' });
  });

  it('clear returns a clear action', () => {
    expect(runCommand('clear', offline).action).toEqual({ type: 'clear' });
  });

  it('falco plays the falco gag and ends on the verdict', () => {
    const result = runCommand('falco', offline);
    expect(result.action?.type).toBe('effect');
    if (result.action?.type !== 'effect') return;
    expect(result.action.effect).toBe('falco');
    expect(result.action.after.map((l) => l.text).join('\n')).toContain('kirby is better');
  });

  it('empty input does nothing', () => {
    expect(runCommand('   ', offline)).toEqual({ lines: [] });
  });
});

describe('unknown commands', () => {
  it('reports them like the real console', () => {
    expect(text(offline, 'frobnicate')).toContain('Unknown command: frobnicate');
  });

  it('suggests the closest command for a typo', () => {
    const result = runCommand('conect', offline);
    expect(result.lines.some((l) => l.run === 'connect')).toBe(true);
  });

  it('always points lost visitors at the menu', () => {
    expect(runCommand('frobnicate', offline).lines.some((l) => l.run === 'menu')).toBe(true);
  });
});

describe('watching clips', () => {
  it('play <number> plays that clip from the list on the site', () => {
    const result = runCommand('play 3', offline);
    expect(result.action).toEqual({ type: 'play', clip: CLIPS[2].id });
    expect(result.lines[0].text).toContain(CLIPS[2].title);
  });

  it('play <id> keeps the id case, including ids that start with a dash', () => {
    expect(runCommand('play -7mopbvkb3o', offline).action).toEqual({ type: 'play', clip: '-7mopbvkb3o' });
    expect(runCommand('play sXuiVAwfCwM', offline).action).toEqual({ type: 'play', clip: 'sXuiVAwfCwM' });
  });

  it('play <game> plays the first clip of that game, and bare play the first clip', () => {
    const peak = CLIPS.find((c) => c.game === 'peak')!;
    expect(runCommand('play peak', offline).action).toEqual({ type: 'play', clip: peak.id });
    expect(runCommand('play', offline).action).toEqual({ type: 'play', clip: CLIPS[0].id });
  });

  it('play rejects what it cannot find', () => {
    const result = runCommand('play 999', offline);
    expect(result.action).toBeUndefined();
    expect(result.lines[0].tone).toBe('error');
  });

  it('random picks with the injected generator, optionally within a game', () => {
    expect(runCommand('random', { ...offline, random: () => 0 }).action).toEqual({ type: 'play', clip: CLIPS[0].id });
    const result = runCommand('random golf', { ...offline, random: () => 0.999 });
    expect(result.action?.type).toBe('play');
    if (result.action?.type !== 'play') return;
    const id = result.action.clip;
    expect(CLIPS.find((c) => c.id === id)?.game).toBe('golf');
  });

  it('latest plays the newest upload', () => {
    const newest = [...CLIPS].sort((a, b) => b.published.localeCompare(a.published))[0];
    expect(runCommand('latest', offline).action).toEqual({ type: 'play', clip: newest.id });
  });

  it('search matches clip titles and says so when nothing matches', () => {
    expect(text(offline, 'search dog')).toContain('Dog Would NOT Leave Me Alone');
    expect(text(offline, 'search qqqq')).toContain('No clips match');
    expect(runCommand('search', offline).lines[0].tone).toBe('error');
  });

  it('shorts, uploads and streams split the list by kind', () => {
    expect(runCommand('shorts', offline).lines.some((l) => l.run === 'play Zqltczcfc1w')).toBe(true);
    expect(runCommand('uploads', offline).lines.some((l) => l.run === 'play 60r2AfoHoQo')).toBe(true);
    expect(runCommand('streams', offline).lines.some((l) => l.run === 'play oXqyj13NH10')).toBe(true);
    expect(runCommand('streams', offline).lines.some((l) => l.run === 'play Zqltczcfc1w')).toBe(false);
  });

  it('themed lists pull the right clips', () => {
    expect(text(offline, 'aces')).toContain('crazy ace');
    expect(text(offline, 'falls')).toContain('how did i survive that fall');
    expect(text(offline, 'dog')).toContain('Dog Would NOT Leave Me Alone');
    expect(text(offline, 'nt')).toContain('nt ryan');
  });

  it('filter sets the killfeed to one game, or back to everything', () => {
    expect(runCommand('filter peak', offline).action).toEqual({ type: 'filter', game: 'peak' });
    expect(runCommand('filter all', offline).action).toEqual({ type: 'filter', game: 'all' });
    expect(runCommand('filter fortnite', offline).action).toBeUndefined();
  });

  it('every game has its own command with its clips', () => {
    for (const id of Object.keys(GAMES) as GameId[]) {
      const result = runCommand(id, offline);
      expect(result.lines[0].text, id).toContain(GAMES[id].name);
      const count = CLIPS.filter((c) => c.game === id).length;
      if (count > 0) expect(result.lines.some((l) => l.run === `filter ${id}`), id).toBe(true);
    }
  });

  it('last opens the last broadcast when there is one', () => {
    expect(runCommand('last', withVod).action).toEqual({ type: 'open', url: 'https://www.twitch.tv/videos/1' });
    expect(runCommand('last', live).action).toEqual({ type: 'open', url: 'https://www.twitch.tv/verygoodpizza' });
  });
});

describe('getting around the site', () => {
  it('goto jumps to a section and rejects unknown ones', () => {
    expect(runCommand('goto clips', offline).action).toEqual({ type: 'goto', section: 'clips' });
    expect(runCommand('killfeed', offline).action).toEqual({ type: 'goto', section: 'clips' });
    expect(runCommand('goto narnia', offline).action).toBeUndefined();
  });

  it('tour walks the page, one jump per stop', () => {
    const runs = runCommand('tour', offline).lines.map((l) => l.run).filter(Boolean);
    expect(runs).toEqual(expect.arrayContaining(['goto live', 'goto games', 'goto clips', 'goto about']));
  });

  it('share copies the site link', () => {
    expect(runCommand('share', offline).action).toEqual({ type: 'copy', text: 'https://verygood.pizza' });
  });

  it('links lists every place Shak is', () => {
    const hrefs = runCommand('links', offline).lines.map((l) => l.href);
    expect(hrefs).toEqual(expect.arrayContaining(['https://www.twitch.tv/verygoodpizza', 'https://www.youtube.com/@verygoodpizzaofficial', 'https://shakbbx.com']));
  });
});

describe('server commands', () => {
  it('say and echo keep what was typed, case included', () => {
    expect(text({ ...offline, player: 'Ryan' }, 'say GG Shak')).toContain('Ryan: GG Shak');
    expect(text(offline, 'echo Hello World')).toBe('Hello World');
    expect(runCommand('say', offline).lines[0].tone).toBe('error');
  });

  it('name sets the player name, trimmed to a sane length', () => {
    expect(runCommand('name Matt', offline).action).toEqual({ type: 'name', name: 'Matt' });
    const long = runCommand(`name ${'x'.repeat(60)}`, offline);
    expect(long.action?.type === 'name' && long.action.name.length).toBe(20);
  });

  it('kick falco plays the falco gag, and the host cannot be kicked', () => {
    expect(runCommand('kick falco', offline).action?.type).toBe('effect');
    expect(text(offline, 'kick shak')).toContain('host');
  });

  it('grenades and toggles map to screen effects', () => {
    expect(runCommand('flashbang', offline).action).toEqual({ type: 'fx', fx: 'flash' });
    expect(runCommand('smoke', offline).action).toEqual({ type: 'fx', fx: 'smoke' });
    expect(runCommand('hegrenade', offline).action).toEqual({ type: 'fx', fx: 'shake' });
    expect(runCommand('nightvision', offline).action).toEqual({ type: 'toggle', flag: 'nightvision' });
    expect(runCommand('net_graph 0', offline).action).toEqual({ type: 'toggle', flag: 'netgraph', on: false });
    expect(runCommand('cl_righthand 0', offline).action).toEqual({ type: 'toggle', flag: 'lefty', on: true });
  });

  it('plant counts down to an explosion that defuse can stop', () => {
    const plant = runCommand('plant', offline);
    expect(plant.action?.type).toBe('script');
    if (plant.action?.type !== 'script') return;
    expect(plant.action.cancelable).toBe(true);
    expect(plant.action.steps.at(-1)?.fx).toBe('shake');
    expect(runCommand('defuse', offline).action?.type).toBe('defuse');
  });

  it('cheats stay locked', () => {
    for (const cheat of ['sv_cheats 1', 'noclip', 'god', 'impulse 101']) expect(runCommand(cheat, offline).action).toBeUndefined();
  });

  it('users and timeleft follow the stream state', () => {
    expect(text(live, 'users')).toContain('12');
    expect(text(live, 'timeleft')).toContain('2h');
    expect(text(offline, 'users')).toContain('0');
  });

  it('buy opens what you pick from the buy menu', () => {
    expect(runCommand('buy', offline).lines.some((l) => l.run === 'buy 1')).toBe(true);
    expect(runCommand('buy 1', offline).action).toEqual({ type: 'open', url: 'https://www.twitch.tv/verygoodpizza' });
    expect(runCommand('buy 99', offline).action).toBeUndefined();
  });
});

describe('toys', () => {
  it('roll and coinflip use the injected generator', () => {
    expect(text({ ...offline, random: () => 0 }, 'roll')).toContain('rolls 1 ');
    expect(text({ ...offline, random: () => 0.999 }, 'roll 6')).toContain('rolls 6 ');
    expect(text({ ...offline, random: () => 0 }, 'coinflip')).not.toBe(text({ ...offline, random: () => 0.999 }, 'coinflip'));
  });

  it('rps needs a real throw and always resolves', () => {
    expect(runCommand('rps', offline).lines[0].tone).toBe('error');
    expect(text({ ...offline, random: () => 0 }, 'rps paper')).toMatch(/win|lose|draw/i);
  });

  it('theme lists themes and applies a valid one', () => {
    expect(text(offline, 'theme')).toContain('kirby');
    expect(runCommand('theme kirby', offline).action).toEqual({ type: 'theme', theme: 'kirby' });
    expect(runCommand('theme beige', offline).action).toBeUndefined();
  });

  it('kirby settles the argument and links the clip', () => {
    const result = runCommand('kirby', offline);
    expect(result.action).toEqual({ type: 'theme', theme: 'kirby' });
    expect(result.lines.some((l) => l.run === 'play 2H9MPrOoYc0')).toBe(true);
  });

  it('reflex starts the reaction test, and the verdict gets kinder with speed', () => {
    expect(runCommand('reflex', offline).action).toEqual({ type: 'reflex' });
    expect(reflexVerdict(150)).not.toBe(reflexVerdict(900));
    expect(reflexVerdict(150)).toContain('150');
  });

  it('progress counts the commands a visitor has found', () => {
    const out = text({ ...offline, found: ['help', 'falco', 'konami'] }, 'progress');
    expect(out).toContain(`3/${COMMAND_NAMES.length}`);
  });

  it('history replays what was typed', () => {
    expect(text({ ...offline, history: ['status', 'falco'] }, 'history')).toContain('falco');
  });

  it("links Shak's other work", () => {
    expect(runCommand('music', offline).action).toEqual({ type: 'open', url: 'https://shakbbx.com' });
    expect(runCommand('deck', offline).action).toEqual({ type: 'open', url: 'https://prelive.ai/download/deck' });
    expect(runCommand('melon', offline).action).toEqual({ type: 'open', url: 'https://verygoodmelon.fun' });
  });
});

describe('complete', () => {
  it('completes command prefixes', () => {
    expect(complete('conn')).toEqual(['connect']);
    expect(complete('fal')).toEqual(['falco', 'falls']);
  });

  it('completes arguments for commands that take a known set', () => {
    expect(complete('clips pe')).toEqual(['clips peak']);
    expect(complete('play pe')).toEqual(['play peak']);
    expect(complete('goto cl')).toEqual(['goto clips']);
    expect(complete('theme k')).toEqual(['theme kirby']);
    expect(complete('help wa')).toEqual(['help watch']);
  });

  it('never offers secret commands', () => {
    expect(complete('kon')).toEqual([]);
  });

  it('returns nothing for empty input', () => {
    expect(complete('')).toEqual([]);
  });
});
