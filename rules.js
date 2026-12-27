// Regeln, die Dashboard (index.html) und Cloud-Funktionen (functions/api/health.js) gleich rechnen müssen.
// Bewusst ohne import/export: im Browser als <script>, in den Functions per `import '../../rules.js'`.
globalThis.RULES = {
  STEPS_GOAL: 12000,                         // ab hier wird das Schritte-Habit abgehakt
  VOCAB_GOAL: 20,                            // Sprachtrainer: Antworten je Tag
  MED_GOAL: 20,                              // Medizintrainer: Antworten je Tag
  TRAINING_GOALS: { kraft: 120, cardio: 120 }, // Minuten je Woche
  // Zielwerte je Kraftübung (Name wie in der Übungsauswahl). kg bei hand:true je Hand; unit = was im Feld „Wdh.“ steht.
  EXERCISE_GOALS: {
    'Kniebeuge':       { start: 40, kg: 95, sets: 3, reps: 6 },
    'Kreuzheben':      { start: 60, kg: 90, sets: 3, reps: 8 },
    'Schulterdrücken': { start: 15, kg: 22.5, sets: 3, reps: 6, hand: true },
    'Bankdrücken':     { start: 60, kg: 70, sets: 3, reps: 6 },
    'Lattziehen':      { start: 55, kg: 70, sets: 3, reps: 8 },
    'Farmers Walk':    { start: 16, kg: 24, reps: 40, unit: 'm', hand: true },
    'Step-ups':        { start: 0, kg: 15, reps: 8, unit: 'je Bein', hand: true, startNote: 'niedrige Stufe', goalNote: 'kniehoch' },
    'Ausfallschritte': { start: 0, kg: 12.5, reps: 8, unit: 'je Bein', hand: true },
    'Einbeinstand (Augen zu)': { reps: 30, unit: 'Sek. je Bein', startNote: 'Augen offen' },
  },
  // Stand = bester Satz des letzten Trainingstags mit dieser Übung; ohne Gewicht zählt nur, wo man ohne Gewicht beginnt
  goalStatus(goal, entries) {
    const num = v => parseFloat(v) || 0;
    const valid = entries.filter(e => num(e.gewicht) || (!goal.start && num(e.wdh)));
    const last = valid.reduce((d, e) => (e.date > d ? e.date : d), '');
    const cur = valid.filter(e => e.date === last)
      .sort((a, b) => num(b.gewicht) - num(a.gewicht) || num(b.wdh) - num(a.wdh))[0] || null;
    const kg = Math.max(0, (goal.kg || 0) - (cur ? num(cur.gewicht) : goal.start || 0));
    const repsOk = !!cur && num(cur.wdh) >= goal.reps && num(cur.saetze) >= (goal.sets || 0);
    const pct = !cur ? 0 : goal.kg ? (num(cur.gewicht) - goal.start) / (goal.kg - goal.start) * 100 : num(cur.wdh) / goal.reps * 100;
    return { cur, kg, repsOk, done: !kg && repsOk, pct: Math.min(100, Math.max(0, pct)) };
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
