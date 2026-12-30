import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Extract and strip TypeScript annotations from the pure streak helpers in src/lib/store.ts
// so tests run directly with Node's built-in test runner and no extra dependencies.
const src = fs.readFileSync(new URL('../src/lib/store.ts', import.meta.url), 'utf8');
const start = src.indexOf('export function localDateKey(');
const end = src.indexOf('export function isDueToday(');
assert.ok(start !== -1 && end !== -1, 'streak helpers found in src/lib/store.ts');

const js = src
  .slice(start, end)
  .replace(/^export /gm, '')
  .replace(/:\s*(?:string|number|Date)(?:\s*\|\s*null)?/g, '');

const ctx = vm.createContext({});
vm.runInContext(js, ctx);
const { localDateKey, nextStreak, activeStreak } = ctx;

test('first study session starts streak at 1', () => {
  assert.equal(nextStreak(null, '2026-12-30', 0), 1);
});

test('consecutive study days increment streak by 1', () => {
  assert.equal(nextStreak('2026-12-29', '2026-12-30', 3), 4);
  assert.equal(nextStreak('2026-12-31', '2027-01-01', 1), 2);
});

test('same-day session does not change streak', () => {
  assert.equal(nextStreak('2026-12-30', '2026-12-30', 4), 4);
});

test('skipping a day or more resets streak to 1 on next session', () => {
  assert.equal(nextStreak('2026-12-28', '2026-12-30', 5), 1);
  assert.equal(nextStreak('2026-11-01', '2026-12-30', 12), 1);
});

test('activeStreak hides stale streaks after a missed day', () => {
  assert.equal(activeStreak(null, '2026-12-30', 5), 0);
  assert.equal(activeStreak('2026-12-30', '2026-12-30', 5), 5);
  assert.equal(activeStreak('2026-12-29', '2026-12-30', 5), 5);
  assert.equal(activeStreak('2026-12-28', '2026-12-30', 5), 0);
});

test('localDateKey formats using local calendar date', () => {
  assert.equal(localDateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});
