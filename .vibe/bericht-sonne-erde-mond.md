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

## Laientest: Funde und Entscheidungen
Geändert: `src/sonne-erde-mond/mondphasen.yaml`, `finsternisse.yaml`, `src/components/MondAufgabe.ts` (Rückmeldung, Zeile „Gesucht: in n Tagen“), `MondAufgabe.vue` (Unterschrift „Der Mond heute“), `Mondbahn.vue` (Beschriftung „Erde“, Bildunterschrift, feste Höhe des Ergebnissatzes), `Mondschatten.vue` (Lage der Buchstaben A bis D), `src/data/mond-folge.yaml` (neu: 56 Fälle, immer mehr als ein Umlauf, mit Fehlerfeld `vier`), `src/data/mond-phasen.yaml` (Fälle mit einer Marke entfernt), `test/naiv/sonne-erde-mond.ts` (Alltagsregel „vier Wochen, 3,5 Tage je Marke“).

| Aufgabe | Fund | Entscheidung |
|---|---|---|
| Mondphasen Ü1 Marke | Nr. 14, 17 als 50:50 geraten (oben/unten) | bleibt: Die Aufgabe ist der Baustein „Scheibe zu Marke“. Welche der zwei gespiegelten Marken gilt, entscheidet nur die Regel der Seite (Mond läuft gegen den Uhrzeigersinn, zunehmend ist rechts hell). Naiver Löser 67/67 falsch. |
| Mondphasen Ü1, Ü2 | links/rechts und Schraffur = dunkel unklar; „Marke“, „Bahn“, „Neumond“ vor der Erklärung | behoben: Einstieg erklärt Bahn, Marken, Neumond, „hell ist weiß, schraffiert ist dunkel“, „links/rechts wie am Himmel in Deutschland“; die Fragen wiederholen es kurz |
| Mondphasen Ü1, Ü2 | Rückmeldung „Zunehmend und abnehmend sind vertauscht“ verrät die Spiegelmarke | behoben: Text sagt nur „Scheibe auf der falschen Seite hell“ und nennt den Weg (Laufrichtung, welche Seite zuerst hell wird) |
| Mondphasen Ü3 Ben | ohne Seite gelöst; Erdschatten-Option zu offensichtlich | behoben: neue Frage „Warum ist die andere Hälfte dunkel?“, Optionen Erdschatten (schräg auf den Mond), Mond dreht sich, Seite von der Erde weg ist dunkel, richtig: zeigt von der Sonne weg; Längen 58 bis 59 Zeichen, richtig an Platz 3 und nicht die längste |
| Mondphasen Ü4 Tage (Nr. 16, 20) | 44,2/51,7 gegen 44,3/51,6 | behoben: Toleranz 0,2 Tage; Rechnung mit 29,5/8, mit 3,7 je Marke und mit den Tabellenwerten gilt immer als richtig (im Browser an 12 Seeds mit 3,7-Rechnung geprüft). Fälle mit einer Marke entfernt, sonst läge die 28-Tage-Rechnung in der Toleranz. Der Aufgabentext nennt die Toleranz |
| Mondphasen Ü5 | „Abnehmend ist der Mond erst nach Vollmond …“ lässt eine Option übrig | behoben: Rückmeldungen nennen, dass die zwei Angaben nicht zusammenpassen und wo man nachsieht; sie streichen keine Option; richtig an Platz 2 |
| Mondphasen Ü6 Scheibe nach n Tagen | unklar, ob die Zeichnung heute oder in n Tagen meint | behoben: Frage „Das Bild zeigt den Mond heute …“, Unterschrift „Der Mond heute“, Zeile „Gesucht: in n Tagen“ |
| Mondphasen Ü7 Phase nach n Tagen | mit „vier Wochen“ ohne Seite gelöst | behoben: nur noch Fälle über 29,5 Tage, bei denen 3,5 Tage je Marke und eine Marke je Woche abweichen; Naiv-Löser auf „vier Wochen“ umgestellt (Test grün, ≥ 70 % falsch); Erklärung nennt „nach 29,5 Tagen dieselbe Phase“; neue Fehlermeldung `vier` |
| Mondphasen Wörter | „Dreiviertelmond“ gegen „Viertelmond“ widersprüchlich | behoben: Text nach der Tabelle und Merke trennen „Viertel der Bahn“ (halber Mond) von „drei Viertel der Scheibe hell“ |
| Mondphasen Ü8 Sichel | ohne Seite falsch, nach dem Lesen richtig | kein Fund: Aufgabe braucht die Seite |
| Finsternisse Ü1 Seitenansicht | ohne Seite gelöst (zu hoch/tief aus der Zeichnung) | bleibt: Die Aufgabe ist das Ablesen der Seitenansicht, die der Einstieg zeigt; Naiv-Löser 54/67 (81 %) falsch |
| Finsternisse Ü3 Ort, Ü5 Orte über dem Horizont | ohne Seite gelöst (Punkte = Teil, Schraffur = ganz) | bleibt: Zeichnung ablesen ist der Baustein; die Legende steht unter dem Bild; Naiv-Löser 81 % bzw. 67/67 falsch |
| Finsternisse Ü2 Mia | ohne Seite gelöst | behoben: Optionen als echte Fehlvorstellungen (Neumond immer vor der Sonne, Mondschatten reicht nie zur Erde, Neumond im Erdschatten); richtig an Platz 3, nicht die längste |
| Finsternisse Ü4 Mehrfachwahl | ohne Seite gelöst | behoben: fünf Optionen, die richtigen nennen „überall, wo der Mond über dem Horizont steht“ und „in der Höhe in der Linie“; falsch: Mond zwischen Sonne und Erde, schmaler Streifen, Neumond |
| Finsternisse Ü6 | zwei gleichwertige Optionen („nicht zwischen beiden“) | behoben: Option ersetzt („Mond stand zwischen Sonne und Erde“), Rückmeldungen verraten die richtige nicht mehr |
| Finsternisse Einstieg | „die drei von oben“ ohne Wort; Erdbahnebene, kreuzt, Seitenansicht, „fünfmal so groß“ unklar | behoben: Text „oberes Bild von oben, unteres von der Seite“; Erdbahnebene und „schief“ erklärt; Bildunterschrift neu; „kreuzt“ ersetzt |
| Finsternisse Einstieg | Rahmen springt um 28 px | behoben: feste Mindesthöhe (drei Zeilen); Höhe bei 24 Stellungen gemessen: 805 px bei 360 px, 1067 px bei 1280 px, ohne Sprung |
| Finsternisse Seitenansicht | gepunktete Ellipse läuft durch „Erde“ | behoben: Beschriftung 17 px tiefer |
| Finsternisse Ü3 | Buchstaben A bis D überlagern sich (Nr. 25), Zuordnung nur durch Versatz | behoben: Buchstabe steht in der Richtung neben dem Punkt, in der er von allen anderen Punkten und Buchstaben am weitesten entfernt ist; bei 360 px Seeds 1 bis 5 angesehen, keine Überlagerung |

Zahl: 15 Funde behoben, 4 bleiben (Mondphasen Ü1; Finsternisse Ü1, Ü3, Ü5), 1 ohne Fund (Mondphasen Ü8).

Geprüft: `npx vp test run` 18 Dateien, 299 Tests grün; `npx vp build` ohne Zeile für meine Seiten, Tutor-Seite Mondphasen wieder unter 64 kB; `npx vp check --fix` ohne Funde; `lernapps check`: keine Funde für meine Seiten (Text: 291/339 Wörter). 360 px: Finsternisse Einstieg, Ü3 (Seeds 1 bis 5), Ü5 (Seeds 1 bis 5), Mondphasen Ü6 (Seeds 1 bis 3) angesehen.
Nicht geprüft: kein neuer Laientest; die Lage der Buchstaben ist nur per Screenshot geprüft (kein Test). Bei Seed 4 von Finsternisse Ü3 liegt „B“ dicht am Ring des Kernschattens, der Punkt bleibt zuzuordnen.
