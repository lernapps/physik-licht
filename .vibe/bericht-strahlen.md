# Bericht Kapitel 1 `strahlen`

Stand: `npx vp build` ohne Warnzeile für die vier Seiten (nur der Hinweis „weniger als 67 verschiedene Aufgaben“ bei `quelle-oder-beleuchtet`, 25 Datensätze); `npx --no -- lernapps check` ohne Fund in meinen Dateien; `npx vp test run src/components/Schatten test/naiv` grün (68 Tests).

## Dateien

- Rechenkern: `src/components/Schatten.ts` (Szenen, Blenden, Schatten, Sehen, Streuung, Echtzeit `fortschritt`/`lageBei`), `src/components/SchattenZeichnung.ts` (Zeichnung als Formenliste), beide rechnen mit `Licht.ts` (`verfolge`, `blende`, `helligkeit`, `frei`, `spiegele`).
- Anzeige: `src/components/Schattenbox.vue` (+ `Schattenbox.test.ts`), `art`: blenden | sehen | schatten | streuung.
- Aufgaben: `src/components/SchattenAufgabe.ts`, `.vue`, `.test.ts`.
- Daten: `src/data/licht-dinge.yaml` (25 Dinge: Lichtquelle oder beleuchteter Körper).
- Seiten: `src/strahlen/geradlinige-lichtausbreitung.yaml`, `lichtquellen-und-sehen.yaml`, `schatten.yaml`, `streuung.yaml`.
- Naive Löser der generated-Blöcke: `test/naiv/strahlen.ts`.
- `Licht.ts` unverändert, keine Seite mehr oder weniger als geplant.

## Aufgabenarten (SchattenAufgabe, `art`)

Naiv = Anteil der 67 Seeds, auf denen der naive Löser falsch liegt (Test verlangt ≥ 70 %).

| art | Seite | prüft | Fehlvorstellung | naiv falsch |
|---|---|---|---|---|
| fleck | 1 | Marke wählen, auf die das Licht durch die Lochblende trifft (Lineal anlegen, Abstände lesen) | Fleck in Höhe der Lampe (auch: in Höhe des Lochs, nicht umgekehrt, Abstand vergessen) | 100 % |
| ausrichten | 1 | Loch der mittleren von drei Blenden so stellen, dass das Licht durch alle geht (Regler) | Mitte der beiden anderen Löcher, Höhe der Lampe | 100 % |
| weg | 2 | aus vier Bildern das mit dem richtigen Lichtweg ins Auge (Lampe, Mond, Spiegel, Kerze, Venus …) | Auge sendet Strahlen aus; Ding leuchtet selbst | 100 % |
| augen | 2 | welche von vier Augen den Ball sehen (Pappe im Weg, in 1 von 5 Aufgaben liegt sie zwischen Lampe und Ball: keiner sieht ihn) | jeder sieht den Ball | 100 % |
| punkte | 3 | drei Punkte am Schirm als hell, Halbschatten oder Kernschatten einordnen (zwei Lampen; mit und ohne Kernschatten am Schirm) | direkt hinter dem Gegenstand ist es immer Kernschatten | 82 % |
| aenderung | 3 | Vorhersage: wie ändern sich Kern- und Halbschatten, wenn Lampen näher/weiter, auseinander/zusammen, Schirm weg/heran; nach „Prüfen“ läuft die Änderung 2 s in Echtzeit | alles wird zugleich größer oder kleiner | 100 % |
| blickpunkte | 4 | von welchen Beobachtern sieht man den Lichtfleck (glatte oder raue Fläche) | raue Fläche wirft nichts zurück; glatte sieht man von überall | 100 % |
| nebel | 4 | welche Marken man von der Seite leuchten sieht (klar/Nebel, Pappe im Weg) | Strahl sieht man auf dem ganzen Weg, auch in klarer Luft und hinter der Pappe | 88 % |

generated-Blöcke (alle mit Eintrag in `test/naiv/strahlen.ts`): `fleck-hoehe` (Höhe des Flecks, naiv = Höhe der Lampe, 100 %), `loch-drei` (Gerade durch zwei Punkte, naiv = gleiche Stufe noch einmal, 100 %), `quelle-oder-beleuchtet` (Datei, naiv „hell = Lichtquelle“, 76 %), `schattengroesse` (Schattenhöhe nach Abstand, naiv = Höhe des Gegenstands, 100 %).

Fragen: 10 `single-choice` (Vorhersage mit Begründung, Fehler finden, Anwendung), 1 `matching`. Je Seite 5 bis 6 Übungen, die letzten sind Anwendung oder Deutung. Optionen gleich lang (Unterschied ≤ 5 Zeichen, die richtige nie klar die längste), richtige Option an wechselnden Plätzen. Links sind deutsche Wikipedia-Seiten; ich habe sie nicht geöffnet (Lochkamera, Lichtstrahl, Lichtquelle, Mond, Spiegel, Schatten, Streuung_(Physik), Reflexion_(Physik)).

## Echtzeit und Rückmeldung

- Nach „Prüfen“ läuft der Vorgang nur bei richtiger Antwort (Strahl bei `fleck`, `ausrichten`, `augen`; Schatten bei `punkte`; Lampenfahrt bei `aenderung`) in Echtzeit: Uhr `performance.now()`, 2000 ms; reine Funktion `fortschritt(ms)`/`lageBei`, getestet (`Schattenbox.test.ts`). Danach bleibt das Bild stehen. Unter `prefers-reduced-motion` Standbild.
- Bei falscher Antwort zeigt die Zeichnung die Lösung nicht (bei `fleck` nur den gestrichelten Weg der gewählten Marke). Rückmeldungen nennen Fehler und Weg, nie das Ergebnis (Test prüft, dass die Lösung nicht im Text steht).
- Werte stehen in der Zeichnung (Gitter und Skala in cm), nicht im Aufgabentext; nur die `generated`-Blöcke nennen Zahlen im Text.

## 360 px

Mit Playwright bei 360 px Breite, 5 Seeds je Aufgabenkomponente (`fleck`, `ausrichten`, `weg`, `augen`, `punkte`, `aenderung`, `blickpunkte`, `nebel`) und alle Anzeigen mit umgeschalteten Reglern angesehen (Hilfsskripte `.vibe/strahlen-*.mjs`, `.vibe/strahlen-montage.py`, Bilder in `.vibe/shots-strahlen/`). Schrift im SVG 12 px bei viewBox-Breite 352, das sind 11,2 px bei 360 px; kein Seitenüberlauf (scrollWidth 360). Gefunden und behoben: Marken am Schirm lagen übereinander (Buchstaben rücken jetzt mit Hilfslinie auseinander), „cm“ über der 30, Beschriftungen auf Strahlen („Lampe“, „Ball“, „Gegenstand“), Augen über der Lampe oder dem Strahl, Augen übereinander, Buchstabe auf der Wand im Nebelbild, Linien außerhalb der Bank (jetzt abgeschnitten).

## Prüfung der Seiten

Fachlich: Das Wellenmodell kommt nicht vor; „Strahl“ ist als Bild benannt. Der Mond als beleuchteter Körper, Spiegel und Reflektor als Grenzfälle stehen drin. In `aenderung` und `punkte` ist der Abstand der Lampen stets größer als der Gegenstand; dann gilt: näher, weiter auseinander oder Schirm weg heißt Kernschatten kleiner und Halbschatten größer (und umgekehrt). Der Merksatz sagt das nur für Halbschatten, was immer gilt.

## Offen und nicht geprüft

- Kein Laientest durch frische Prüfer (Auftrag des Konduktors). Absehbare Funde nach Erfahrung aus dem Vorbild: `weg` und `blickpunkte` (raue Fläche: alle) kann ein Laie mit Alltagswissen lösen; sie prüfen die Darstellung. `fleck` und `ausrichten` prüft das Anlegen des Lineals, das ein Laie auch ohne Seite kann; die Seite lehrt die Fehlvorstellungen dazu (Lampenhöhe, Mitte).
- `quelle-oder-beleuchtet` hat nur 25 Datensätze: unter 67 verschiedenen Aufgaben. Mehr Datensätze hängen davon ab, welche Grenzfälle die Fachprüfung noch will.
- Die Zeichnungen haben Text für Bildschirmleser (`name`) und `describe`, aber keinen Test mit einem Bildschirmleser.
- Nicht geprüft: Safari und Firefox (nur Chromium), Dunkelmodus (nur CSS-Variablen der App), Tastaturbedienung der Auswahl nur per Augenschein, nicht im Browser durchgespielt.
- Die Seiten sind nicht in einem Kapitel-Laientest gegengelesen; die Wikipedia-Links sind nicht geöffnet.

## Laientest: Funde und Entscheidungen

Stand nach der Überarbeitung: `npx vp build` ohne Zeile für meine Seiten (nur der Hinweis „weniger als 67 verschiedene Aufgaben“: `quelle-oder-beleuchtet` 27, `fleck-marke` 47); `npx vp test run` 299 Tests grün (neu: kein Text deckt Text oder Kreis zu, 67 Seeds je Art; Marken ≥ 2 cm; Satz über der Zeichnung; Rückmeldung nennt Quelle); `lernapps check` ohne Fund in `src/strahlen`. Bei 360 px mit Playwright: Schrift im SVG 11,4 px (viewBox-Schrift 13,5 statt 12), Seite scrollt nicht (scrollWidth 360), je 25 Seeds der acht Komponenten und alle Regler- und Schalterstellungen der Einstiegsfiguren ohne überlappende Texte (DOM-Prüfung der Textrahmen), Zeichnungen angesehen. Das Auswahlfeld des Tutors und die Zielgrößen unter 44 px (Gemeinsam-Zeile) gehören zur App-Vorlage, nicht zu diesen Seiten: nicht angefasst.

| Aufgabe | Fund | Entscheidung |
|---|---|---|
| alle Figuren | Schrift 10,1 px | behoben: 13,5 in viewBox 352 (11,4 px bei 360 px) |
| Einstieg Blenden | „Lampe“ oben abgeschnitten, auf Strahlen, Lineal durch „Blende“ | behoben: oberer Rand 24 px, Namen suchen den freien Platz (`setze` in SchattenZeichnung.ts, prüft Texte, Kreise, Linien); Lineal als breites Band zusätzlich zur Punktlinie, sichtbar auch über dem Strahl |
| Einstieg Sehen | Kästchen springt 28 px | behoben: feste Mindesthöhe des Satzes; „Bank“ heißt „Tisch“; Satz zu den dünnen Pfeilen im Einstieg |
| Sehen Übung 1 (`weg`) | „das Gesehene“ unklar | behoben: der Satz „Du siehst …“ steht über den Bildern, Frage „durch den du das siehst“; Beschriftungen unter der Bodenlinie |
| Sehen Übung 1 | Rückmeldung nennt „Lampe“ bei Kerze/Apfel | behoben: nennt die Quelle der Aufgabe |
| Sehen Übung 2 (Lichtquelle oder beleuchtet) | Wörter verraten die Antwort | behoben: 27 neue Dinge mit Grenzfällen (Mond, Spiegel, Reflektor, Katzenauge, Venus, Mars; Glühwürmchen, Glut, Stern, Blitz, Polarlicht), Namen ohne „leuchtet“, „eingeschaltet“, „im Licht von“; naiver Löser „hell = Lichtquelle“ liegt auf > 70 % falsch |
| Sehen Übung 4 (`augen`) | Regel steht im Aufgabentext | behoben: Text raus; doppelt so viele Aufgaben mit Pappe zwischen Lampe und Ball (2 von 5) |
| Sehen Übung 3, 5, 6 | im ersten Versuch richtig | bleibt: prüft die Grundregel „Sehen = Licht ins Auge“, die Alltagswissen schon kennt; Optionen sind Fehlvorstellungen, richtige Option nicht die längste, Rückmeldung nennt den Fehler. Die Seite ist hier Bestätigung, nicht Neues |
| Geradlinig Übung 1 (`fleck-marke`) | 3 von 5 mit Augenmaß; Marken eng | teils behoben: Marken mindestens 2 cm auseinander, Seed-Raum größer; bleibt: Strahl verlängern ist der Baustein selbst, Fehlvorstellungen (Höhe der Lampe, waagerecht, Abstand vergessen) bleiben als Optionen; naiver Löser 100 % falsch |
| Geradlinig Übung 2 | wörtlich gleich der Einstiegsfrage | behoben: Vorhersage mit Begründung („Schirm weiter weg“, vier Begründungen, zwei mit richtiger Richtung und falschem Grund) |
| Geradlinig Übung 3 (Blenden-Regler) | Startwert = Lösung bei Nr. 15 | behoben: Auswahl der Aufgaben ohne Fall, in dem der Regler auf der Lösung startet (Regler beginnt immer bei 6, Lösung ≠ 6 geprüft; Lampe, Mitte der Löcher fallen als Antwort weg); bleibt: Strahl durch drei Löcher legen ist der Baustein |
| Geradlinig Übung 4 (Tom) | nur eine Option sagt „Licht geht geradeaus“ | behoben: Tom setzt den Fleck mit Zahlen falsch (5 statt 3 cm), vier Optionen mit Zahl und Begründung |
| Geradlinig Übung 5, 6 (`fleck-hoehe`, `loch-drei`) | gleiche Steigung weiterzählen | teils behoben: ungleiche Abstände (Verhältnis nie ganz, z. B. 1,5; 2,5), Antwort mit einer Nachkommastelle, die Regel „doppelter Weg, doppelte Änderung“ steht im Merksatz; bleibt: Dreisatz ist hier der Baustein (Regel 3 der Überarbeitung), naiver Löser 100 % falsch |
| Geradlinig Einstieg | „Schirm“ nicht erklärt | behoben: „eine Wand zum Auffangen“ |
| Schatten Übung 1 (`punkte`) | Marken B/C/A rücken zusammen; „Lineal“ ohne Lineal | behoben: Punkte mindestens 2 cm auseinander, Text sagt „Halte ein Lineal an den Bildschirm“; bleibt: Gerade von Lampe zu Punkt ist der Baustein |
| Schatten Übung 2 (Hand) | richtig ohne Seite | behoben: zwei Faktoren (Abstand zum Tisch und Abstand der Leuchten), vier Kombinationen |
| Schatten Übung 3 (`aenderung`) | Aufgabe sagt nicht, was sich ändert; Rückmeldung streicht Optionen | behoben: Satz „Du schiebst …“ über der Zeichnung, gestrichelt der Ort danach (Lampe oder Schirm), Rückmeldung ohne „nicht beide“; Lampen-Abstände höchstens 8 cm |
| Schatten Übung 4 (Max) | richtig ohne Seite | behoben: vier gleich lange Aussagen, zwei „Ja“ mit Fehlvorstellung, ein „Nein“ falsch („nie Kernschatten“) |
| Schatten Übung 5 (`schattengroesse`) | Regel steht nicht auf der Seite | behoben: Merksatz mit dem Verhältnis der Abstände |
| Schatten Einstieg | Kernschatten/Halbschatten vor der Erklärung; Legende fehlt | behoben: beide Wörter im Text vor der zweiten Figur erklärt, Namen an den Streifen in der Figur; bei einer Lampe „Schatten“ und „Der Schatten ist … cm hoch“; Lampe 2 und Zahlen überlagern sich nicht mehr |
| Streuung Übung 1 (`blickpunkte`) | Augen decken „raue Fläche“, „Lampe“; im ersten Versuch richtig | behoben: Flächenname unter der Fläche, Buchstaben suchen freien Platz; die zurückgeworfenen Strahlen der rauen Fläche und der Rest des glatten Strahls erscheinen erst nach richtiger Antwort; bleibt: Strahl verlängern (glatt) ist der Baustein |
| Streuung Übung 2 | doppelt zum Einstieg, Wort „Streuung“ verrät | behoben: Spiegel und Papier an der Wand, du stehst seitlich; vier Aussagen |
| Streuung Übung 3 (`nebel`) | Marke B fehlt (Kreise übereinander); Wörter in den Tröpfchen; im ersten Versuch richtig | behoben: Marken mindestens 2,2 cm auseinander, Tröpfchen weichen den Wörtern aus; in der Aufgabe sind alle Tröpfchen gleich (nur im Einstieg füllen sich die beleuchteten); bleibt: Marken im Bündel prüfen ist der Baustein |
| Streuung Übung 4 (nasse Straße) | steht nicht auf der Seite; Rückmeldung verrät Richtung | behoben: Satz zu Wasser in der Erklärung, Rückmeldung fragt nur nach den Richtungen |
| Streuung Übung 5 (Kissen) | nur eine Option nennt einen Mechanismus | behoben: vier Mechanismen (Staub leuchtet, schluckt, wirft zur Seite, lenkt weg) |
| Streuung Übung 6 (Zuordnung) | durch Ausschließen lösbar | bleibt: Zuordnung ist der Baustein, jede Fläche eine eigene Rolle |
| Streuung Einstieg | „A bis D“, Übung hat A bis E | behoben: beide Figuren mit fünf Beobachtern und Marken A bis E, nojs angepasst |

Nicht geprüft: Safari/Firefox, Bildschirmleser, Bedienung per Tastatur; kein neuer Laientest durch frische Prüfer.
