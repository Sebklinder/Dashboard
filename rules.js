// Regeln, die Dashboard (index.html) und Cloud-Funktionen (functions/api/health.js) gleich rechnen müssen.
// Bewusst ohne import/export: im Browser als <script>, in den Functions per `import '../../rules.js'`.
globalThis.RULES = {
  STEPS_GOAL: 12000,                         // ab hier wird das Schritte-Habit abgehakt
  VOCAB_GOAL: 20,                            // Sprachtrainer: Antworten je Tag
  MED_GOAL: 20,                              // Medizintrainer: Antworten je Tag
  TRAINING_GOALS: { kraft: 120, cardio: 120 }, // Minuten je Woche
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
    // Pläne geben die Punkte, die Leistung verschiebt um einen; 10 nur, wenn alles gemacht ist
    const pts = week.length ? Math.max(1, Math.min(share > 0.999 ? 10 : 9, R.points10(share, 1) + (trend || 0))) : 0;
    return { plans, lifts, up, down, same, trend, share, pts, keyMissing: R.KEY_EXERCISES.filter(x => !done.has(x)) };
  },
  // Punkte 0–10 für die Spinnenmatrix: 10 erst bei erreichtem Ziel, 0 nur bei „gar nicht“ (1e-9 gegen Rundungsfehler)
  points10: (v, goal) => v > 0 ? Math.min(10, Math.max(1, Math.floor(v * 10 / goal + 1e-9))) : 0,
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
