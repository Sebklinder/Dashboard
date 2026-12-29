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
