// What the iPhone app (Capacitor, ios/) adds to the web game: saves iOS does not clear, vibration,
// and the screen's safe area. In a browser all of it does nothing.
// Design: docs/designs/iphone-app.md.
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import { params } from './hook';
import { createStore, restoreSaves, type Mirror } from './saves';

const native = Capacitor.isNativePlatform();

/** True in the app, and in a browser with ?app=1 so checks can see the app's screens. */
export const IN_APP = native || params.get('app') === '1';

/** The privacy policy's public page, opened from the app's title screen. */
export const PRIVACY_URL = 'https://elekezism.github.io/POKEROES/privacy.html';

const mirror: Mirror | null = native ? {
  get: async key => (await Preferences.get({ key })).value,
  set: (key, value) => Preferences.set({ key, value }),
  remove: key => Preferences.remove({ key }),
} : null;

/** The game's saves: localStorage, copied to native storage in the app. */
export const store = createStore(() => localStorage, mirror);

// The game reads its saves as it starts, so the app puts them back before main.ts runs.
if (mirror) { try { await restoreSaves(localStorage, mirror); } catch { /* start with what localStorage has */ } }

let lastBuzz = -1;
/** Vibrates with a screen shake; strength is 0 to 1. At most one every 80 ms, so a burst of hits stays distinct. */
export function buzz(strength: number): void {
  if (!native || strength <= 0) return;
  const now = performance.now();
  if (lastBuzz >= 0 && now - lastBuzz < 80) return;
  lastBuzz = now;
  const style = strength > 0.75 ? ImpactStyle.Heavy : strength > 0.35 ? ImpactStyle.Medium : ImpactStyle.Light;
  Haptics.impact({ style }).catch(() => { /* a phone without vibration */ });
}

let probe: HTMLElement | null = null;
/** The edges the notch, the Dynamic Island and the home bar cover, in CSS pixels. All 0 on a plain screen. */
export function safeArea(): { top: number; right: number; bottom: number; left: number } {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.append(probe);
  }
  const s = getComputedStyle(probe), px = (v: string) => parseFloat(v) || 0;
  return { top: px(s.paddingTop), right: px(s.paddingRight), bottom: px(s.paddingBottom), left: px(s.paddingLeft) };
}
