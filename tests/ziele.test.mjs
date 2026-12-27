// Selbsttest: node tests/ziele.test.mjs – Lücke zum Zielwert je Kraftübung
import assert from 'node:assert';
import '../rules.js';
const { EXERCISE_GOALS: G, goalStatus } = globalThis.RULES;
const e = (date, gewicht, saetze, wdh) => ({ date, gewicht, saetze, wdh });
const K = G['Kniebeuge'], B = G['Einbeinstand (Augen zu)'], S = G['Step-ups'];

// Ohne Eintrag zählt der Startwert
assert.deepEqual(goalStatus(K, []), { cur: null, kg: 55, repsOk: false, done: false, pct: 0 });
// Letzter Trainingstag zählt (auch unsortiert), davon der schwerste Satz
let s = goalStatus(K, [e('2026-12-20', '67.5', '3', '6'), e('2026-12-20', '50', '3', '10'), e('2026-12-01', '80', '3', '6')]);
assert.equal(s.cur.gewicht, '67.5'); assert.equal(s.kg, 27.5); assert.equal(s.pct, 50);
// Gewicht allein reicht nicht
assert.equal(goalStatus(K, [e('2026-12-20', '95', '3', '5')]).done, false);
assert.equal(goalStatus(K, [e('2026-12-20', '95', '', '')]).done, false);
assert.equal(goalStatus(K, [e('2026-12-20', '100', '3', '6')]).done, true);
// Leeres Gewicht ist bei Kniebeugen kein Stand, bei Step-ups „ohne Gewicht“
assert.equal(goalStatus(K, [e('2026-12-20', '', '3', '6')]).cur, null);
assert.equal(goalStatus(S, [e('2026-12-20', '', '3', '8')]).kg, 15);
assert.equal(goalStatus(B, [e('2026-12-20', '', '', '15')]).pct, 50);
assert.equal(goalStatus(B, [e('2026-12-20', '', '', '30')]).done, true);
console.log('ok');
