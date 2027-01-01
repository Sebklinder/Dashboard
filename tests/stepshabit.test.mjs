// Selbsttest: node tests/stepshabit.test.mjs – Funktionen direkt aus index.html
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import '../rules.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const src = html.slice(html.indexOf('function findStepsHabit('), html.indexOf('// Tagesziel für die Kalorienzufuhr'));
const load = store => new Function('DB', 'RULES', 'today', 'toast', src + '; return { syncStepsHabit, checkStepsHabit };')(
  { get: (k, d) => store[k] ?? d, set: (k, v) => { store[k] = v; } }, globalThis.RULES, () => '2027-01-01', () => {});

// Habit fehlt: wird angelegt, erreichte Tage werden nachgetragen; zweiter Lauf legt nichts doppelt an
const neu = { health: [{ date: '2026-12-29', steps: '7999' }, { date: '2026-12-30', steps: '8000' }, { date: '2026-12-31' }] };
load(neu).syncStepsHabit();
load(neu).syncStepsHabit();
assert.deepEqual(neu.habits.map(h => h.name), ['Schritte']);
assert.deepEqual(neu.habit_log_schritte, { '2026-12-30': true });

// Vorhandenes Habit wird weiterbenutzt
const alt = { habits: [{ id: '7', name: '12.000 Schritte' }], health: [], habit_log_7: { '2026-12-01': true } };
load(alt).checkStepsHabit('2026-12-02', 7999);
load(alt).checkStepsHabit('2026-12-03', 8000);
assert.equal(alt.habits.length, 1);
assert.deepEqual(alt.habit_log_7, { '2026-12-01': true, '2026-12-03': true });
console.log('ok');
