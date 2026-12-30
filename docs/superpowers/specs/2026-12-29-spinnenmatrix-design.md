# Spinnenmatrix im Wochenrückblick

**Ziel:** Auf einen Blick sehen, welche der neun Bereiche in einer Woche (Mo–So) gut liefen. Einmal gemacht ist nie 0.

**Punkte (0–10), 10 Punkte bei:** Ernährung: Kalorienziel und volle Daily Dozen an 7 Tagen · Krafttraining 120 min · Cardio 120 min inkl. Schiri · Mobility 60 min · Mental Health: Meditation oder Tages-Check an 7 Tagen · Social 3 Tage · Schlaf Ø 7:30 h · Draußen 3 Tage · Sauna 2×.

**Erfassung (Entscheidung des Nutzers):** Mobility mit Minuten im Sport-Bereich (`sport_mobility`, wie Sauna). Social zum Antippen im Tages-Check (`journal.social`), Draußen als Haken bei den Schritten unter Gesundheit → Bewegung (`health.outside`). Ausdauer im Freien zählt automatisch als Draußen; die Schritte stehen zur Einordnung daneben, geben aber keine Punkte.

**Ansätze:** alles im Tages-Check antippen (schnell, Mobility ungenau) oder alles mit Minuten (genau, täglich mehr Aufwand). Gewählt: die Mischung oben.

**Nicht enthalten:** Vergleich zweier Wochen in einer Matrix, einstellbare Zielwerte.

## Nachtrag 30.12.2026: Trainingspläne, Vitalwerte, Leistung

**Pläne:** Push, Pull und Leg-Day stehen in `rules.js` (`KRAFT_PLANS`) und sind zugleich Vorlage und Maßstab. Mobility lässt sich im Kraftformular mit eintragen.

**Krafttraining (statt 120 min):** je Plan ein Drittel, anteilig nach gemachten Übungen. Überwiegend gesteigert +1, gesunken −1; 10 nur, wenn alles gemacht ist. Der Rückblick nennt fehlende Pläne, Übungen und Schlüsselübungen (`KEY_EXERCISES`).

**Vitalwerte (zehnter Bereich):** Blutdruck, Ruhepuls und HRV je ein Drittel, auffällige Werte halb.
