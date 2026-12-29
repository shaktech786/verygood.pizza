'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  DEFAULT_PLAYER,
  STARTERS,
  complete,
  reflexVerdict,
  resolve,
  runCommand,
  type ConsoleAction,
  type ConsoleLine,
  type ScreenFx,
} from '@/lib/console';
import { FOUND_KEY, THEME_KEY, readStored, writeStored } from '@/lib/storage';
import type { ChannelStatus } from '@/lib/twitch';
import { NetGraph } from './NetGraph';
import styles from './Console.module.css';

const FalcoGag = dynamic(() => import('./FalcoGag'), { ssr: false });

const GREETING: ConsoleLine[] = [
  { text: 'Very Good Pizza console' },
  { text: 'A game-style command line. Type a command and press Enter, or just tap one.', tone: 'dim' },
  { text: 'New here? Start with the menu.', tone: 'accent', run: 'menu' },
];

/** How long each screen effect stays mounted. */
const FX_MS: Record<ScreenFx, number> = { flash: 2600, smoke: 5200, shake: 700, pizza: 4200 };

const SLICES = Array.from({ length: 14 }, (_, i) => ({ left: (i * 37 + 5) % 100, delay: (i * 190) % 1500, size: 2 + (i % 3) * 0.75 }));

/** Follow a hash even when it is already the current one, so a clip can be replayed. */
function navigate(hash: string) {
  // Sections and the full killfeed live on the home page; from a game's page, go there.
  if (window.location.pathname !== '/') window.location.assign(`/${hash}`);
  else if (window.location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else window.location.hash = hash;
}

function setRootFlag(flag: string, on?: boolean) {
  const { dataset } = document.documentElement;
  if (on ?? !(flag in dataset)) dataset[flag] = '';
  else delete dataset[flag];
}

function setTheme(theme: string) {
  const { dataset } = document.documentElement;
  if (theme === 'olive') delete dataset.theme;
  else dataset.theme = theme;
  writeStored(THEME_KEY, theme === 'olive' ? null : theme);
}

const reflexDelay = () => 1500 + Math.random() * 2500;
const msSince = (start: number) => performance.now() - start;

function readFound(): string[] {
  try {
    const stored: unknown = JSON.parse(readStored(FOUND_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter((name): name is string => typeof name === 'string') : [];
  } catch {
    return [];
  }
}

interface Props {
  status: ChannelStatus;
  open: boolean;
  /** `restoreFocus` is false when the command sends the visitor somewhere on the page. */
  onClose: (restoreFocus?: boolean) => void;
}

/**
 * Stays mounted once opened, so the log, history and effects like net_graph
 * survive closing and reopening.
 */
export default function Console({ status, open, onClose }: Props) {
  const [lines, setLines] = useState<ConsoleLine[]>(GREETING);
  const [value, setValue] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const [player, setPlayer] = useState(DEFAULT_PLAYER);
  const [found, setFound] = useState<string[]>(readFound);
  const [netgraph, setNetgraph] = useState(false);
  // Run numbers change on every invocation so re-running an effect restarts it.
  const [gag, setGag] = useState<number | null>(null);
  const [fx, setFx] = useState<{ name: ScreenFx; run: number } | null>(null);
  const runs = useRef(0);
  const gagAfter = useRef<ConsoleLine[]>([]);
  const timers = useRef(new Set<number>());
  const bomb = useRef<number[]>([]);
  const reflex = useRef<{ timer: number; goAt?: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);

  // Touch keyboards cover half the console, so only grab focus where there is a real keyboard.
  const cancelReflex = () => {
    if (reflex.current) window.clearTimeout(reflex.current.timer);
    reflex.current = null;
  };

  useEffect(() => {
    if (open && window.matchMedia('(pointer: fine)').matches) input.current?.focus();
    // A reaction test left running would swallow the next command typed after reopening.
    if (!open) cancelReflex();
  }, [open]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [lines, open]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((id) => window.clearTimeout(id));
  }, []);

  const print = useCallback((more: ConsoleLine[]) => setLines((prev) => [...prev, ...more]), []);

  const later = useCallback((ms: number, fn: () => void) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
    return id;
  }, []);

  const playFx = useCallback(
    (name: ScreenFx) => {
      runs.current += 1;
      const run = runs.current;
      setFx({ name, run });
      later(FX_MS[name], () => setFx((current) => (current?.run === run ? null : current)));
    },
    [later],
  );

  const endGag = useCallback(() => {
    setGag(null);
    print(gagAfter.current);
  }, [print]);

  const perform = (action: ConsoleAction) => {
    switch (action.type) {
      case 'open':
        window.open(action.url, '_blank', 'noopener,noreferrer');
        break;
      case 'reload':
        window.location.reload();
        break;
      case 'effect':
        gagAfter.current = action.after;
        runs.current += 1;
        setGag(runs.current);
        break;
      case 'fx':
        playFx(action.fx);
        break;
      case 'toggle':
        if (action.flag === 'netgraph') {
          setNetgraph((on) => action.on ?? !on);
        } else {
          setRootFlag(action.flag, action.on);
        }
        break;
      case 'theme':
        setTheme(action.theme);
        break;
      case 'goto': {
        const { section } = action;
        onClose(false);
        requestAnimationFrame(() => {
          if (section === 'top') window.scrollTo({ top: 0 });
          else if (window.location.pathname !== '/') window.location.assign(`/#${section}`);
          else document.getElementById(section)?.scrollIntoView({ block: 'start' });
        });
        break;
      }
      case 'play':
        onClose(false);
        navigate(`#clip/${action.clip}`);
        break;
      case 'filter':
        onClose(false);
        navigate(`#clips/${action.game}`);
        break;
      case 'copy':
        navigator.clipboard?.writeText(action.text).catch(() => print([{ text: `Copy failed. The link is ${action.text}`, tone: 'error' }]));
        break;
      case 'name':
        setPlayer(action.name);
        break;
      case 'reflex':
        reflex.current = {
          timer: later(reflexDelay(), () => {
            if (reflex.current) reflex.current.goAt = performance.now();
            print([{ text: 'GO!', tone: 'accent' }]);
          }),
        };
        break;
      case 'script': {
        const ids = action.steps.map((step, i) =>
          later(step.delay, () => {
            print(step.lines);
            if (step.fx) playFx(step.fx);
            if (action.cancelable && i === action.steps.length - 1) bomb.current = [];
          }),
        );
        if (action.cancelable) {
          bomb.current.forEach((id) => window.clearTimeout(id));
          bomb.current = ids;
        }
        break;
      }
      case 'defuse':
        if (bomb.current.length) {
          bomb.current.forEach((id) => window.clearTimeout(id));
          bomb.current = [];
          print(action.defused);
        } else {
          print(action.idle);
        }
        break;
    }
  };

  const run = (command: string) => {
    cancelReflex();
    const typed = [...history, command];
    setHistory(typed);
    const name = resolve(command.trim().split(/\s+/)[0]);
    let known = found;
    if (name && !found.includes(name)) {
      known = [...found, name];
      setFound(known);
      writeStored(FOUND_KEY, JSON.stringify(known));
    }
    const result = runCommand(command, { status, now: new Date(), player, history: typed, found: known });
    if (result.action?.type === 'clear') return setLines([]);
    if (result.action?.type === 'close') return onClose();
    print([{ text: `] ${command}`, tone: 'dim' }, ...result.lines]);
    if (result.action) perform(result.action);
  };

  const submit = () => {
    const command = value.trim();
    setValue('');
    setCursor(null);
    // While the reaction test is running, Enter is the trigger, not a command.
    if (reflex.current) {
      const { timer, goAt } = reflex.current;
      window.clearTimeout(timer);
      reflex.current = null;
      print([
        goAt === undefined
          ? { text: 'Too early. That is a false start.', tone: 'error' }
          : { text: reflexVerdict(msSince(goAt)), tone: 'accent' },
        { text: 'Go again.', tone: 'dim', run: 'reflex' },
      ]);
      return;
    }
    if (command) run(command);
  };

  const onInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === '`' || e.key === '~') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'Tab' && value.trim()) {
      const matches = complete(value);
      if (matches.length !== 1) return;
      e.preventDefault();
      setValue(`${matches[0]} `);
    } else if (e.key === 'ArrowUp' && history.length) {
      e.preventDefault();
      const next = cursor === null ? history.length - 1 : Math.max(0, cursor - 1);
      setCursor(next);
      setValue(history[next]);
    } else if (e.key === 'ArrowDown' && cursor !== null) {
      e.preventDefault();
      const next = cursor + 1;
      setCursor(next >= history.length ? null : next);
      setValue(next >= history.length ? '' : history[next]);
    }
  };

  const chips = value.trim() ? complete(value).slice(0, 6) : STARTERS;

  return (
    <>
      {netgraph && <NetGraph />}
      {/* Outside the dialog so a gag still finishes, and prints its verdict, if the console is closed mid-flight. */}
      {gag !== null && <FalcoGag key={gag} onDone={endGag} />}
      {open && (
        <div
          className={styles.overlay}
          role="dialog"
          aria-modal="true"
          aria-label="Console"
          data-fx={fx?.name}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose();
          }}
        >
          <div className={styles.console}>
            <div className={styles.bar}>
              <span>Console</span>
              <button type="button" className={styles.close} onClick={() => onClose()}>
                Close
              </button>
            </div>
            <div ref={log} className={styles.log} aria-live="polite">
              {lines.map((line, i) => (
                <p key={i} className={styles.line} data-tone={line.tone}>
                  {line.href ? (
                    <a href={line.href} target="_blank" rel="noopener noreferrer">
                      {line.text}
                    </a>
                  ) : line.run ? (
                    <button type="button" className={styles.run} onClick={() => run(line.run!)}>
                      {line.text}
                    </button>
                  ) : (
                    line.text || ' '
                  )}
                </p>
              ))}
            </div>
            {chips.length > 0 && (
              <div className={styles.chips} role="group" aria-label="Suggested commands">
                {chips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className={styles.chip}
                    onClick={() => {
                      setValue('');
                      run(chip);
                    }}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}
            <form
              className={styles.prompt}
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <label htmlFor="console-input" className="visually-hidden">
                Console command
              </label>
              <span aria-hidden="true">]</span>
              <input
                ref={input}
                id="console-input"
                className={styles.input}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder="type a command, e.g. menu"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
              />
              <button type="submit" className={styles.submit}>
                Submit
              </button>
            </form>
          </div>
          <button type="button" className={styles.scrim} onClick={() => onClose()} aria-label="Close console" tabIndex={-1} />
          {fx && (
            <div key={fx.run} className={styles.fx} data-fx={fx.name} aria-hidden="true">
              {fx.name === 'pizza' &&
                SLICES.map((slice, i) => (
                  <span
                    key={i}
                    className={styles.slice}
                    style={{ left: `${slice.left}%`, animationDelay: `${slice.delay}ms`, fontSize: `${slice.size}rem` }}
                  />
                ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
