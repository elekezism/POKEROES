// Takes the App Store screenshots (1320 x 2868, the 6.9-inch iPhone size) from dist-single/.
//   npm run build:single && BROWSER=<chrome path> node tools/app-store-shots.mjs
// Design: docs/designs/iphone-app.md.
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const OUT = 'docs/app-store/screenshots/';
const base = pathToFileURL(resolve('dist-single/index.html')).href;
const browser = await chromium.launch({ executablePath: process.env.BROWSER || undefined });
const page = await (await browser.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3 })).newPage();
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await (await page.context().newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 62, bottom: 34 } });
const open = async q => { await page.goto(`${base}?manual=1&app=1&${q}`); await page.waitForFunction(() => typeof window.game?.step === 'function'); await page.evaluate(() => window.game.step(60)); };
const keys = (ks, after = 60) => page.evaluate(([ks, after]) => { const g = window.game; for (const k of ks) { g.press(k); g.step(); g.step(after); } }, [ks, after]);
const shot = async n => { await page.screenshot({ path: `${OUT}${n}.png` }); console.log(n, await page.evaluate(() => `${window.game.scene} ${window.game.run?.screen ?? ''}`)); };

await open('seed=36&unlock=all');
await shot('1-title');
await keys(['Enter']); await page.evaluate(() => { window.game.state.sel = 2; window.game.step(20); }); await shot('2-heroes');
await keys(['Enter']); await shot('5-charms');
await keys(['Digit1']); await shot('3-dungeon');
await keys(['Enter', 'Enter'], 200);
await keys(['Digit6', 'Digit7', 'Digit8', 'Digit9'], 30); await page.evaluate(() => window.game.step(60)); await shot('4-fight');
console.log('errors', errors);
await browser.close();
