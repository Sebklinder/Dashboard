// Selbsttest: node tests/areas.test.mjs – Schlaf, Sauna, Krankheit und Infektzeichen
import assert from 'node:assert';
import '../rules.js';
const R = RULES, near = (a, b) => assert.ok(Math.abs(a - b) < 0.011, `${a} statt ${b}`);
const day = n => new Date(Date.UTC(2026, 10, 1 + n, 12)).toISOString().slice(0, 10);

// Schlaf: Zeiten um Mitternacht gelten als regelmäßig
const night = (sleepMin, bedAt, upAt) => ({ sleepMin, bedAt, upAt });
const good = Array.from({ length: 7 }, (_, i) => night(460, i % 2 ? '23:50' : '00:10', '08:00'));
near(R.sleepWeek(good).share, 1);
near(R.sleepWeek(good.map(n => ({ sleepMin: n.sleepMin }))).share, 1);  // ohne Uhrzeiten zählt nur die Dauer
near(R.sleepWeek(good.map(n => ({ sleepMin: 420 }))).share, 0.5);
assert.equal(R.sleepWeek([]).share, 0);
assert.ok(R.sleepWeek([night(300)]).share > 0);                         // erfasst ist nie 0
assert.ok(R.sleepWeek(good.map((n, i) => ({ ...n, bedAt: i % 2 ? '21:00' : '01:00' }))).shift > 60);
near(R.sleepWeek([night(360, '22:00', '06:00')]).eff, 0.75);

// Sauna: Menge vor Güte
const s = (date, min, temp, gaenge) => ({ date, min, temp, gaenge });
near(R.saunaWeek([s('a', 40, 80, 2), s('b', 16, 90), s('c', 16, 95)]).share, 1);
near(R.saunaWeek([s('a', 10, 80), s('b', 10, 80), s('c', 10, 80)]).share, 0.7);
near(R.saunaWeek([s('a', 20, 80)]).share, 0.7 / 3 + 0.3);
assert.equal(R.saunaWeek([s('a', 19, 85)]).ok, 0);
assert.equal(R.saunaWeek([s('a', 20)]).noTemp, 1);
assert.equal(R.saunaWeek([]).share, 0);

// Bewegung draußen: Schritte und Tage draußen je zur Hälfte, mehr als das Ziel bringt nichts extra
near(R.moveWeek(Array(7).fill(8000), 3).share, 1);
near(R.moveWeek(Array(7).fill(20000), 0).share, 0.5);
near(R.moveWeek(Array(7).fill(4000), 5).share, 0.75);
assert.equal(R.moveWeek([7999, 8000], 0).hit, 1);
assert.equal(R.moveWeek([], 0).share, 0);

// Entwicklung
assert.equal(R.trendOf(80, 82, -1, 0.3), 1);
assert.equal(R.trendOf(40, 50, 1, 2), -1);
assert.equal(R.trendOf(80, null, -1, 1), null);

// Krankheit: Lücke bis 3 Tage = dieselbe Phase
const sick = R.sickStats([{ date: day(0), sick: 'Erkältung', meds: 'Ibuprofen' }, { date: day(2), temp: '38.4' }, { date: day(30), sick: 'Grippe' }, { date: day(31), meds: 'X' }, { date: '2025-01-01', sick: 'alt' }], day(40));
assert.deepEqual(sick.phases.map(p => p.days), [2, 1]);
assert.deepEqual([sick.days, sick.medDays, sick.medSick, sick.every], [3, 2, 1, 30]);

const base = Array.from({ length: 14 }, (_, i) => ({ date: day(i), rhr: '55', hrv: '50' }));
const signs = d => R.infectSigns([...base, { date: day(14), ...d }], day(14), day(20)).length;
assert.equal(signs({ rhr: '62', hrv: '38' }), 1);
assert.equal(signs({ rhr: '62', hrv: '50' }), 0); // ein Zeichen allein reicht nicht
assert.equal(signs({ temp: '38.2' }), 1);
console.log('ok');
