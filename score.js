// Longevity-Wochenscore (0–100): reine Rechenlogik ohne Oberfläche und Speicher, Regeln siehe
// docs/superpowers/specs/2026-12-29-spinnenmatrix-design.md, Nachtrag 3. Wie rules.js ohne import/export; rules.js muss vorher geladen sein.
// Einstieg: calc(w, x) mit w = Gewichte je Bereich und
// x = { get: i => Werte der Woche vor i Wochen (0 = diese), z: Ziele mit 85, run: true, solange die Woche läuft }
globalThis.SCORE = (() => {
  const R = globalThis.RULES;
  const AREAS = { sleep: 'Schlaf', kraft: 'Krafttraining', cardio: 'Cardio', food: 'Ernährung', vital: 'Vitalwerte', out: 'Bewegung draußen', social: 'Social', mobility: 'Mobility', sauna: 'Sauna', mental: 'Mental Health' };
  const WEIGHTS = { sleep: 22, kraft: 17, cardio: 15, food: 12, vital: 12, out: 7, social: 6, mobility: 5, sauna: 2, mental: 2 }; // Startwerte, in der App änderbar
  const PTS = { worse: 30, weak: 40, done: 50, good: 85, better: 100, goal: 100, yes: 100, open: 0, none: 0, neutral: null };
  const GOOD = 0.8, BP = [130, 80], RHR = 60; // „gut“ ab 80 % des Ziels; Zielbereiche unter 130/80 und höchstens 60
  const HABITS = [ // [id, Bereich, Name, Zieltage, Anteil]
    ['steps', 'out', `${R.STEPS_GOAL.toLocaleString('de-DE')} Schritte`, 7, 4],
    ['h2', 'out', 'Draußen bewegt', 7, 4],
    ['essen', 'food', 'Daily Dozen ab 80 %', 7, 4],
    ['supps', 'food', 'Supplemente komplett', 7, 2],
    ['m1', 'mobility', '10 Minuten Mobility', 5, 4],
    ['h3', 'social', 'Freunde getroffen', 1, 4],
    ['sauna', 'sauna', 'Sauna', 3, 4],
  ];
  const STAGES = { open: ['○', 'noch offen'], none: ['○', 'nicht geschafft'], worse: ['▼', 'verschlechtert'], weak: ['＝', 'gleichbleibend, noch unter Ziel'], done: ['✓', 'gemacht'],
    good: ['＝', 'gleichbleibend gut'], better: ['▲', 'verbessert'], goal: ['★', 'im Zielbereich'], neutral: ['–', 'neutral'], yes: ['✓', 'eingetragen'] };
  // Was mit 85 noch gehen soll. o2 = Sauerstoffbedarf in ml/kg/min, kg = Last, ref = Übung, an der es hängt
  const ABILITIES = [
    { name: 'Einkäufe ohne Fahrstuhl in den ersten Stock tragen', ref: 'Kniebeuge' },
    { name: 'Eine Getränkekiste (ca. 17 kg) anheben', kg: 17 },
    { name: 'Uneingeschränkt wandern', o2: 18.55 },
    { name: 'Uneingeschränkt radeln', o2: 20.3 },
  ];
  const VO2_START = 40;
  const has = x => x !== null && x !== undefined, clamp = x => Math.max(0, Math.min(1, x)), ln = (x, good, bad) => (bad - x) / (bad - good);
  const fmt = (n, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d });

  // ---- Hochrechnung bis 85 ----
  const DEC = [[20, 0.03], [30, 0.06], [40, 0.08], [50, 0.12], [60, 0.16], [70, 0.2]]; // Ausdauerverlust je Jahrzehnt
  const left = (age, endurance, to = 85) => {
    let q = 1;
    for (let y = age; y < to; y++) q *= endurance ? Math.pow(1 - DEC.filter(d => d[0] <= Math.max(20, y)).pop()[1], 0.1) : y < 50 ? 0.995 : y < 70 ? 0.98 : 0.965;
    return q;
  };
  const minAt = (g, base, age) => Math.round(g * left(Math.min(base, age), false, age) / 2.5) * 2.5;
  const ageOf = z => { const a = z.birth ? new Date().getFullYear() - z.birth : null; return a >= 18 && a < 85 ? a : null; };
  const need = (a, age) => a.o2 ? a.o2 / 0.8 / left(age, true) : a.kg / left(age, false);
  const vo2Goal = z => { const a = ageOf(z); return a ? Math.max(...ABILITIES.filter(b => b.o2).map(b => need(b, a))) : null; };
  // Gewertete Übungen: alle mit Zielgewicht aus rules.js (Farmers Walk zählt nach Strecke und bleibt außen vor); Einheit = Plan, in dem sie stehen
  const lifts = z => {
    const age = ageOf(z), plans = Object.values(R.KRAFT_PLANS);
    return Object.entries(R.EXERCISE_GOALS).filter(([, g]) => g.kg && g.unit !== 'm').map(([name, g]) => ({
      name, start: g.start, full: g.kg, bw: g.start === 0, u: plans.findIndex(p => p.exercises.includes(name)), goal: age && g.start ? minAt(g.kg, z.base || age, age) : g.kg,
    }));
  };

  // ---- Werte einer Woche aus den Tagesdaten ----
  // days: 7 Tage Mo–So { steps, outside, sleepMin, dozen (Anteil 0–1), supps (Anteil 0–1), mob (Minuten), social, sauna, check }
  // more: { units: Pläne 0–2, liftKg: { Übung: kg }, cardio (Minuten), kg, waist, sys, dia, rhr, hrv, vo2, typ }
  // Ergebnis: undefined = nichts erfasst, [] = erfasst, aber an keinem Tag geschafft
  function weekValues(days, more = {}) {
    const idx = (seen, hit = seen) => days.some(seen) ? days.flatMap((d, i) => hit(d) ? [i] : []) : undefined;
    const { liftKg = {}, cardio, units, ...rest } = more, round = v => has(v) ? Math.round(v) : v;
    const v = {
      ...rest, sys: round(rest.sys), dia: round(rest.dia), rhr: round(rest.rhr), hrv: round(rest.hrv), ppl: units,
      steps: idx(d => d.steps > 0, d => d.steps >= R.STEPS_GOAL), h2: idx(d => d.outside),
      essen: idx(d => d.dozen > 0, d => d.dozen >= 0.8 - 1e-9), supps: idx(d => d.supps > 0, d => d.supps >= 1),
      m1: idx(d => d.mob > 0, d => d.mob >= 10), h3: idx(d => d.social), sauna: idx(d => d.sauna),
      mh: days.some(d => d.check) ? 1 : undefined, mod: cardio || undefined,
    };
    days.forEach((d, i) => { if (d.sleepMin > 0) v['sn_' + i] = R.nightPart(d.sleepMin) * 2; });
    for (const k in liftKg) v['kr_' + k] = liftKg[k];
    return v;
  }

  // ---- Disziplinen ---- a Bereich, n Name, r Anteil im Bereich, t Art, g Ziel, tol ab wann ein Unterschied zählt,
  // acc sammelt sich über die Woche, hold Zielbereich ab, over mehr als das Ziel = verbessert, carry gilt vier Wochen
  function crits(w, z) {
    const vg = vo2Goal(z), L = lifts(z), one = { r: 1, a: 'vital', carry: 1 };
    return [
      { id: 'ppl', a: 'kraft', n: 'Push, Pull, Beine', r: 12, t: 'units', acc: 1, tol: 0.05 },
      ...L.map(k => ({ id: 'kr_' + k.name, a: 'kraft', n: k.name, r: 4 / L.filter(l => l.u === k.u).length, t: 'one', g: k.goal, tol: 0.01, start: k.start, bw: k.bw, unit: ' kg' })),
      { id: 'cardio', a: 'cardio', n: 'Wochenzeit', r: 1, t: 'min', acc: 1, tol: 0.05, g: R.TRAINING_GOALS.cardio },
      ...HABITS.map(([id, a, n, g, r]) => ({ id, a, n, g, r, t: 'days', acc: 1, tol: 0.05, hold: a === 'food' ? 0.8 : 1, over: a === 'social' })),
      { id: 'sleep', a: 'sleep', n: 'Nächte', r: 1, t: 'nights', acc: 1, tol: 0.05, hold: 0.85 },
      { id: 'mh', a: 'mental', n: 'Eintragungen gemacht', r: 1, t: 'yn' },
      { ...one, id: 'waist', n: 'Bauchumfang', t: 'body', tol: 0.035 },
      { ...one, id: 'bmi', n: 'Gewicht und BMI', t: 'body', tol: 0.05 },
      { ...one, id: 'bp', n: 'Blutdruck', t: 'bp', tol: 0.15 },
      { ...one, id: 'rhr', n: 'Ruhepuls', t: 'rhr', g: RHR, tol: 0.15 },
      { ...one, id: 'hrv', n: 'HRV', t: 'hrv', tol: 0.1 },
      ...(vg ? [{ ...one, id: 'vo2', n: 'VO₂max', t: 'one', g: vg, tol: 0.9 / vg, start: VO2_START, unit: '' }] : []),
    ].filter(c => w[c.a] > 0);
  }

  // Bauch und Gewicht einer Woche, Fehlendes aus den vier Wochen davor. Der BMI zählt nie schlechter als der Bauchumfang.
  function bodyOf(x, i) {
    const ht = x.z.height, last = k => { for (let j = i; j <= i + 4; j++) { const y = x.get(j)?.[k]; if (y) return y; } return null; };
    const kg = last('kg'), wa = last('waist'), b = { bmi: kg && ht ? kg / (ht / 100) ** 2 : null, whtr: wa && ht ? wa / ht : null };
    b.cw = b.whtr ? ln(b.whtr, 0.5, 0.65) : null;
    b.bc = b.bmi && b.whtr ? Math.max(ln(b.bmi, 25, 35), b.cw) : null;
    return b;
  }

  // Messwert einer Woche: q = Zielerfüllung 0–1, c = Vergleichswert, zero = nicht geschafft, only = erfasst, aber nicht bewertbar
  function meas(c, x, i) {
    const v = x.get(i);
    if (!v) return null;
    if (c.t === 'body') {
      const w = c.id === 'waist';
      if (!(w ? v.waist : v.kg)) return null;
      const b = bodyOf(x, i), y = w ? b.cw : b.bc;
      const txt = w ? `${fmt(v.waist)} cm, das ${fmt(b.whtr, 2)}-Fache deiner Größe` : `${fmt(v.kg)} kg, BMI ${fmt(b.bmi)}${b.whtr ? '' : ', Bauchumfang fehlt noch'}`;
      return y === null ? { only: 1, txt } : { q: clamp(y), c: y, txt };
    }
    if (c.t === 'rhr') { const y = ln(v.rhr, c.g, c.g + 20); return v.rhr ? { q: clamp(y), c: y, txt: `${fmt(v.rhr)} Schläge pro Minute` } : null; }
    if (c.t === 'hrv') return v.hrv ? { q: 0, c: v.hrv, txt: `${fmt(v.hrv)} ms` } : null;
    if (c.t === 'yn') return v.mh ? { q: 1, c: 0, yes: 1, txt: 'Diese Woche eingetragen' } : null;
    if (c.t === 'nights') {
      const e = Array.from({ length: 7 }, (_, d) => v['sn_' + d]).filter(has), n = g => e.filter(y => y === g).length;
      if (!e.length) return null;
      const q = e.reduce((a, b) => a + b, 0) / 14;
      return { q, c: q, txt: `${n(2)} gut, ${n(1)} mittel, ${n(0)} schlecht${e.length < 7 ? `, ${7 - e.length} nicht erfasst` : ''}` };
    }
    if (c.t === 'units') {
      if (!v.ppl) return null;
      const n = v.ppl.length, names = Object.values(R.KRAFT_PLANS).map(p => p.label);
      return { q: n / 3, c: n / 3, zero: !n, txt: `${n} von 3 Einheiten${n ? ` (${v.ppl.map(u => names[u]).join(', ')})` : ''}` };
    }
    if (c.t === 'bp') {
      if (!v.sys || !v.dia) return null;
      const m = Math.min(ln(v.sys, BP[0], BP[0] + 20), ln(v.dia, BP[1], BP[1] + 15));
      return { q: v.sys < BP[0] && v.dia < BP[1] ? 1 : Math.min(0.99, clamp(m)), c: m, txt: `${v.sys}/${v.dia}` };
    }
    if (c.t === 'min') { const q = Math.min(1, v.mod / c.g); return has(v.mod) ? { q, c: q, zero: !v.mod, txt: `${fmt(v.mod, 0)} von ${c.g} min` } : null; }
    const y = v[c.id];
    if (!has(y)) return null;
    if (c.t === 'days') {
      const n = y.length, q = Math.min(1, n / c.g);
      return { q, c: q, n, zero: !n, txt: c.over ? `${n}-mal` : `${n} von ${c.g} Tagen` };
    }
    return { q: Math.min(1, y / c.g), c: y / c.g, zero: !y && !c.bw, txt: `${fmt(y)} von ${fmt(c.g, c.unit ? 1 : 0)}${c.unit}` };
  }

  const neutral = (c, v) => !!v?.typ && (v.typ === 'leicht' ? c.a === 'kraft' || c.a === 'cardio' : true);
  function stage(c, x) {
    let i = 0, m = meas(c, x, 0);
    if (!m && c.carry) for (let j = 1; j <= 4 && !m; j++) if ((m = meas(c, x, j))) i = j;
    const nt = neutral(c, x.get(0)), S = (st, why = '') => ({ st, m, why, p: PTS[st] });
    if (!m) return S(nt ? 'neutral' : 'open');
    const old = i ? ' Letzte Messung, gilt vier Wochen.' : '';
    if (m.zero) return S(nt ? 'neutral' : 'none');
    if (m.only) return S('done', old);
    if (m.yes) return S('yes');
    if (c.over && m.q >= 1) return m.n > c.g ? S('better', ` Mehr als dein Ziel von ${c.g}-mal.`) : S('good', ' Ziel erreicht. Mehr zählt als verbessert.');
    if (m.q >= (c.hold || 1) - 1e-9) return S('goal', old);
    const h = [];
    for (let j = i + 1; j <= i + 4; j++) {
      const y = neutral(c, x.get(j)) ? null : meas(c, x, j);
      if (y && !y.only) h.push(y.c);
    }
    if (!h.length && c.start) h.push(c.start / c.g);
    if (!h.length) return S('done', ' Noch kein Vergleichswert.' + old);
    const b = R.avg(h);
    if (c.t === 'hrv') {
      const q = m.c / b - 1, w = ` Dein Schnitt: ${fmt(b, 0)} ms.`;
      return q < -c.tol - 1e-9 ? S(nt ? 'neutral' : 'worse', w + old) : S(q > c.tol ? 'better' : 'goal', w + old);
    }
    // Wer noch mindestens 80 % erreicht, darf bei Wochensummen etwa einen Tag verlieren
    const d = m.c - b, good = m.q >= GOOD, st = d > c.tol ? 'better' : d < -(c.acc && good ? 0.201 : c.tol) ? 'worse' : good ? 'good' : 'weak';
    const ref = c.t === 'one' ? ` Vorher ${fmt(b * c.g)}.` : ['bp', 'body', 'rhr', 'nights'].includes(c.t) ? '' : ` Vorher im Schnitt ${fmt(b * 100, 0)} % des Ziels, jetzt ${fmt(m.c * 100, 0)} %.`;
    const low = st === 'worse' || st === 'weak';
    if (nt && low) return S('neutral', ref);
    if (x.run && c.acc && low) return S('done', ref + ' Die Woche läuft noch, verglichen wird am Ende.');
    return S(st, ref + old);
  }

  // score: Gesamtwert oder null ohne Eintrag; avg: Schnitt nur über Eingetragenes; share: eingetragener Anteil nach Gewicht; ar: je Bereich
  function calc(w, x) {
    const cs = crits(w, x.z), sum = {}, ar = {};
    cs.forEach(c => sum[c.a] = (sum[c.a] || 0) + c.r);
    const total = Object.keys(sum).reduce((t, a) => t + w[a], 0);
    let got = 0, max = 0, seen = 0, n = 0;
    for (const a in sum) ar[a] = { got: 0, max: 0, n: 0, weight: w[a] / total * 100 };
    cs.forEach(c => {
      const A = ar[c.a], part = A.weight * c.r / sum[c.a];
      c.res = stage(c, x);
      if (c.res.p === null) return;
      got += c.res.p / 100 * part; max += part; A.got += c.res.p / 100 * part; A.max += part;
      if (c.res.st !== 'open') { n++; A.n++; seen += part; }
    });
    for (const a in ar) ar[a].pts = ar[a].max ? Math.round(ar[a].got / ar[a].max * 100) : null; // null = neutral
    return { cs, ar, n, of: cs.filter(c => c.res.p !== null).length, share: max ? seen / max : 0, avg: seen ? got / seen * 100 : null, score: n && max ? Math.round(got / max * 100) : null };
  }

  // Differenz zum Schnitt der bis zu vier Vorwochen, die mindestens zur Hälfte eingetragen sind; null = kein Vergleich
  function trend(w, x) {
    const at = k => calc(w, { get: i => x.get(i + k), z: x.z, run: x.run && !k }), now = at(0);
    if (now.score === null || now.share < (x.run ? 0.9 : 0.5) || x.get(0)?.typ) return null;
    const old = [1, 2, 3, 4].filter(k => !x.get(k)?.typ).map(at).filter(r => r.score !== null && r.share >= 0.5).map(r => r.score);
    return old.length ? { d: Math.round(now.score - R.avg(old)), n: old.length } : null;
  }

  // Nähe zu den Zielen mit 85 (0–1), getrennt vom Score; kgOf = aktuelles Gewicht je Übung
  function near(z, kgOf, vo2) {
    const vg = vo2Goal(z);
    return { kraft: R.avg(lifts(z).filter(k => !k.bw).map(k => Math.min(1, (kgOf[k.name] ?? k.start) / k.goal))), vo2: vg ? Math.min(1, (vo2 || VO2_START) / vg) : null };
  }

  // Hinweise zu auffälligen Wochenwerten, keine Diagnose
  const bpHint = (a, b) => !a || !b ? '' : a >= 180 || b >= 110 ? 'Sehr hoch. Ruh dich aus und miss noch einmal. Bleibt der Wert so hoch, lass ihn noch heute ärztlich abklären. Bei Brustschmerz, Atemnot, Lähmung, Sprach- oder Sehstörungen ruf sofort 112.'
    : a >= 135 || b >= 85 ? 'Im Schnitt mehrerer Tage zu Hause gilt das als Bluthochdruck. Lass es ärztlich abklären.' : a < 100 || b < 60 ? 'Das ist eher niedrig. Bei Schwindel oder Schwäche sprich mit deiner Ärztin oder deinem Arzt.' : '';
  const rhrHint = a => !a ? '' : a > 100 ? 'Dauerhaft über 100 in Ruhe solltest du ärztlich abklären lassen.' : a < 50 ? 'Bei gut Trainierten ist das oft unbedenklich. Bei Schwindel oder Müdigkeit lass es ärztlich abklären.' : '';

  return { AREAS, WEIGHTS, PTS, STAGES, ABILITIES, BP, VO2_START, weekValues, calc, trend, near, lifts, left, minAt, ageOf, need, vo2Goal, bpHint, rhrHint, fmt };
})();
