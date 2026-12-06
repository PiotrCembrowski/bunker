/** localStorage that never throws (private mode, quota, disabled storage). */
export const KEYS = { save: 'last-shelter:save', prefs: 'last-shelter:prefs' } as const;

export function readKey(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeKey(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Saving is best-effort: the run still plays without it.
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore.
  }
}
