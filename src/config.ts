// Every tuning value, from data/config.json: each with value, min, max and step.
// The game reads them live through tune.<name>; the tweak panel (dev server only)
// writes them back into window.CONFIG.
import data from '../data/config.json';
import type { Tunable } from './game/types';

type ConfigData = typeof data;

declare global {
  interface Window {
    CONFIG: ConfigData;
  }
}

window.CONFIG = data;

/** The live config object, as the tweak panel edits it. */
export const CONFIG: ConfigData = window.CONFIG;

/** Live reads of each value: tune.handSize is CONFIG.handSize.value. */
export const tune = new Proxy({} as Record<string, number>, {
  get: (_, k: string) => (window.CONFIG as unknown as Record<string, Tunable>)[k].value,
});

if (import.meta.env.DEV) await import('./dev/tune');
