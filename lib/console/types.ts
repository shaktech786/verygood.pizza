import type { GameId } from '@/content/games';
import type { ChannelStatus } from '@/lib/twitch';

export interface ConsoleLine {
  text: string;
  tone?: 'dim' | 'accent' | 'error';
  /** Opens in a new tab. */
  href?: string;
  /** Tapping the line runs this command, so nobody has to type to get around. */
  run?: string;
}

export type ScreenFx = 'flash' | 'smoke' | 'shake' | 'pizza';
export type Toggle = 'nightvision' | 'crosshair' | 'lefty' | 'lowgrav' | 'netgraph';

export const THEMES = ['olive', 'ct', 't', 'kirby', 'amber'] as const;
export type Theme = (typeof THEMES)[number];

/** Page sections `goto` can jump to; each is an element id on the home page. */
export const SECTIONS = {
  top: 'the top of the page',
  live: 'is Shak live right now',
  games: 'what Shak plays',
  clips: 'the killfeed: clips that play on the page',
  prelive: 'the streaming tools Shak built',
  about: 'who Shak is',
} as const;
export type SectionId = keyof typeof SECTIONS;

export interface ScriptStep {
  /** Milliseconds after the command ran. */
  delay: number;
  lines: ConsoleLine[];
  fx?: ScreenFx;
}

export type ConsoleAction =
  | { type: 'open'; url: string }
  | { type: 'clear' }
  | { type: 'close' }
  | { type: 'reload' }
  /** Play a full-screen gag, then print `after` once it finishes. */
  | { type: 'effect'; effect: 'falco'; after: ConsoleLine[] }
  | { type: 'fx'; fx: ScreenFx }
  /** Flip a page-wide flag; `on` forces a state instead of flipping. */
  | { type: 'toggle'; flag: Toggle; on?: boolean }
  | { type: 'theme'; theme: Theme }
  | { type: 'goto'; section: SectionId }
  /** Play a clip in the killfeed on the page. */
  | { type: 'play'; clip: string }
  | { type: 'filter'; game: GameId | 'all' }
  | { type: 'copy'; text: string }
  | { type: 'name'; name: string }
  | { type: 'reflex' }
  /** Print lines over time. A cancelable script is the one `defuse` stops. */
  | { type: 'script'; steps: ScriptStep[]; cancelable?: boolean }
  | { type: 'defuse'; defused: ConsoleLine[]; idle: ConsoleLine[] };

export interface ConsoleResult {
  lines: ConsoleLine[];
  action?: ConsoleAction;
}

export interface ConsoleContext {
  status: ChannelStatus;
  now: Date;
  /** Injected in tests; defaults to Math.random. */
  random?: () => number;
  /** The visitor's name, set with `name`. */
  player?: string;
  /** Commands typed this session, oldest first. */
  history?: readonly string[];
  /** Canonical names of every command this visitor has run. */
  found?: readonly string[];
}

export type GroupId = 'start' | 'watch' | 'games' | 'server' | 'shak' | 'fun' | 'secret';

export interface Command {
  help: string;
  group: GroupId;
  /** Shown by `help <command>` when the command takes arguments. */
  usage?: string;
  aliases?: readonly string[];
  /** Values Tab can complete for the first argument. */
  args?: readonly string[];
  /** `raw` is everything after the command name, with its case intact. */
  run: (args: string[], ctx: ConsoleContext, raw: string) => ConsoleResult;
}

export type Commands = Record<string, Command>;

export const DEFAULT_PLAYER = 'Player';

export const say = (text: string, tone?: ConsoleLine['tone']): ConsoleResult => ({ lines: [{ text, tone }] });
export const fail = (text: string): ConsoleResult => say(text, 'error');
export const open = (text: string, url: string): ConsoleResult => ({ lines: [{ text }], action: { type: 'open', url } });

export const rand = (ctx: ConsoleContext) => (ctx.random ?? Math.random)();
export const pick = <T,>(items: readonly T[], ctx: ConsoleContext): T => items[Math.min(items.length - 1, Math.floor(rand(ctx) * items.length))];

export function hoursSince(iso: string, now: Date) {
  return Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 3_600_000));
}
