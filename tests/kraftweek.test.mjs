// Selbsttest: node tests/kraftweek.test.mjs – Kraftwoche: Pläne und Leistung
import assert from 'node:assert';
import '../rules.js';

const { KRAFT_PLANS: P, compareLift: cmp, kraftWeek } = RULES;
const from = '2026-12-21', to = '2026-12-27';
const plan = (key, date, v = {}) => P[key].exercises.map(uebung => ({ uebung, date, trainingId: key + date, gewicht: '40', saetze: '3', wdh: '10', ...v }));
const week = e => kraftWeek(e, from, to);
const before = [...plan('push', '2026-12-15'), ...plan('pull', '2026-12-16'), ...plan('legs', '2026-12-17')];
const full = v => [...plan('push', '2026-12-21', v), ...plan('pull', '2026-12-23', v), ...plan('legs', '2026-12-25', v)];

// Leistung
assert.equal(cmp({ gewicht: '42.5', wdh: '10' }, { gewicht: '40', wdh: '10' }), 1);
assert.equal(cmp({ gewicht: '40', wdh: '10' }, { gewicht: '40', wdh: '10' }), 0);
assert.equal(cmp({ gewicht: '40', wdh: '8' }, { gewicht: '40', wdh: '10' }), -1);
assert.equal(cmp({ gewicht: '', wdh: '10' }, { gewicht: '40', wdh: '10' }), null); // Gewicht vergessen ist kein Abfall
assert.equal(cmp({ gewicht: '5', wdh: '8' }, { gewicht: '', wdh: '8' }, 'je Bein'), 1);
assert.equal(cmp({ wdh: '25' }, { wdh: '30' }, 'Sek. je Bein'), -1);
assert.equal(cmp({ gewicht: '24', wdh: '40' }, { gewicht: '24', wdh: '30' }, 'm'), 1);

// Einbeinstand rechts/links: die schwächere Seite zählt
assert.deepEqual([['30', '25'], ['30', ''], [undefined, '9'], ['', '']].map(p => RULES.weakerLeg(...p)), ['25', '30', '9', '']);

// Wochenanteil und Trend
assert.equal(week([]).share, 0);
assert.equal(week(full()).share, 1);
assert.equal(week([...before, ...full()]).trend, 0);
assert.equal(week([...before, ...full({ gewicht: '35' })]).trend, -1);
assert.equal(week([...before, ...full({ gewicht: '45' })]).trend, 1);
const noLegs = week([...plan('push', from), ...plan('pull', to)]);
assert.deepEqual(noLegs.plans.map(p => p.share > 0), [true, true, false]);
assert.ok(noLegs.keyMissing.includes('Kniebeuge'));

// Leer gelassene Vorlagenzeilen fehlen; eine Einheit ganz ohne Werte zählt
const partly = plan('push', from).map((e, i) => i ? e : { ...e, gewicht: '', saetze: '', wdh: '' });
assert.deepEqual(week(partly).plans[0].missing, ['Butterfly']);
assert.equal(week(plan('push', from, { gewicht: '', saetze: '', wdh: '' })).plans[0].share, 1);
// Früherer Name erfüllt den Plan
assert.ok(!week([{ uebung: 'Wadenheben', date: from, wdh: '10' }]).plans[2].missing.includes('Wadenpresse'));
console.log('ok');
