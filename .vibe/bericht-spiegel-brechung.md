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

## Laientest: Funde und Entscheidungen

Stand nach der Überarbeitung (Abschnitt ersetzt Angaben oben, wo sie sich widersprechen: `spiegelkette` ist jetzt „zwei Spiegel“ mit Marken, `licht-faser`-Datei gibt es nicht). Tests 283 grün, `npx vp check` ohne Fund, Build ohne Warnung zu den drei Seiten (nur der Hinweis „Tutor über 64 kB“ bleibt, jetzt 76 kB und 83 kB), 360 px mit je 5 Seeds angesehen (kein Überlapp von Beschriftungen, Schrift ≥ 11 px).

| Aufgabe | Fund | Entscheidung |
|---|---|---|
| reflexion u1 `tim-fehler` | mit Elimination und Alltag gelöst | behoben: „Es ist nichts falsch“ entfällt; neue Fehlvorstellung „vom Spiegel aus messen, nicht vom Lot“ (Billard-Wissen), alle Optionen 65 bis 68 Zeichen, richtige an Platz 2 |
| u5 `lot-senkrecht` | richtige Option knapp die längste | behoben: richtige Option die kürzeste (60 gegen 62 bis 64), zwei Begründungen zu „zurück zur Lampe“, Platz 3 |
| u2 `winkel-ablesen` | 3 von 5 über „Billard“, Wörter Lot, Einfalls-/Ausfallswinkel nicht erklärt, Rückmeldung verriet 90° minus | behoben: Begriffe in jedem Aufgabentext und auf der Seite erklärt; der Fall „zwischen den Strahlen“ gibt jetzt den Winkel zur Fläche (180° − 2·Winkel), naiver Löser nimmt 2·Zahl; Rückmeldungen nennen den Fehler, nicht die Rechnung |
| u4 `spiegel-ziel` | 5 von 5 durch „Lot in die Mitte“ | teils behoben, teils bleibt: Ziel liegt jetzt zwischen den Marken (kein Vielfaches von 10°), Ring kleiner, Treffer innerhalb des Rings; die Mitte auf 5° gerundet verfehlt es in über 40 % der Seeds. Bleibt: „das Lot halbiert die Strahlen“ ist selbst die Regel der Seite, ein Laie findet sie auch ohne Seite, wenn er genau abliest |
| u8 `drei-spiegel` | Billard-Wissen reicht | behoben: ersetzt durch `zwei-spiegel` (Art `spiegelkette`): der zweite Spiegel ist gegen die 45°-Lage gedreht, Marke wählen; Lösung 6 plus doppelte Drehung durch 10, naiver Löser nimmt die Drehung selbst (100 % falsch) |
| u3, u6 (`spiegel-drehen-rechnen`, `drehung-zweimal`) | 0 von 5, Rückmeldung verriet die Verdopplung | kein Fund; Rückmeldung von „dreht sich weiter als der Spiegel“ auf neutrale Hinweise geändert, Merke nennt jetzt die Drehrichtung |
| u7 `spiegel-marke` | 0 von 5, Richtung unklar, Wörter Marke/Skala | behoben: Aufgabentext erklärt Marken und gestrichelten Ring, Merke und Seite nennen die Richtung, Rückmeldung verrät sie nicht mehr |
| Einstiegsfigur Reflexion | „Lot der Zeichnung“ unklar, Beschriftungen auf Spiegel und Strahl, keine Legende | behoben: Satz nennt die Skala (0 oben), „vorher“ an der alten Spiegellinie, Gradzahl der Drehung entfällt neben der Lot-Beschriftung, Lot im Einstieg erklärt |
| brechung Einstiegsfigur | bei 0° „vom Lot weg gebrochen“; „Totalreflexion“ vor der Erklärung | behoben: bei 0° „trifft senkrecht und knickt nicht ab“, Figur und Text sagen „ganz zurückgeworfen“; Winkelbögen bei 0° entfallen, „Lot“ und Lampe überdecken sich nicht mehr |
| u1 `weg-an-der-grenze`, u5 `weg-durch-block` | 0 von 5 (Weg „gerade“ gewählt) | kein Fund; bleibt: die Aufgabe ist der Baustein (Richtung des Knicks nach der Regel der Seite) |
| u2 `brechungswinkel-vergleich` | nur bei 0° „gleich“; Grammatik; „Lies dazu noch einmal …“ | behoben: Datei mit 26 Übergängen (4 mit 0°), Lösungssatz je Eintrag (kein „gleich als“), je zwei Rückmeldungen für die beiden falschen Antworten, die auf die Regel zeigen |
| u3 `messreihe-pruefen` | Lösung „In 1 Zeilen“, Rückmeldung „Richtung vertauscht“ passte nicht, „Außenseiter-Zeile“ = 1 | behoben: 12 Messreihen mit 0 bis 4 falschen Zeilen (naiver Löser „1“ liegt in 83 % falsch), Lösungssatz ohne Zahlwortfehler, Rückmeldung für jede falsche Zahl |
| u4 `stab-im-wasser` | Alltagswissen | behoben: Vorhersage des Strahlwegs (vom Lot weg / zum Lot hin / gerade / zurückgeworfen), Anheben steht im Text; Optionen 66 bis 69 Zeichen, richtige nicht die längste, Platz 3 |
| u6 `muenze-im-becher` | Alltagswissen, richtige Option die längste | behoben: gleiche Umstellung auf den Strahlweg, Optionen 60 bis 64 Zeichen, richtige 63, Platz 2 |
| totalreflexion u5 `zwei-stoffe` | 5 von 5 durch „Diamant funkelt“, Winkel nicht ablesbar | behoben: Einfallswinkel steht an beiden Bildern; Folge der Lösungen 5 × „nur im stärker brechenden Stoff“, 8 × beide, 7 × keiner je 20 Seeds, Stoffpaare so gewählt, dass auch „ab 45°“ nicht reicht; naiver Löser „Diamant funkelt“ 75 % falsch |
| u3 `licht-in-faser` | 3 von 5 durch „Faser behält Licht“, Nr. 5 anders | behoben: feste Mischung der Aufgaben (bleibt, tritt aus, Winkel), die ersten fünf Seeds gemischt, naiver Löser „bleibt immer“ 76 % falsch; Rückmeldung bei „bleibt/tritt aus“ verrät das Ergebnis nicht mehr |
| u2 `total-ja-nein` | immer „tritt aus“ trifft 2 von 5 | behoben: 7 gegen 7 Antworten (mit gewichteten Fällen knapp unter dem Grenzwinkel), Rückmeldung je falscher Antwort statt „Lies dazu noch einmal …“ |
| u4 `faser-hoechstwinkel` | nur drei verschiedene Aufgaben (Nr. 4 und 5 doppeln) | behoben: Grenzwinkel gezogen aus 24° bis 50° (27 Werte), Rückmeldung für den Fehler „Grenzwinkel als Achsenwinkel“ |
| u6 `lena-45` | Alltag: zwei Optionen Unsinn | behoben: vier Optionen mit Grenzwert-Argumenten (65 bis 68 Zeichen), richtige kürzeste |
| u7 `diamant-funkelt` | Alltag, richtige Option die längste | behoben: vier ähnlich lange Begründungen (67 bis 71), richtige 68, Platz 4 |
| Faserfigur | Strahl „über die Wand hinaus“, Lot fehlt, „38°“ auf Wand und Strahl | behoben: Enden der Faser gezeichnet (hier tritt der Strahl aus, Seitentext sagt es), Lot an der ersten Wand mit Beschriftung, Winkelzahl auf der Seite der Achse ohne Strahl |
| Wörter vor der Erklärung | Grenzwinkel, Totalreflexion, Achse, Kästchen, Stoff | behoben: Einstieg nennt „ganz zurückgeworfen (Totalreflexion)“, Achse und Lot im Text der Seite, Kästchen und Stoff erklärt |

Zahl der Funde im Bericht für die drei Seiten: 14 Aufgaben mit einem Fund (davon 13 behoben, 1 `spiegel-ziel` teilweise: bleibt als Regelanwendung), dazu 7 Aufgaben ohne Fund und 6 Anzeigefehler (alle behoben).

Geänderte Dateien: `src/components/LichtZeichnung.ts` (Zwei-Spiegel-Szene, Faserfigur, Legende „vorher“, Ring), `LichtSpiegel.ts`, `LichtTotal.ts`, `Lichtbox.vue`, `LichtAufgabe.test.ts`, `Lichtbox.test.ts`, die drei Seiten, `src/data/licht-uebergaenge.yaml`, `licht-messreihen.yaml`, `licht-grenzfaelle.yaml`, `test/naiv/spiegel-brechung.ts`.

Nicht geprüft: kein neuer Laientest durch einen frischen Prüfer; die Tutor-Seiten liegen weiter über 64 kB; `weg-waehlen` und `glasblock` sind unverändert (Verteilung der richtigen Plätze nur an 8 Seeds angesehen); `brechung` hat laut `lernapps check` 449 Wörter (Hinweis, kein Fehler).
