// Regeln, die Dashboard (index.html) und Cloud-Funktionen (functions/api/health.js) gleich rechnen müssen.
// Bewusst ohne import/export: im Browser als <script>, in den Functions per `import '../../rules.js'`.
globalThis.RULES = {
  STEPS_GOAL: 8000,                          // ab hier wird das Schritte-Habit abgehakt
  VOCAB_GOAL: 20,                            // Sprachtrainer: Antworten je Tag
  MED_GOAL: 20,                              // Medizintrainer: Antworten je Tag
  TRAINING_GOALS: { kraft: 120, cardio: 150 }, // Minuten je Woche
  // Zielwerte je Kraftübung (Name wie in der Übungsauswahl). kg bei hand:true je Hand; unit = was im Feld „Wdh.“ steht.
  EXERCISE_GOALS: {
    'Kniebeuge':       { start: 40, kg: 95, reps: 6 },
    'Kreuzheben':      { start: 60, kg: 90, reps: 8 },
    'Schulterdrücken': { start: 15, kg: 22.5, reps: 6, hand: true },
    'Bankdrücken':     { start: 60, kg: 70, reps: 6 },
    'Lattziehen':      { start: 55, kg: 70, reps: 8 },
    'Farmers Walk':    { start: 16, kg: 24, reps: 40, unit: 'm', hand: true },
    'Step-ups':        { start: 0, kg: 15, reps: 8, unit: 'je Bein', hand: true },
    'Ausfallschritte': { start: 0, kg: 12.5, reps: 8, unit: 'je Bein', hand: true },
    'Einbeinstand (Augen zu)': { reps: 30, unit: 'Sek. je Bein' },
  },
  // Die drei Trainingspläne der Woche (Vorlagen im Sport-Bereich und Bewertung im Wochenrückblick)
  KRAFT_PLANS: {
    push: { label: 'Push-Day', exercises: ['Butterfly', 'Bankdrücken', 'Schrägbankdrücken', 'Trizepsdrücken', 'Seitheben', 'Schulterdrücken', 'Kettlebell', 'Farmers Walk', 'Einbeinstand (Augen zu)'] },
    pull: { label: 'Pull-Day', exercises: ['Lattziehen', 'Rudern Kabel', 'T-Bar Rudern', 'Langhantelrudern', 'Bizepscurls', 'Überzieher', 'Kopenhagen Plank', 'Russian Twist', 'Bauchpresse'] },
    legs: { label: 'Leg-Day', exercises: ['Kniebeuge', 'Beinpress', 'Kreuzheben', 'RDLs', 'Wadenpresse', 'Step-ups', 'Ausfallschritte', 'Bulgarian Split Squats', 'Bauchpresse', 'Kopenhagen Plank', 'Russian Twist', 'Beinheben'] }, // die letzten vier = Core-Workout
  },
  // Gleichwertige Übungen: erfüllen den Plan, werden bei der Leistung aber getrennt verglichen
  PLAN_ALIAS: { 'Wadenheben': 'Wadenpresse', 'Seitplank Bein anziehen': 'Kopenhagen Plank', 'Einbeinstand (Augen offen)': 'Einbeinstand (Augen zu)', 'Farmers Carry': 'Farmers Walk', 'Kurzhantel Rudern': 'Rudern Kabel' },
  // Schlüsselübungen für Longevity und Alltag
  KEY_EXERCISES: ['Bankdrücken', 'Schulterdrücken', 'Kniebeuge', 'Lattziehen', 'Farmers Walk', 'Ausfallschritte', 'Einbeinstand (Augen zu)', 'Step-ups', 'Kreuzheben', 'RDLs', 'Rudern Kabel', 'Kopenhagen Plank'],
  // Leistung zweier Einträge derselben Übung: 1 gesteigert, 0 gleich, -1 schwächer, null = nicht vergleichbar
  compareLift(a, b, unit = 'Wdh.') {
    const [ka, ra, kb, rb] = [a.gewicht, a.wdh, b.gewicht, b.wdh].map(v => parseFloat(v) || 0);
    const dir = (x, y) => x && y ? (x > y * 1.01 ? 1 : x < y * 0.99 ? -1 : 0) : null;
    if (unit.startsWith('Sek') || (!ka && !kb)) return dir(ra, rb);
    // Nur einmal Gewicht: bei Übungen, die ohne Zusatzgewicht beginnen, ein echter Unterschied, sonst fehlt die Angabe
    if (!ka || !kb) return /je (Bein|Seite)/.test(unit) && ra && rb ? (ka ? 1 : -1) : null;
    if (!ra || !rb) return dir(ka, kb);
    return unit === 'm' ? dir(ka * ra, kb * rb) : dir(ka * (1 + ra / 30), kb * (1 + rb / 30)); // geschätztes 1RM (Epley)
  },
  // Einbeinstand: Sekunden der schwächeren Seite; fehlt eine Seite, zählt die andere
  weakerLeg: (re, li) => { const v = [re, li].map(parseFloat).filter(x => x > 0); return v.length ? String(Math.min(...v)) : ''; },
  // Kraftwoche: welche Pläne liefen, was fehlt, Leistung gegen den jeweils letzten Eintrag vor der Woche
  kraftWeek(entries, from, to, unitOf = () => 'Wdh.') {
    const R = globalThis.RULES, sid = e => e.trainingId || e.date, has = e => !!(e.gewicht || e.saetze || e.wdh);
    const all = entries.filter(e => e.date >= from && e.date <= to), filled = new Set(all.filter(has).map(sid));
    // Aus der Vorlage stehen gelassene Zeilen ohne Werte gelten als nicht gemacht – außer die ganze Einheit hat keine Werte
    const week = all.filter(e => has(e) || !filled.has(sid(e)));
    const done = new Set(week.flatMap(e => [e.uebung, R.PLAN_ALIAS[e.uebung]]));
    const plans = Object.values(R.KRAFT_PLANS).map(({ label, exercises }) => {
      const missing = exercises.filter(x => !done.has(x)), share = 1 - missing.length / exercises.length;
      return { label, missing, total: exercises.length, share: share > 0.34 ? share : 0 }; // bis zu ein Drittel sind nur Überschneidungen mit anderen Plänen
    });
    const lifts = [...new Set(week.map(e => e.uebung))].map(uebung => {
      const unit = unitOf(uebung), before = entries.filter(e => e.uebung === uebung && e.date < from && has(e));
      const prev = before.length ? before.reduce((a, b) => b.date >= a.date ? b : a) : null;
      const now = week.filter(e => e.uebung === uebung).reduce((a, b) => R.compareLift(b, a, unit) > 0 ? b : a);
      return { uebung, now, prev, key: R.KEY_EXERCISES.includes(uebung), dir: prev ? R.compareLift(now, prev, unit) : null };
    });
    const up = lifts.filter(l => l.dir > 0).length, down = lifts.filter(l => l.dir < 0).length, same = lifts.filter(l => l.dir === 0).length;
    const trend = up + down + same ? Math.sign(up - down) : null;
    const share = plans.reduce((s, p) => s + p.share, 0) / plans.length;
    return { plans, lifts, up, down, same, trend, share, keyMissing: R.KEY_EXERCISES.filter(x => !done.has(x)) };
  },
  // Schlafdauer in Minuten: 7:30–9 h voll, bis 1 h daneben halb
  nightPart: m => m >= 450 && m <= 540 ? 1 : m >= 390 && m <= 600 ? 0.5 : 0,
  // Schlafwoche: Dauer 7:30–9 h (halbe Wertung bis 1 h daneben), Regelmäßigkeit der Zeiten, Effizienz. Anteile 0–1.
  // Ohne Uhrzeiten zählt nur die Dauer; null = nicht messbar.
  sleepWeek(nights) {
    const R = globalThis.RULES, list = nights.filter(n => n.sleepMin > 0);
    const part = R.nightPart;
    const clock = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? (m[1] * 60 + +m[2] + 720) % 1440 : null; }; // ab 12 Uhr gezählt, damit Mitternacht nicht trennt
    const avg = R.avg, timed = list.map(n => ({ m: +n.sleepMin, bed: clock(n.bedAt), up: clock(n.upAt) })).filter(n => n.bed != null && n.up != null && n.bed !== n.up);
    const dev = k => { const v = timed.map(n => n[k]), m = avg(v); return avg(v.map(x => Math.abs(x - m))); };
    const shift = timed.length >= 3 ? Math.max(dev('bed'), dev('up')) : null;
    const eff = avg(timed.map(n => Math.min(1, n.m / ((n.up - n.bed + 1440) % 1440))));
    const parts = [[0.5, list.reduce((s, n) => s + part(+n.sleepMin), 0) / 7], [0.25, shift == null ? null : shift <= 30 ? 1 : shift <= 60 ? 0.5 : 0], [0.25, eff == null ? null : eff >= 0.85 ? 1 : eff >= 0.75 ? 0.5 : 0]].filter(p => p[1] != null);
    const share = list.length ? Math.max(0.01, parts.reduce((s, [w, v]) => s + w * v, 0) / parts.reduce((s, [w]) => s + w, 0)) : 0;
    return { n: list.length, good: list.filter(n => part(+n.sleepMin) === 1).length, shift, eff, share };
  },
  // Saunawoche: Besuche und Güte der Gänge: 80–89 °C 20 min, ab 90 °C 16 min je Gang
  saunaWeek(entries) {
    const rounds = entries.map(e => { const n = Math.max(1, parseInt(e.gaenge) || 1), min = parseFloat(e.min) / n, t = parseFloat(e.temp); return { n, ok: min >= (t >= 90 ? 16 : t >= 80 ? 20 : Infinity) }; });
    const total = rounds.reduce((s, r) => s + r.n, 0), ok = rounds.reduce((s, r) => s + (r.ok ? r.n : 0), 0), visits = new Set(entries.map(e => e.date)).size;
    return { visits, total, ok, noTemp: entries.filter(e => !(parseFloat(e.temp) > 0)).length };
  },
  // Cardio-Eintrag intensiv? Eigene Angabe zählt, sonst entscheidet die Sportart (Wandern, Radfahren und Basketball ohne Angabe gelten als moderat)
  isIntense: e => e.intens ? e.intens === 'i' : /jogg|laufen|rennen|fußball|skierg|rudererg|airbike|hiit|intervall|seilspringen/i.test(e.uebung || ''),
  // Minuten fürs Wochenziel: intensive zählen doppelt (WHO: 75 intensive entsprechen 150 moderaten)
  cardioEq: e => (globalThis.RULES.parseDur(e.min) || 0) * (globalThis.RULES.isIntense(e) ? 2 : 1),
  // Gewicht auf die Ziel-Wiederholungen der Übung umgerechnet (Epley, höchstens 12 Wdh., darüber wird die Formel ungenau); ohne Wdh. zählt das Gewicht selbst
  goalKg(e) {
    const kg = parseFloat(e.gewicht) || 0, reps = Math.min(12, parseFloat(e.wdh) || 0), g = globalThis.RULES.EXERCISE_GOALS[e.uebung];
    return kg && reps && g ? kg * (1 + reps / 30) / (1 + g.reps / 30) : kg;
  },
  avg: v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : null,
  // Entwicklung gegen früher; dir +1 = mehr ist besser, -1 = weniger ist besser; 1 besser, 0 stabil, -1 schlechter, null = kein Vergleich
  trendOf: (now, base, dir, thr) => now == null || base == null ? null : Math.abs(now - base) < thr ? 0 : Math.sign((now - base) * dir),
  // Krankheitsphasen der 365 Tage bis `to`: Tage mit Krankheit oder Fieber, höchstens 3 Tage auseinander = eine Phase
  sickStats(days, to) {
    const num = d => Date.parse(d + 'T12:00:00Z') / 864e5, year = days.filter(d => d.date <= to && num(to) - num(d.date) < 365).sort((a, b) => a.date.localeCompare(b.date));
    const sick = year.filter(d => d.sick || parseFloat(d.temp) >= 38), phases = [];
    sick.forEach(d => {
      const p = phases[phases.length - 1];
      if (p && num(d.date) - num(p.to) <= 3) { p.to = d.date; p.days++; } else phases.push({ from: d.date, to: d.date, days: 1 });
    });
    const meds = year.filter(d => d.meds);
    return { phases, days: sick.length, medDays: meds.length, medSick: meds.filter(d => phases.some(p => d.date >= p.from && d.date <= p.to)).length,
      every: phases.length > 1 ? (num(phases[phases.length - 1].from) - num(phases[0].from)) / (phases.length - 1) : null };
  },
  // Tage mit mindestens zwei Infektzeichen (Ruhepuls +5, HRV −15 % gegen die 28 Tage davor, Temperatur ab 37,5) oder Fieber
  infectSigns(days, from, to) {
    const num = d => Date.parse(d + 'T12:00:00Z') / 864e5;
    return days.filter(d => d.date >= from && d.date <= to).map(d => {
      const base = k => { const v = days.filter(x => x.date < d.date && num(d.date) - num(x.date) <= 28 && !x.sick).map(x => parseFloat(x[k])).filter(x => x > 0); return v.length >= 7 ? globalThis.RULES.avg(v) : null; };
      const rhr = parseFloat(d.rhr), hrv = parseFloat(d.hrv), temp = parseFloat(d.temp), br = base('rhr'), bh = base('hrv'), signs = [];
      if (br && rhr >= br + 5) signs.push(`Ruhepuls ${Math.round(rhr)} (+${Math.round(rhr - br)})`);
      if (bh && hrv > 0 && hrv <= bh * 0.85) signs.push(`HRV ${Math.round(hrv)} (−${Math.round((1 - hrv / bh) * 100)} %)`);
      if (temp >= 37.5) signs.push(`Temperatur ${String(temp).replace('.', ',')} °C`);
      return { date: d.date, signs, sick: !!d.sick, hit: signs.length >= 2 || temp >= 38 };
    }).filter(x => x.hit);
  },
  // Dauer-Eingaben in Dezimalminuten – "mm:ss" oder reine Minutenzahl (Alt-Einträge); leer/ungültig = null
  parseDur(v) {
    if (v === undefined || v === null || v === '') return null;
    v = String(v).trim();
    if (v.includes(':')) {
      const [m, s] = v.split(':');
      return (parseInt(m) || 0) + (parseInt(s) || 0) / 60;
    }
    const n = parseFloat(v);
    return isNaN(n) ? null : n;
  },
};
