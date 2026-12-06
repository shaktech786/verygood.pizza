'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { THEMES, type Theme } from '@/lib/console/types';
import { OPEN_CONSOLE_EVENT, THEME_KEY, readStored } from '@/lib/storage';
import type { ChannelStatus } from '@/lib/twitch';
import styles from './TopBar.module.css';

const Console = dynamic(() => import('./Console'), { ssr: false });

export function ConsoleToggle({ status }: { status: ChannelStatus }) {
  const [open, setOpen] = useState(false);
  // The console loads on first open and then stays mounted, so its log survives closing.
  const [loaded, setLoaded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  const show = useCallback(() => {
    setLoaded(true);
    setOpen(true);
  }, []);

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  }, []);

  useEffect(() => {
    const theme = readStored(THEME_KEY);
    if (theme && THEMES.includes(theme as Theme)) document.documentElement.dataset.theme = theme;

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '`' && e.key !== '~') return;
      // The console's own input handles the key while you are typing in it.
      if ((e.target as HTMLElement).closest('input, textarea, [contenteditable="true"]')) return;
      e.preventDefault();
      if (open) close();
      else show();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_CONSOLE_EVENT, show);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_CONSOLE_EVENT, show);
    };
  }, [open, show, close]);

  return (
    <>
      <button ref={trigger} type="button" className={styles.consoleButton} onClick={show} aria-haspopup="dialog">
        <span aria-hidden="true" className={styles.prompt}>
          &gt;_
        </span>
        Console
        <kbd className={styles.kbd}>~</kbd>
      </button>
      {loaded && <Console status={status} open={open} onClose={close} />}
    </>
  );
}
