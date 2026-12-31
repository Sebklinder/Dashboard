// Selbsttest: node tests/score.test.mjs – Longevity-Wochenscore: Stufen, Gesamtwert, Trend, Tagesdaten
import assert from 'node:assert';
import '../rules.js';
import '../score.js';

const { calc, levers, trend, weekValues, WEIGHTS: W, BODY, minAt } = SCORE, year = new Date().getFullYear();
const z = { height: 180, birth: year - 45, base: 45 }, n = k => Array.from({ length: k }, (_, i) => i);
const run = (weeks, w = W, r = false) => calc(w, { get: i => weeks[i], z, run: r });
const st = (id, weeks, r) => run(weeks, W, r).cs.find(c => c.id === id).res.st;

const pt = (id, weeks, r) => run(weeks, W, r).cs.find(c => c.id === id).res.p;

// Punkte = Zielerfüllung, unabhängig von der Entwicklung; Schlaf zählt am meisten
assert.deepEqual([[2, 1], [2, 2], [2, 7], [5, 5], [7, 1]].map(w => pt('steps', w.map(k => ({ steps: n(k) })))), [29, 29, 29, 71, 100]);
assert.deepEqual([119, 120, 150, 300].map(mod => pt('cardio', [{ mod }])), [79, 80, 100, 100]);
assert.deepEqual([pt('essen', [{ essen: n(6) }]), pt('essen', [{ essen: n(3) }]), pt('alc', [{ alc: n(6) }]), pt('h3', [{ h3: [1] }]), pt('mh', [{ mh: 1 }])], [100, 54, 86, 100, 100]);
assert.deepEqual([[120, 75], [140, 85], [160, 85]].map(([sys, dia]) => pt('bp', [{ sys, dia }])), [100, 50, 0]);
assert.deepEqual([46, 37.5, 25].map(hrv => pt('hrv', [{ hrv }, { hrv: 50 }])), [100, 50, 0]);
assert.equal(pt('hrv', [{ hrv: 46 }]), null); // ohne eigenen Schnitt nicht bewertbar
assert.equal(pt('bmi', [{ kg: 80 }]), null);
assert.ok(Object.entries(W).every(([k, v]) => k === 'sleep' || v < W.sleep));

// Stufen am Beispiel Schritte (Ziel 7 Tage)
const steps = (...k) => st('steps', k.map(x => ({ steps: n(x) })));
assert.equal(st('steps', [{}]), 'open');
assert.deepEqual([steps(0), steps(3), steps(3, 5), steps(3, 3), steps(6, 6), steps(6, 7), steps(4, 3), steps(7, 7)], ['none', 'done', 'worse', 'weak', 'good', 'good', 'better', 'goal']);
assert.equal(st('steps', [{ steps: n(1) }, { steps: n(5) }], true), 'done'); // laufende Woche

// Kraft: Startwert ist der erste Vergleich (Kniebeuge 40 kg); ohne Zusatzgewicht nur ein Grundwert
assert.deepEqual([42.5, 40, 35].map(kg => st('kr_Kniebeuge', [{ kr_Kniebeuge: kg }])), ['better', 'weak', 'worse']);
assert.equal(st('kr_Step-ups', [{ 'kr_Step-ups': 0 }]), 'done');
assert.deepEqual([0, 15].map(kg => pt('kr_Step-ups', [{ 'kr_Step-ups': kg }])), [50, 100]);
assert.equal(pt('kr_Kniebeuge', [{}, {}, { kr_Kniebeuge: 95 }]), 100); // gilt vier Wochen
assert.equal(run([{}]).cs.filter(c => c.id.startsWith('kr_')).length, 7);
assert.ok(run([{}]).cs.every(c => c.r > 0 && c.r < 100)); // jede Übung steht in einem Plan

// Social, Mental Health, Cardio
assert.deepEqual([st('h3', [{ h3: [1] }]), st('h3', [{ h3: [1, 2] }]), st('mh', [{ mh: 1 }]), st('cardio', [{ mod: 150 }])], ['good', 'better', 'yes', 'goal']);

// Vitalwerte: BMI nie allein, Zielbereich halten genügt, HRV gegen den eigenen Schnitt, vier Wochen gültig
assert.equal(st('bmi', [{ kg: 110 }]), 'base');
assert.equal(st('bmi', [{ kg: 110, waist: 88 }]), 'goal');
// Bauchziel: genau die halbe Körpergröße ist erreicht (176 cm → 88 cm)
assert.deepEqual([88, 88.5].map(waist => calc(W, { get: i => i ? undefined : { waist }, z: { height: 176 } }).cs.find(c => c.id === 'waist').res.st), ['goal', 'done']);
assert.equal(st('bp', [{ sys: 129, dia: 79 }, { sys: 120, dia: 75 }]), 'goal');
assert.notEqual(st('bp', [{ sys: 130, dia: 79 }]), 'goal');
assert.equal(st('rhr', [{ rhr: 60 }, { rhr: 55 }]), 'goal');
assert.deepEqual([st('hrv', [{ hrv: 46 }]), ...[46, 44, 56].map(h => st('hrv', [{ hrv: h }, { hrv: 50 }]))], ['base', 'goal', 'worse', 'better']);
const bp = { sys: 120, dia: 75 };
assert.deepEqual([st('bp', [{}, {}, {}, {}, bp]), st('bp', [{}, {}, {}, {}, {}, bp])], ['goal', 'open']);

// Krankheit ist neutral, die leichte Woche nur bei Kraft und Cardio
assert.deepEqual([st('steps', [{ typ: 'krank' }]), st('cardio', [{ typ: 'leicht' }]), st('steps', [{ typ: 'leicht' }])], ['neutral', 'neutral', 'open']);
assert.equal(run([{ typ: 'krank' }]).ar.sleep.pts, null);

// Gesamtscore: leer = null, Fehlendes zählt 0, Gewichte werden normiert, Gewicht 0 blendet aus
assert.equal(run([{}]).habits.score, null);
assert.equal(run([{ mh: 1 }]).habits.score, 2);
assert.equal(run([{ mh: 1 }]).body.score, null);
const full = { ppl: n(3), mod: 150, steps: n(7), h2: n(7), essen: n(7), prot: n(7), alc: n(7), shift: 20, supps: n(7), m1: n(5), h3: [1, 2], sauna: n(3), mh: 1, ...Object.fromEntries(n(7).map(i => ['sn_' + i, 2])), kg: 78, waist: 85, sys: 120, dia: 75, rhr: 55, hrv: 50, vo2: 60 };
const half = { ...full, steps: n(3), ...Object.fromEntries(n(7).map(i => ['sn_' + i, 1])) };
assert.equal(run([full], Object.fromEntries(Object.entries(W).map(([k, v]) => [k, v * 2]))).habits.score, run([full]).habits.score);
assert.equal(run([full]).habits.score, 100);
assert.ok(BODY.every(a => run([full]).ar[a]) && run([full], W).body.score !== null);
assert.equal(run([{ ...full, sys: 170, dia: 100 }]).habits.score, 100); // Messwerte ändern das Verhalten nicht
assert.ok(!run([full], { ...W, sauna: 0 }).ar.sauna);
assert.equal(run([full], Object.fromEntries(Object.keys(W).map(k => [k, 0]))).habits.score, null);

// Hebel: höchstens zwei, größter zuerst, laufende Woche nur mit übrigen Tagen; der Gewinn trifft den neuen Score
const lev = (week, day) => levers(run([week]), { get: i => [week][i] }, day), ids = l => l.map(x => x.id);
assert.deepEqual(lev(full), []);
const noSleep = { ...full, ...Object.fromEntries(n(7).map(i => ['sn_' + i, undefined])), steps: n(4) }, l0 = lev(noSleep);
assert.deepEqual(ids(l0), ['sleep', 'steps']);
assert.match(l0[0].txt, /^6 Nächte mehr/);
assert.match(l0[1].txt, /3 Tage mehr$/);
assert.ok(Math.abs(run([{ ...noSleep, ...Object.fromEntries(n(6).map(i => ['sn_' + i, 2])) }]).habits.score - run([noSleep]).habits.score - l0[0].gain) <= 1);
assert.match(lev(noSleep, 5)[0].txt, /^2 Nächte mehr/); // Samstag, heutige Nacht fehlt noch
assert.deepEqual(ids(lev({ ...full, steps: n(5) }, 6)), ['steps']);
assert.deepEqual(lev({ ...full, steps: [0, 1, 6] }, 6), []); // Sonntag schon geschafft: nichts mehr zu holen
assert.match(lev({ ...full, ppl: [0, 1] })[0].txt, /^1 Krafteinheit mehr \(Leg-Day\)/);
assert.ok(lev({}).length === 2 && lev({ typ: 'krank' }).length === 0);

// Trend: Differenz zu gut erfassten Vorwochen, besondere Wochen bleiben außen vor
const tr = weeks => trend(W, { get: i => weeks[i], z, run: false }, 'habits');
assert.ok(tr([full, half]).d > 0);
assert.equal(tr([full]), null);
assert.equal(tr([full, { ...half, typ: 'urlaub' }]), null);

// Schlafzeiten: ohne Uhrzeiten kein Abzug; VO₂max im Schnitt von vier Wochen gegen die acht davor
assert.deepEqual([pt('shift', [{}]), pt('shift', [{ shift: 30 }]), pt('shift', [{ shift: 60 }]), pt('shift', [{ shift: 95 }])], [null, 100, 50, 0]);
const vo = (...v) => v.map(vo2 => ({ vo2 }));
assert.deepEqual([st('vo2', vo(40, 40, 40, 40, 40, 40)), st('vo2', vo(43, 43, 43, 43, 40, 40)), st('vo2', [...vo(38, 38, 38, 38), {}, {}, {}, {}, {}, { vo2: 42 }])], ['weak', 'better', 'worse']);
assert.equal(pt('vo2', vo(42, 38)), pt('vo2', vo(40, 40))); // einzelne Ausreißer zählen nicht

// Wiederholungen und Intensität
const kg = (gewicht, wdh, uebung = 'Kniebeuge') => Math.round(RULES.goalKg({ gewicht, wdh, uebung }) * 10) / 10;
assert.deepEqual([kg(95, 6), kg(80, ''), kg(0, 8), kg(80, 40)], [95, 80, 0, kg(80, 12)]);
assert.ok(kg(95, 1) < 95 && kg(85, 10) > 85);
const eq = (uebung, intens) => RULES.cardioEq({ uebung, min: '30:00', intens });
assert.deepEqual([eq('Basketball'), eq('Basketball', 'm'), eq('Basketball', 'i')], [30, 30, 60]);
assert.deepEqual([eq('Joggen draußen'), eq('Wandern'), eq('Wandern', 'i'), eq('Joggen draußen', 'm'), RULES.cardioEq({ min: '' })], [60, 30, 60, 30, 0]);

// Hochrechnung; ohne Geburtsjahr keine VO₂max-Wertung
assert.equal(minAt(95, 33, 33), 95);
assert.ok(minAt(95, 33, 65) < 95);
assert.ok(!calc(W, { get: () => ({}), z: { height: 180 } }).cs.some(c => c.id === 'vo2'));

// Tagesdaten → Wochenwerte: nicht erfasst (undefined) und nicht geschafft ([]) bleiben getrennt
const day = (d = {}) => ({ steps: NaN, sleepMin: NaN, dozen: 0, supps: 0, mob: 0, ...d });
const v = weekValues([day({ steps: 8000, sleepMin: 460, dozen: 0.8, supps: 1, mob: 10 }), day({ steps: 7999, sleepMin: 400, dozen: 0.79, supps: 0.75, mob: 9 }), day({ sleepMin: 300, check: true }), ...n(4).map(() => day())], { sys: 129.6, dia: 79.2, cardio: 0, liftKg: { Kniebeuge: 50 } });
assert.deepEqual([v.steps, v.essen, v.supps, v.m1, v.h2, v.sauna], [[0], [0], [0], [0], undefined, undefined]);
assert.deepEqual([v.sn_0, v.sn_1, v.sn_2, v.sn_3, v.mh, v.mod, v.sys, v.kr_Kniebeuge], [2, 1, 0, undefined, 1, undefined, 130, 50]);
const f = weekValues([day({ food: true, prot: true, alcFree: true }), day({ food: true, alcFree: true }), day({ alcFree: true }), ...n(4).map(() => day())]);
assert.deepEqual([f.prot, f.alc, v.alc], [[0], [0, 1], undefined]); // ohne eingetragenes Essen keine Aussage
assert.deepEqual(weekValues([day({ steps: 100 }), ...n(6).map(() => day())]).steps, []);
console.log('ok');
