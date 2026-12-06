import { server, serverSecrets } from './commands/server';
import { shak } from './commands/shak';
import { site } from './commands/site';
import { toySecrets, toys } from './commands/toys';
import { games, watch } from './commands/watch';
import { fail, type Command, type Commands, type ConsoleContext, type ConsoleLine, type ConsoleResult, type GroupId } from './types';

export type { ConsoleAction, ConsoleContext, ConsoleLine, ConsoleResult, ScreenFx, ScriptStep, SectionId, Theme, Toggle } from './types';
export { DEFAULT_PLAYER, THEMES } from './types';
export { reflexVerdict } from './commands/toys';

export const GROUPS: readonly { id: GroupId; title: string }[] = [
  { id: 'start', title: 'the basics' },
  { id: 'watch', title: 'clips and streams' },
  { id: 'games', title: 'what Shak plays' },
  { id: 'server', title: 'Counter-Strike console classics' },
  { id: 'shak', title: 'Shak and the other things he makes' },
  { id: 'fun', title: 'toys and mini-games' },
  { id: 'secret', title: 'not listed anywhere' },
];
const VISIBLE_GROUPS = GROUPS.filter((g) => g.id !== 'secret');

/** The short list for people who have never seen a game console. Typing the number runs the entry. */
const MENU: readonly { label: string; run: string }[] = [
  { label: 'Browse clips', run: 'clips' },
  { label: 'Play a random clip', run: 'random' },
  { label: 'Is Shak live right now?', run: 'status' },
  { label: 'Join the stream on Twitch', run: 'connect' },
  { label: 'What Shak plays', run: 'games' },
  { label: 'Take the tour of the site', run: 'tour' },
  { label: 'Join the Discord', run: 'discord' },
  { label: 'Shak’s other projects', run: 'help shak' },
  { label: 'Every command', run: 'help all' },
];

/** Shown as tappable chips before the visitor has typed anything. */
export const STARTERS: readonly string[] = ['menu', 'random', 'clips', 'status', 'tour', 'help'];

const commandLine = (name: string): ConsoleLine => ({ text: `${name.padEnd(14)}${COMMANDS[name].help}`, run: name });

const inGroup = (group: GroupId) => Object.keys(COMMANDS).filter((name) => COMMANDS[name].group === group);

const meta: Commands = {
  help: {
    help: 'how to use this console',
    group: 'start',
    usage: `help [all|${VISIBLE_GROUPS.map((g) => g.id).join('|')}|<command>]`,
    args: ['all', ...VISIBLE_GROUPS.map((g) => g.id)],
    aliases: ['?', 'commands', 'man', 'cmdlist'],
    run: ([topic]) => {
      if (!topic) {
        return {
          lines: [
            { text: `Very Good Pizza console: ${COMMAND_NAMES.length} commands. Tap any highlighted line to run it.` },
            { text: 'New here? Start with the menu.', tone: 'accent', run: 'menu' },
            { text: '' },
            ...VISIBLE_GROUPS.map((g) => ({ text: `${g.id.padEnd(8)}${String(inGroup(g.id).length).padStart(2)}  ${g.title}`, run: `help ${g.id}` })),
            { text: '' },
            { text: 'help all        every command at once', run: 'help all' },
            { text: 'find <word>     search the commands', tone: 'dim' },
            { text: `${inGroup('secret').length} more are secret. "progress" counts the ones you have found.`, tone: 'dim', run: 'progress' },
          ],
        };
      }
      if (topic === 'all') {
        return { lines: VISIBLE_GROUPS.flatMap((g) => [{ text: `-- ${g.title} --`, tone: 'dim' as const }, ...inGroup(g.id).map(commandLine)]) };
      }
      if (topic === 'secret' || topic === 'secrets') {
        return { lines: [{ text: `${inGroup('secret').length} secret commands. Finding them is the game.`, tone: 'dim', run: 'progress' }] };
      }
      const group = VISIBLE_GROUPS.find((g) => g.id === topic);
      if (group) return { lines: [{ text: `-- ${group.title} --`, tone: 'dim' }, ...inGroup(group.id).map(commandLine)] };

      const name = resolve(topic);
      if (!name) return fail(`No command or group called "${topic}". Try "help all".`);
      const command = COMMANDS[name];
      return {
        lines: [
          { text: `${name}: ${command.help}`, run: name },
          ...(command.usage ? [{ text: `usage: ${command.usage}`, tone: 'dim' as const }] : []),
          ...(command.aliases?.length ? [{ text: `also: ${command.aliases.join(', ')}`, tone: 'dim' as const }] : []),
        ],
      };
    },
  },
  menu: {
    help: 'the short list: what you can do here',
    group: 'start',
    aliases: ['start', 'options'],
    run: () => ({
      lines: [
        { text: 'Tap a line, or type its number and press Enter.' },
        ...MENU.map((item, i) => ({ text: `${i + 1}. ${item.label}`, run: item.run })),
      ],
    }),
  },
  find: {
    help: 'search the commands',
    group: 'start',
    usage: 'find <word>',
    aliases: ['apropos'],
    run: ([word]) => {
      if (!word) return fail('Find what? e.g. "find clip"');
      const matches = Object.keys(COMMANDS).filter(
        (name) => COMMANDS[name].group !== 'secret' && (name.includes(word) || COMMANDS[name].help.toLowerCase().includes(word)),
      );
      return matches.length ? { lines: matches.map(commandLine) } : { lines: [{ text: `No commands match "${word}". "menu" has the short list.`, tone: 'dim', run: 'menu' }] };
    },
  },
  progress: {
    help: 'how many commands you have found',
    group: 'fun',
    aliases: ['achievements', 'secrets'],
    run: (_, { found = [] }) => {
      const names = found.filter((name) => name in COMMANDS);
      const secrets = names.filter((name) => COMMANDS[name].group === 'secret').length;
      const total = COMMAND_NAMES.length;
      const filled = Math.round((names.length / total) * 20);
      return {
        lines: [
          { text: `[${'#'.repeat(filled)}${'.'.repeat(20 - filled)}] ${names.length}/${total} commands found` },
          { text: `Secrets: ${secrets}/${inGroup('secret').length}`, tone: 'dim' },
          ...(names.length === total ? [{ text: 'You found every command. Tell Shak in chat. He will not believe you.', tone: 'accent' as const, run: 'connect' }] : []),
        ],
      };
    },
  },
};

const COMMANDS: Commands = { ...meta, ...site, ...watch, ...games, ...server, ...shak, ...toys, ...serverSecrets, ...toySecrets };

export const COMMAND_NAMES: readonly string[] = Object.keys(COMMANDS);

const ALIASES = new Map<string, string>(
  COMMAND_NAMES.flatMap((name) => (COMMANDS[name].aliases ?? []).map((alias) => [alias, name] as [string, string])),
);

/** The canonical command name for what was typed, or null. */
export function resolve(name: string): string | null {
  const key = name.toLowerCase();
  if (Object.hasOwn(COMMANDS, key)) return key;
  return ALIASES.get(key) ?? null;
}

export function describeCommand(name: string): (Pick<Command, 'help' | 'group' | 'usage' | 'aliases'> & { name: string }) | null {
  const canonical = resolve(name);
  if (!canonical) return null;
  const { help, group, usage, aliases } = COMMANDS[canonical];
  return { name: canonical, help, group, usage, aliases };
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

const visibleNames = () => COMMAND_NAMES.filter((name) => COMMANDS[name].group !== 'secret');

/** The nearest visible command to a typo, if one is close enough to be a fair guess. */
function closest(name: string): string | null {
  const limit = name.length <= 4 ? 1 : 2;
  let best: string | null = null;
  let bestDistance = limit + 1;
  for (const candidate of visibleNames()) {
    const distance = editDistance(name, candidate);
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return best;
}

export function runCommand(input: string, ctx: ConsoleContext): ConsoleResult {
  const trimmed = input.trim();
  if (!trimmed) return { lines: [] };
  const [first] = trimmed.split(/\s+/);
  const raw = trimmed.slice(first.length).trim();
  const typed = first.toLowerCase();

  if (/^[1-9]$/.test(typed) && !raw && MENU[Number(typed) - 1]) return runCommand(MENU[Number(typed) - 1].run, ctx);

  const name = resolve(typed);
  if (!name) {
    const guess = closest(typed);
    return {
      lines: [
        { text: `Unknown command: ${typed}`, tone: 'error' },
        ...(guess ? [{ text: `Did you mean "${guess}"?`, run: guess }] : []),
        { text: 'Type "menu" to see what you can do here.', tone: 'dim', run: 'menu' },
      ],
    };
  }
  return COMMANDS[name].run(raw.toLowerCase().split(/\s+/).filter(Boolean), ctx, raw);
}

/** Tab completion: command names first, then the first argument of commands with a known set. */
export function complete(input: string): string[] {
  const value = input.trimStart().toLowerCase();
  if (!value) return [];
  const [typed, arg] = value.split(/\s+/);
  if (arg !== undefined) {
    const name = resolve(typed);
    const options = name ? (COMMANDS[name].args ?? []) : [];
    return options.filter((option) => option.startsWith(arg)).map((option) => `${typed} ${option}`);
  }
  return visibleNames()
    .filter((name) => name.startsWith(typed))
    .sort();
}
