# Bericht Kapitel 2: sonne-erde-mond

## Dateien
- Rechenkern: `src/components/Mond.ts` (Marken, Phase, hell/dunkel-Pfad, Tage, Echtzeit `lageBei`, geneigte Bahn, Finsternisbedingung, Kern-/Halbschatten). Test: `Mond.test.ts`.
- Anzeigen: `Mondbahn.vue` (Draufsicht, Scheibe, Seitenansicht), `Mondscheibe.vue`, `Mondschatten.vue` (Erdscheibe mit Kern-/Halbschatten, Nachtseite). Je ein `.test.ts`.
- Aufgaben: `MondAufgabe.ts`/`.vue`/`.test.ts`.
- Daten: `src/data/mond-phasen.yaml` (56 Datensätze), `src/data/mond-folge.yaml` (88).
- Seiten: `src/sonne-erde-mond/mondphasen.yaml`, `finsternisse.yaml`. Naive Löser: `test/naiv/sonne-erde-mond.ts`.
- Kein Fehler in `Licht.ts` gefunden, `Licht.ts` unverändert (nur `rad`/`grad`/`zufall`/`mische` genutzt).

## Aufgabenarten (MondAufgabe, `art`) und naiver Löser (falsch auf 67 Seeds)
| art | prüft | Fehlvorstellung | naiv falsch |
|---|---|---|---|
| marke | Scheibe gegeben, Marke 1 bis 8 wählen (Nummern verschoben, Richtung wechselt; Mond läuft nach „Prüfen“ in Echtzeit auf die gewählte Marke, daneben die Scheibe) | Erdschatten macht die Phase (Marke gegenüber); zunehmend/abnehmend vertauscht | 67/67 |
| scheibe | Mond an Marke, 4 Scheiben (richtig, Spiegelbild, Gegenstück, Nachbarn) | wie oben | 67/67 |
| tage | Scheibe heute, „in N Tagen“ in der Zeichnung, 4 Scheiben | eine Marke je Woche statt 3,7 Tage | 67/67 |
| finsternis | Draufsicht in einer Reihe, Seitenansicht: Sonnen-/Mondfinsternis, zu hoch, zu tief | „in einer Reihe“ von oben heißt Finsternis | 54/67 (81 %) |
| sonnenort | Orte A bis D auf der Erdscheibe: Ort mit Teil-, Voll- oder keiner Verdeckung | der dunkelste Ort ist immer gesucht | 54/67 (81 %) |
| mondort | Wie viele der vier Orte sehen den Mond über dem Horizont | Mondfinsternis nur in einem schmalen Streifen | 67/67 |

generated (`test/naiv/sonne-erde-mond.ts`): `tage-bis-phase` (28 statt 29,5 Tage, falsch 67/67), `phase-nach-tagen` (eine Marke je Woche, 67/67). Dazu Fragen: `phasen-erdschatten` (Fehler finden), `halbmond-links` (Deuten), `sichel-weiter` (Vorhersage mit Begründung), `jeder-neumond`, `mondfinsternis-aussagen` (multiple), `vollmond-ohne-finsternis`. Alle Optionen ähnlich lang (Unterschied höchstens 6 Zeichen, die richtige nie die längste, Ausnahme `halbmond-links`: gleich lang).

## Geprüft
- `npx vp test run`: 18 Dateien, 276 Tests grün (Echtzeit-Test `lageBei(2000)=90°`, Lösung besteht/falsch fällt durch, Rückmeldung ohne Lösung, genau ein Ort im gesuchten Schatten, Finsternisse höchstens 5 von 26 Stellungen).
- `npx vp build`: keine Zeile für meine Seiten; Tutor-Seiten beider Seiten unter 64 kB. `lernapps check`: keine Funde für meine Dateien (offen sind Formatfunde in fremden `.vibe/`-Dateien).
- 360 px, je 5 Seeds jeder Komponente vor und nach „Prüfen“ (Playwright): kein Querscroll, Schrift im SVG 11,7 px (Aufgaben) bis 14 px, Knöpfe 44 px. Behoben: Schrift (war 10 px), schwarze Erdscheibe, fehlender Umriss der Erde.
- Mondphasen nicht durch den Erdschatten: als falsche Option in `phasen-erdschatten`, als Fehlerfeedback in `marke`/`scheibe`/`tage`.

## Offen / nicht geprüft
- Kein Laientest durch frische Prüfer (Auftrag des Konduktors). Rückmeldungen und Optionen nur selbst gegen die Prüfliste gelesen.
- `mondort`: Antwort ist eine Zahl 0 bis 4 und mit einer Zufallsantwort zu 20 % zu erraten; `finsternis`: 4 Optionen. Die Seite hat dazu 4 Fragen und 2 generated.
- Seitenansicht ist fünffach überhöht gezeichnet (steht in der Bildunterschrift); Kernschatten viel zu groß (steht unter dem Bild). Das Modell „Finsternis, wenn der Mond höchstens 1,5° neben der Linie liegt“ ist gerundet.
- Zeichnungen laufen in Echtzeit (eine Marke je Sekunde, `Mond.ts`), unter `prefers-reduced-motion` springt der Mond ohne Bewegung; im Browser nur mit normaler Bewegung angesehen.
- Platzhalter für „Monate später“ in der Seitenansicht: Wert 0 bis 12; Nutzung einer Zahl statt einer Zeitleiste.
- Mondbahn-Schrift beim Einstieg 12,3 px.
