// Saves in the iPhone app. Design: docs/designs/iphone-app.md.
// The web game keeps its saves in localStorage. iOS may clear a web view's localStorage, so the
// app also copies every save to native storage (the mirror) and puts it back at the next start.

/** The part of localStorage the game uses. */
export interface Shelf {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Native storage: the same three operations, each finishing later. */
export interface Mirror {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

/** Every key the game saves under. A key missing here would not survive iOS clearing the web view. */
export const SAVE_KEYS = ['rb.profile', 'rb.run', 'rb.music', 'rb.muted'] as const;

/**
 * Makes the shelf match the mirror before the game reads it. A mirror that holds nothing yet is
 * filled from the shelf instead. The mirror is read in full first, so a failed read changes nothing.
 */
export async function restoreSaves(shelf: Shelf, mirror: Mirror): Promise<void> {
  const kept = await Promise.all(SAVE_KEYS.map(k => mirror.get(k)));
  if (kept.every(v => v === null)) {
    for (const k of SAVE_KEYS) { const v = shelf.getItem(k); if (v !== null) await mirror.set(k, v); }
    return;
  }
  SAVE_KEYS.forEach((k, i) => { const v = kept[i]; if (v === null) shelf.removeItem(k); else shelf.setItem(k, v); });
}

/** A shelf that also copies each change to the mirror, when there is one. Reads come from the shelf. */
export function createStore(shelf: () => Shelf, mirror: Mirror | null): Shelf {
  const copy = (p: Promise<void> | undefined) => { p?.catch(() => { /* the shelf still has it */ }); };
  return {
    getItem: key => shelf().getItem(key),
    setItem: (key, value) => { copy(mirror?.set(key, value)); shelf().setItem(key, value); },
    removeItem: key => { copy(mirror?.remove(key)); shelf().removeItem(key); },
  };
}
