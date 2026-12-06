'use client';

import type { ReactNode } from 'react';
import { OPEN_CONSOLE_EVENT } from '@/lib/storage';

/** Opens the console from page content, for visitors who never notice the button in the top bar. */
export function OpenConsoleButton({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_CONSOLE_EVENT))}>
      {children}
    </button>
  );
}
