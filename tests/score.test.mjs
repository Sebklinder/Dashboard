// Selbsttest: node tests/score.test.mjs – Longevity-Wochenscore: Stufen, Gesamtwert, Trend, Tagesdaten
import assert from 'node:assert';
import '../rules.js';
import '../score.js';

const { calc, trend, weekValues, WEIGHTS: W, PTS, minAt } = SCORE, year = new Date().getFullYear();
const z = { height: 180, birth: year - 45, base: 45 }, n = k => Array.from({ length: k }, (_, i) => i);
const run = (weeks, w = W, r = false) => calc(w, { get: i => weeks[i], z, run: r });
const st = (id, weeks, r) => run(weeks, W, r).cs.find(c => c.id === id).res.st;

// Reihenfolge der Stufen ist Vorgabe, Schlaf zählt am meisten
assert.ok(PTS.worse < PTS.weak && PTS.weak < PTS.done && PTS.done < PTS.good && PTS.good < PTS.better);
assert.ok(Object.entries(W).every(([k, v]) => k === 'sleep' || v < W.sleep));

// Stufen am Beispiel Schritte (Ziel 7 Tage)
const steps = (...k) => st('steps', k.map(x => ({ steps: n(x) })));
assert.equal(st('steps', [{}]), 'open');
assert.deepEqual([steps(0), steps(3), steps(3, 5), steps(3, 3), steps(6, 6), steps(6, 7), steps(4, 3), steps(7, 7)], ['none', 'done', 'worse', 'weak', 'good', 'good', 'better', 'goal']);
assert.equal(st('steps', [{ steps: n(1) }, { steps: n(5) }], true), 'done'); // laufende Woche

// Kraft: Startwert ist der erste Vergleich (Kniebeuge 40 kg); ohne Zusatzgewicht nur ein Grundwert
assert.deepEqual([42.5, 40, 35].map(kg => st('kr_Kniebeuge', [{ kr_Kniebeuge: kg }])), ['better', 'weak', 'worse']);
assert.equal(st('kr_Step-ups', [{ 'kr_Step-ups': 0 }]), 'done');
assert.equal(run([{}]).cs.filter(c => c.id.startsWith('kr_')).length, 7);
assert.ok(run([{}]).cs.every(c => c.r > 0 && c.r < 100)); // jede Übung steht in einem Plan

// Social, Mental Health, Cardio
assert.deepEqual([st('h3', [{ h3: [1] }]), st('h3', [{ h3: [1, 2] }]), st('mh', [{ mh: 1 }]), st('cardio', [{ mod: 150 }])], ['good', 'better', 'yes', 'goal']);

// Vitalwerte: BMI nie allein, Zielbereich halten genügt, HRV gegen den eigenen Schnitt, vier Wochen gültig
assert.equal(st('bmi', [{ kg: 110 }]), 'done');
assert.equal(st('bmi', [{ kg: 110, waist: 88 }]), 'goal');
// Bauchziel: genau die halbe Körpergröße ist erreicht (176 cm → 88 cm)
assert.deepEqual([88, 88.5].map(waist => calc(W, { get: i => i ? undefined : { waist }, z: { height: 176 } }).cs.find(c => c.id === 'waist').res.st), ['goal', 'done']);
assert.equal(st('bp', [{ sys: 129, dia: 79 }, { sys: 120, dia: 75 }]), 'goal');
assert.notEqual(st('bp', [{ sys: 130, dia: 79 }]), 'goal');
assert.equal(st('rhr', [{ rhr: 60 }, { rhr: 55 }]), 'goal');
assert.deepEqual([st('hrv', [{ hrv: 46 }]), ...[46, 44, 56].map(h => st('hrv', [{ hrv: h }, { hrv: 50 }]))], ['done', 'goal', 'worse', 'better']);
const bp = { sys: 120, dia: 75 };
assert.deepEqual([st('bp', [{}, {}, {}, {}, bp]), st('bp', [{}, {}, {}, {}, {}, bp])], ['goal', 'open']);

// Krankheit ist neutral, die leichte Woche nur bei Kraft und Cardio
assert.deepEqual([st('steps', [{ typ: 'krank' }]), st('cardio', [{ typ: 'leicht' }]), st('steps', [{ typ: 'leicht' }])], ['neutral', 'neutral', 'open']);
assert.equal(run([{ typ: 'krank' }]).ar.sleep.pts, null);

// Gesamtscore: leer = null, Fehlendes zählt 0, Gewichte werden normiert, Gewicht 0 blendet aus
assert.equal(run([{}]).score, null);
assert.equal(run([{ mh: 1 }]).score, 2);
const full = { ppl: n(3), mod: 150, steps: n(7), h2: n(7), essen: n(7), supps: n(7), m1: n(5), h3: [1, 2], sauna: n(3), mh: 1, ...Object.fromEntries(n(7).map(i => ['sn_' + i, 2])), kg: 78, waist: 85, sys: 120, dia: 75, rhr: 55, hrv: 50, vo2: 60 };
const half = { ...full, steps: n(3), ...Object.fromEntries(n(7).map(i => ['sn_' + i, 1])) };
assert.equal(run([full], Object.fromEntries(Object.entries(W).map(([k, v]) => [k, v * 2]))).score, run([full]).score);
assert.ok(!run([full], { ...W, sauna: 0 }).ar.sauna);
assert.equal(run([full], Object.fromEntries(Object.keys(W).map(k => [k, 0]))).score, null);

// Trend: Differenz zu gut erfassten Vorwochen, besondere Wochen bleiben außen vor
const tr = weeks => trend(W, { get: i => weeks[i], z, run: false });
assert.ok(tr([full, half]).d > 0);
assert.equal(tr([full]), null);
assert.equal(tr([full, { ...half, typ: 'urlaub' }]), null);

// Hochrechnung; ohne Geburtsjahr keine VO₂max-Wertung
assert.equal(minAt(95, 33, 33), 95);
assert.ok(minAt(95, 33, 65) < 95);
assert.ok(!calc(W, { get: () => ({}), z: { height: 180 } }).cs.some(c => c.id === 'vo2'));

// Tagesdaten → Wochenwerte: nicht erfasst (undefined) und nicht geschafft ([]) bleiben getrennt
const day = (d = {}) => ({ steps: NaN, sleepMin: NaN, dozen: 0, supps: 0, mob: 0, ...d });
const v = weekValues([day({ steps: 8000, sleepMin: 460, dozen: 0.8, supps: 1, mob: 10 }), day({ steps: 7999, sleepMin: 400, dozen: 0.79, supps: 0.75, mob: 9 }), day({ sleepMin: 300, check: true }), ...n(4).map(() => day())], { sys: 129.6, dia: 79.2, cardio: 0, liftKg: { Kniebeuge: 50 } });
assert.deepEqual([v.steps, v.essen, v.supps, v.m1, v.h2, v.sauna], [[0], [0], [0], [0], undefined, undefined]);
assert.deepEqual([v.sn_0, v.sn_1, v.sn_2, v.sn_3, v.mh, v.mod, v.sys, v.kr_Kniebeuge], [2, 1, 0, undefined, 1, undefined, 130, 50]);
assert.deepEqual(weekValues([day({ steps: 100 }), ...n(6).map(() => day())]).steps, []);
console.log('ok');
