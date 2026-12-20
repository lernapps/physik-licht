# Bericht Kapitel 3 `spiegel-brechung`

Stand: Seiten `reflexion`, `brechung`, `totalreflexion-lichtleiter` ersetzt, Komponenten und Tests fertig. Nichts committed.

## Dateien

- Anzeige: `src/components/Lichtbox.vue` (art `spiegel`, `glas` (Grenzfläche oder Block), `lichtleiter`; Regler mit Knöpfen für Spiegeldrehung, Einfallswinkel, Winkel zur Achse, Auswahl Stoff und Richtung), `Lichtbox.test.ts`.
- Zeichenfläche: `LichtZeichnung.vue` (nur Malen), `LichtZeichnung.ts` (Szenen, Rechnung mit `verfolge`, Echtzeit `lageBei`/`laengeBei`/`dauerVon`, `TEMPO` = 8 Rasterzeichen je s), `LichtZeichnung.test.ts`.
- Aufgaben: `LichtAufgabe.vue` (Eingabe: Regler mit Knöpfen, Zahl, Auswahl, Mehrfachwahl; Echtzeit mit `performance.now()`, Standbild bei `prefers-reduced-motion`), `LichtAufgabe.ts` (Vertrag: `generate`, `check`, `solution`, `wrong`, `reason`, `describe`, `about`, `template`, `params`, `mistakes`, `show`, `naiv`, `bild`), `LichtAufgabe.test.ts`. Die Arten stehen in `LichtSpiegel.ts`, `LichtBrechung.ts`, `LichtTotal.ts`, die gemeinsamen Typen in `LichtTypen.ts`.
- Daten: `src/data/licht-uebergaenge.yaml`, `licht-messreihen.yaml`, `licht-grenzfaelle.yaml`.
- Naive Löser der generated-Blöcke: `test/naiv/spiegel-brechung.ts`.
- Seiten: `src/spiegel-brechung/reflexion.yaml`, `brechung.yaml`, `totalreflexion-lichtleiter.yaml`.
- Hilfen zum Prüfen (nicht Teil der App): `.vibe/licht-vt.config.ts` (Tests ohne Explainer-Plugin, solange fremde Komponenten ohne Test das Plugin stoppen), `.vibe/harness-licht/` (Seite zum Ansehen einzelner Aufgaben bei 360 px, Port 5198, und `dist.config.ts`, Port 5197).
- `Licht.ts` unverändert, kein Fehler gefunden.

## Aufgabenarten (`LichtAufgabe`, Prop `art`)

Anteil falsch beim naiven Löser auf den 67 Seeds (`naiv(task)`, Test fordert ≥ 70 %):

| art | Seite | prüft | Fehlvorstellung (naiver Löser) | falsch |
|---|---|---|---|---|
| `ausfall` | reflexion | Winkel ablesen: zur Fläche → zum Lot, zum Lot → zwischen den Strahlen, zwischen den Strahlen → zum Lot (3 Fälle) | die eingezeichnete Zahl ist die Antwort | 100 % |
| `spiegel-drehen` | reflexion | Lot so einstellen, dass der Strahl den Ring trifft; Strahl läuft nach „Prüfen“ in Echtzeit, auch bei falscher Einstellung (zeigt, wohin der eigene Wert führt) | das Lot zeigt auf das Ziel | 100 % |
| `spiegel-dreht` | reflexion | Marke wählen, auf die der Strahl nach der Drehung trifft (Skala mit Nummern, 10° je Marke) | Strahl dreht sich um α statt 2α | 100 % |
| `spiegelkette` | reflexion | Richtung nach drei 45°-Spiegeln (nur oben oder unten möglich) | Strahl läuft geradeaus weiter | 100 % |
| `weg-waehlen` | brechung | Weg A bis D (gerade, zum Lot, vom Lot weg, wie Spiegel) bei 7 Stoffübergängen, auch Wasser/Glas | Licht geht gerade durch | 100 % |
| `glasblock` | brechung | Weg A bis D durch einen Block (richtig, ohne Block, ohne Knick beim Austritt, falscher Knick beim Eintritt) | der Block ändert nichts | 100 % |
| `total-strahlen` | totalreflexion-lichtleiter | welche von vier Strahlen total zurückgeworfen werden (Glas, Wasser, Diamant; je ein Strahl zwischen Grenzwinkel und 45°) | 45° für alle Stoffe | 100 % |
| `lichtleiter` | totalreflexion-lichtleiter | (a) Winkel zum Lot an der Wand, (b) bleibt der Strahl in der Faser (Glas, Wasser) | Winkel zur Achse wie Winkel zum Lot | 100 % |
| `stoffvergleich` | totalreflexion-lichtleiter | derselbe Strahl in zwei Stoffen, wo wird er total zurückgeworfen (6 von 8 Paaren mit verschiedenem Ergebnis, 2 mit gleichem) | der Stoff ist egal (45°-Regel) | 87 % |

Generated-Blöcke mit naivem Löser in `test/naiv/spiegel-brechung.ts` (Test besteht, Schwelle 70 %): `spiegel-drehen-rechnen` (b : 2; naiv b), `drehung-zweimal` (2·(a − c); naiv a − c), `brechungswinkel-vergleich` (Datei mit 21 Übergängen, 3 mit 0°; naiv „gleich“), `messreihe-pruefen` (Zahl der Zeilen mit falscher Knickrichtung, nie 2; naiv 4 − Zahl), `total-ja-nein` (naiv 45°), `faser-hoechstwinkel` (90° − Grenzwinkel; naiv Grenzwinkel). Dazu Fragen: `tim-fehler`, `lot-senkrecht`, `stab-im-wasser`, `muenze-im-becher`, `lena-45`, `diamant-funkelt` (Vorhersage mit Begründung oder Fehler finden; Optionen ähnlich lang, richtige an wechselnden Plätzen).

## Geprüft

- `npx vp test run -c .vibe/licht-vt.config.ts`: 4 Dateien, 64 Tests grün (Lösung besteht, falsche Antwort fällt durch, Seed-fest, naiver Löser ≥ 70 % falsch, Tutor-Tabelle passt zu `check`, `lageBei(…, 2000)` = 16 Rasterzeichen, Wege ≙ `verfolge`, Fächerabstand ≥ 8°). `test/naiv.test.ts`: alle 6 Blöcke des Kapitels grün.
- `npx vp build`: keine Warnung mit `Datei:Zeile` zu den drei Seiten. `npx vp check` für alle meine Dateien und `vue-tsc` für meine Komponenten ohne Fund. `npx --no -- lernapps check`: keine Meldung zu `spiegel-brechung`.
- 360 px (Playwright, gebaute Seite und Einzelansicht): kein Überstand nach rechts, Schrift in den Zeichnungen 11,1 px (SVG-Breite 296 px) bis 13 px, keine überlappenden Beschriftungen mehr nach Korrekturen (Winkelzahlen am Lot, Lot-Beschriftung unter dem Spiegel, Ziel und Lampe unterscheidbar, Fächerbuchstaben auf zwei Kreisen). Angesehen: je Art 1 bis 3 Seeds (nicht alle 5), dazu Standbilder nach richtiger Antwort für `weg-waehlen`, `glasblock`, `total-strahlen`, `lichtleiter`.

## Offen und nicht geprüft

- Kein Laientest durch einen frischen Prüfer (Auftrag des Konduktors). Die Fehlvorstellungen sind eingebaut, ob Laien die Aufgaben ohne die Seite lösen, ist offen. Verdacht: `ausfall` Fall „zwischen“ (Verdopplung) lässt sich raten; `spiegelkette` hat nur zwei mögliche Antworten (oben/unten); `messreihe-pruefen` lässt sich mit „Außenseiter-Zeile“ teilweise erraten (Zahl falsch ist 1 oder 3).
- Die Aufgabenidee „Wo sieht man die Lampe im Spiegel“ (Spiegelbild, Marke wählen) ist nicht gebaut, ebenso keine Aufgabe zur scheinbaren Lage als Komponente (nur zwei Fragen, `stab-im-wasser` und `muenze-im-becher`).
- Tutor-Seiten: `reflexion/tutor` 69 kB und `totalreflexion-lichtleiter/tutor` 77 kB liegen über 64 kB (Hinweis des Builds). Ursache: ein `about` für alle 9 Arten je Komponente und 50 Zeilen je Block. Abhilfe wäre je ein Aufgabentyp je Komponente; ich habe es nicht umgebaut.
- Diamant-Grenzwinkel: `STOFF.diamant` = 2,4 ergibt 24,6°, die Seiten nennen „24°“ (Wert für n = 2,42). Aufgaben meiden Winkel zwischen 20° und 28°, daher kein Widerspruch.
- Wellenmodell kommt nicht vor; der Satz „Der ‚Strahl‘ ist dabei ein Bild für den Weg des Lichts“ steht auf der Seite `totalreflexion-lichtleiter`; die Benennung als Modell mit Grenze folgt in Kapitel 5. Der Titel des Links „Lichtwellenleiter (Wikipedia)“ enthält das Wort Wellen (Name der Wikipedia-Seite).
- Links der Fragen (Wikipedia) habe ich nicht aufgerufen (Reflexion_(Physik), Brechung_(Physik), Totalreflexion, Diamant, Lichtwellenleiter).
- `src/app.yaml` und `chapter.yaml` unverändert (Konduktor). Eine Seite mehr oder weniger ist nicht nötig.
- Echtzeit bei der Anzeige `Lichtbox`: die Anzeige zeichnet den Strahl sofort (Standbild bei jedem Reglerschritt), nur die Aufgaben laufen in Echtzeit.
