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

## Nachtrag 2 (30.12.2026): Ziele je Bereich

Ersetzt die Punkte oben für diese Bereiche; die Regeln stehen in `rules.js` (`sleepWeek`, `saunaWeek`, `sickStats`, `infectSigns`, `trendOf`) und `balanceWheel` in `index.html`.

- **Schlaf:** 7:30–9 h je Nacht (Hälfte), Regelmäßigkeit bis 30 min Schwankung und Effizienz ab 85 % (je ein Viertel). Neue Felder `health.bedAt` / `upAt`, auch aus dem Zepp-Kurzbefehl.
- **Sauna:** Menge vor Güte: 3 Tage = 7 Punkte, Gänge mit 20 min ab 80 °C bzw. 16 min ab 90 °C = 3 Punkte. Neues Feld `gaenge`, `min` bleibt die Summe.
- **Cardio:** 120 min inkl. Schiri, `health.vo2` verschiebt um ±1.
- **Vitalwerte:** Gewicht, Bauch, Blutdruck, Ruhepuls, HRV je ein Fünftel: im Ziel voll, sonst nach Trend. Bauchziel = halbe Körpergröße. Krankheit und Infektzeichen werden gezeigt, geben aber keine Punkte.
- **Ernährung:** je Tag Kalorienziel, Protein, pflanzlich, Daily Dozen, Supplemente (Kreatin, D3 + K2, Omega 3, Magnesium), alkoholfrei. Neuer Speicher `ern_daily`.
- **Mental Health:** Check-in, Mantra, Meditation, Me-Time an 7 Tagen. **Social:** 1× Freunde treffen, mit Namen (`journal.socialWho`).
- **Bewegung draußen** (vorher „Draußen“): Schrittziel 8.000 pro Tag (`RULES.STEPS_GOAL`, vorher 12.000) an 7 Tagen = Hälfte, 3 Tage draußen = Hälfte. Die Daily-Dozen-Bewegung bleibt bei 12.000 Schritten, weil sie für 90 min moderate Bewegung steht.
- **Ort:** Die Matrix steht als eigene Karte ganz oben auf der Übersicht (`renderMatrix`), zeigt die laufende Woche und lässt sich zurückblättern. Der Wochenrückblick darunter enthält sie nicht mehr.

## Nachtrag 3 (30.12.2026): Longevity-Wochenscore

Ersetzt die Punkte 0–10 und die Zielwerte der früheren Abschnitte. Rechenlogik aus dem Paket `longevity-score`, übertragen nach `score.js` (Tests: `tests/score.test.mjs`).

**Ansätze:** Score in die Matrix-Karte (gewählt: eine Bewertung statt zweier) oder als eigene Karte daneben (hätte der Matrix widersprechen können).

- **Karte:** Gesamtscore 0–100, Trend, Nähe zu den Zielen mit 85, Art der Woche; das Netz zeigt die Punkte je Bereich. Urteil und Trend gibt es erst am Sonntag, weil Daten automatisch einlaufen und die Woche sonst zu früh als vollständig gilt.
- **Daten:** alles aus vorhandenen Einträgen (`scoreWeek` in `index.html`, `weekValues` in `score.js`). Eine Nacht zählt wie bisher zum Datum des Aufwachens.
- **Zuordnung:** Cardio 150 min ohne Intensität (`RULES.TRAINING_GOALS`, gilt auch für Sportseite, Wochenrückblick und Erinnerung) · Schlaf 7:30–9 h gut, bis 1 h daneben mittel · Ernährung ab 80 % Daily Dozen, Supplemente alle vier · Mobility 5 Tage ab 10 min · „Draußen“ = 30 min · Kraft höchstes Wochengewicht je Übung, Einheit nach `KRAFT_PLANS` · Blutdruck unter 130/80.
- **Speicher `longevity`:** Geburtsjahr, Ausgangsalter, Gewichte, Art der Woche je Montag.
- **Abweichungen vom Paket:** keine Regelkopie je Woche, geänderte Gewichte gelten rückwirkend; keine Beispielwoche, keine einstellbaren Punkte je Stufe, keine eigenen Ziele mit 85.

## Nachtrag 4 (31.12.2026): Zielerfüllung statt Stufenpunkte, Verhalten und Ergebnis getrennt

Anlass: Mit den Stufenpunkten kam eine schwache, aber verbesserte Woche auf 98, eine solide konstante auf 50.

- **Punkte:** allein die Zielerfüllung (0–100, bei `hold` ab dem Zielbereich voll). Die Stufe bleibt als Einordnung ohne Punkte, die Entwicklung zeigt der Trend.
- **Zwei Scores:** `habits` (Verhalten) und `body` (Ergebnis: Vitalwerte 12, Ausdauerfitness 10, Kraftwerte 8). Gewichte gelten innerhalb der Gruppe. Das Netz zeigt nur das Verhalten.
- **VO₂max:** Schnitt der letzten vier Wochen, verglichen mit den acht davor.
- **Kraftwerte:** `RULES.goalKg` rechnet auf die Ziel-Wiederholungen um (Epley, höchstens 12 Wdh.); ohne Wdh. zählt das Gewicht selbst. Eine Messung gilt vier Wochen.
- **Neu im Verhalten:** regelmäßige Schlafzeiten (ohne Uhrzeiten kein Abzug), Proteinziel und alkoholfreie Tage (nur an Tagen mit eingetragenem Essen).
- **Cardio:** intensive Minuten zählen doppelt (`RULES.cardioEq`), auch auf Sportseite, im Wochenrückblick und in der Erinnerung. Feld `intens` ('m' oder 'i') je Eintrag, leer = nach Sportart. Basketball wird im Formular abgefragt (locker oder Spiel) und zählt ohne Angabe einfach, ebenso Schiri.
- **Größte Hebel:** `SCORE.levers` nennt höchstens zwei Verhaltensziele mit dem größten Punktgewinn (Gewicht × Abstand zum Ziel); in der laufenden Woche nur, was in den übrigen Tagen noch geht.
