/** localStorage that never throws: storage can be blocked or full, and nothing here is worth breaking the page over. */

export function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Nothing to do: the setting just won't survive a reload.
  }
}

export const THEME_KEY = 'vgp:theme';
export const FOUND_KEY = 'vgp:found';

/** Custom event that opens the console from anywhere on the page. */
export const OPEN_CONSOLE_EVENT = 'vgp:console';
