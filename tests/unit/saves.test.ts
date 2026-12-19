// Vitest: the iPhone app's saves, kept in localStorage and copied to native storage.
// Design: docs/designs/iphone-app.md.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createStore, restoreSaves, SAVE_KEYS, type Mirror, type Shelf } from '../../src/saves';

function shelfOf(start: Record<string, string> = {}): Shelf & { data: Map<string, string> } {
  const data = new Map(Object.entries(start));
  return { data, getItem: k => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); }, removeItem: k => { data.delete(k); } };
}
function mirrorOf(start: Record<string, string> = {}): Mirror & { data: Map<string, string> } {
  const data = new Map(Object.entries(start));
  return { data, get: async k => data.get(k) ?? null, set: async (k, v) => { data.set(k, v); }, remove: async k => { data.delete(k); } };
}

describe('the app saves', () => {
  it('come back after iOS clears the web view', async () => {
    const shelf = shelfOf(), mirror = mirrorOf({ 'rb.profile': 'P', 'rb.run': 'R' });
    await restoreSaves(shelf, mirror);
    expect([...shelf.data]).toEqual([['rb.profile', 'P'], ['rb.run', 'R']]);
  });

  it('do not bring back a run that has ended', async () => {
    const shelf = shelfOf({ 'rb.profile': 'old', 'rb.run': 'ended' });
    await restoreSaves(shelf, mirrorOf({ 'rb.profile': 'new' }));
    expect(shelf.getItem('rb.run')).toBeNull();
    expect(shelf.getItem('rb.profile')).toBe('new');
  });

  it('fill an empty mirror from the shelf', async () => {
    const shelf = shelfOf({ 'rb.profile': 'P' }), mirror = mirrorOf();
    await restoreSaves(shelf, mirror);
    expect(mirror.data.get('rb.profile')).toBe('P');
    expect(shelf.getItem('rb.profile')).toBe('P');
  });

  it('leave the shelf alone when native storage cannot be read', async () => {
    const shelf = shelfOf({ 'rb.profile': 'P' });
    const broken: Mirror = { ...mirrorOf(), get: async k => { if (k === 'rb.run') throw new Error('no'); return null; } };
    await expect(restoreSaves(shelf, broken)).rejects.toThrow('no');
    expect(shelf.getItem('rb.profile')).toBe('P');
  });

  it('copy every change to the mirror, and survive a mirror that fails', async () => {
    const shelf = shelfOf(), mirror = mirrorOf(), store = createStore(() => shelf, mirror);
    store.setItem('rb.run', 'R');
    expect([shelf.getItem('rb.run'), mirror.data.get('rb.run')]).toEqual(['R', 'R']);
    store.removeItem('rb.run');
    expect([shelf.getItem('rb.run'), mirror.data.has('rb.run')]).toEqual([null, false]);
    const failing = createStore(() => shelf, { ...mirror, set: async () => { throw new Error('full'); } });
    failing.setItem('rb.run', 'R2');
    await Promise.resolve();
    expect(shelf.getItem('rb.run')).toBe('R2');
  });

  it('cover every key the game saves under', () => {
    const keys = readFileSync('src/main.ts', 'utf8').match(/'rb\.[a-z]+'/g) ?? [];
    expect([...new Set(keys)].map(k => k.slice(1, -1)).sort()).toEqual([...SAVE_KEYS].sort());
  });
});
