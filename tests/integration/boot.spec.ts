// Playwright: the single-file build opened from disk, driven through the
// game-state hook (src/hook.ts). npm run smoke runs only the @boot test.
import { expect, test, type Page } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const build = (query: string): string => `${pathToFileURL(resolve('dist-single/index.html')).href}?${query}`;

/** Opens the build and collects every page error and console error. */
async function open(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(build(query));
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  return errors;
}

test('boots to the title screen with no errors @boot', async ({ page }) => {
  const errors = await open(page, 'manual=1');
  expect(await page.evaluate(() => window.game!.scene)).toBe('title');
  const size = await page.locator('#game').boundingBox();
  expect(size && size.width > 0 && size.height > 0).toBe(true);
  expect(errors).toEqual([]);
});

test('a scripted throw damages the first monster, and the same seed repeats it exactly', async ({ page }) => {
  // ?manual=1 stops the loop, so only step() moves the game.
  async function run(): Promise<{ scene: string; mode: string; hpBefore: number; hpAfter: number; hand: number[] }> {
    await open(page, 'manual=1&seed=7');
    return page.evaluate(() => {
      const g = window.game!;
      const s = () => g.state as { mode: string; fight: { mon: { hp: number }; slots: ({ r: number } | null)[] } };
      for (const k of ['Enter', 'Enter', 'Enter', 'Enter', 'Enter']) { g.press(k); g.step(); } // title, hero, charm pick, path, first room
      g.step(5); // the room's entry effect plays before the fight shows
      const hpBefore = s().fight.mon.hp;
      const hand = s().fight.slots.map(c => (c ? c.r : 0));
      for (const k of ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Space']) { g.press(k); g.step(); }
      g.step(300);
      return { scene: g.scene, mode: s().mode, hpBefore, hpAfter: s().fight ? s().fight.mon.hp : 0, hand };
    });
  }
  const first = await run();
  expect(first.scene).toBe('play');
  expect(first.mode).not.toBe('title');
  expect(first.hpAfter).toBeLessThan(first.hpBefore);
  expect(await run()).toEqual(first);
});

test('a run in a fight survives a page reload and continues where it was', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  const before = await page.evaluate(() => {
    const g = window.game!;
    for (const k of ['Enter', 'Enter', 'Enter', 'Enter', 'Enter']) { g.press(k); g.step(); } // title, hero, charm pick, path, first room
    g.step(5);
    const s = g.state as { mode: string; hp: number; fight: { mon: { hp: number }; slots: ({ r: number } | null)[] } };
    return { mode: s.mode, hp: s.hp, mon: s.fight.mon.hp, hand: s.fight.slots.map(c => (c ? c.r : 0)) };
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  const after = await page.evaluate(() => {
    const g = window.game!;
    g.step(2); g.press('KeyC'); g.step(5);
    const s = g.state as { mode: string; hp: number; fight: { mon: { hp: number }; slots: ({ r: number } | null)[] } };
    return { scene: g.scene, mode: s.mode, hp: s.hp, mon: s.fight.mon.hp, hand: s.fight.slots.map(c => (c ? c.r : 0)) };
  });
  expect(after.scene).toBe('play');
  expect({ mode: after.mode, hp: after.hp, mon: after.mon, hand: after.hand }).toEqual(before);
});

test('the same seed repeats a scripted throw exactly', async ({ page }) => {
  async function run(): Promise<unknown> {
    await open(page, 'manual=1&seed=7');
    return page.evaluate(() => {
      const g = window.game!;
      for (const k of ['Enter', 'Enter', 'Enter', 'Enter', 'Enter']) { g.press(k); g.step(); } // title, hero, charm pick, path, first room
      g.step(5);
      for (const k of ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Space']) { g.press(k); g.step(); }
      g.step(300);
      const s = g.state as { mode: string; hp: number; fight: { mon: { hp: number } } | null };
      return { mode: s.mode, hp: s.hp, mon: s.fight ? s.fight.mon.hp : 0 };
    });
  }
  const first = await run();
  expect(await run()).toEqual(first);
});
