# Brief für die Bau-Agenten von physik-licht (Explainer „Licht und Sehen“, Issue lernapps/apps#369)

Du baust ein Kapitel dieser App. Ordner der App: `/Users/oliverjaegle/projects/privat/lernapps/physik-licht` (Branch `work`, alle Pfade absolut nehmen). Vorbild mit gleichem Aufbau, gemergt und geprüft: `/Users/oliverjaegle/projects/privat/lernapps/physik-bewegung-kraft` (lies dort `.vibe/laientest.md`: das sind die Fehler, die du von Anfang an vermeidest). Code daraus darfst du kopieren.

## Regeln der Zusammenarbeit
- Du schreibst NUR die Dateien, die dir in deiner Aufgabe gehören. Fremde Dateien nicht ändern. Nicht committen, nicht pushen, kein `git`-Befehl, der etwas ändert. Der Konduktor committiert.
- `src/app.yaml`, `src/<kapitel>/chapter.yaml` ändert nur der Konduktor. Die Seiten deines Kapitels existieren als Platzhalter (`src/<kapitel>/<baustein>.yaml`): ersetze sie ganz. Brauchst du eine Seite mehr oder weniger, schreib es in deinen Bericht.
- `src/components/Licht.ts` (Rechenkern: Vektoren, `verfolge` für Strahlen mit Spiegel/Grenze/Linse/Wand/Schirm, `blende`, `brich`, `grenzwinkel`, `bildweite`, `helligkeit`, `zufall`, `wahl`, `mische`, `zahl`, `nahe`) liest du. Findest du einen Fehler, behebe ihn mit einem minimalen `str_replace` und nenne ihn im Bericht. Neue Hilfen kommen in eine eigene Datei (z. B. `src/components/Mond.ts`).
- Andere Agenten bauen gleichzeitig die anderen Kapitel. Ein Build oder Test kann kurz an deren halbfertigen Dateien scheitern: lauf nur deine Tests (`npx vp test run src/components/<Name>`) und wiederhole den Build später.
- Schreibe Dateien mit deinem Dateiwerkzeug, nie mit Heredocs mit `$` oder `\`. Befehle kurz halten, nichts Verkettetes mit Netzwerk.
- Nur Deutsch, einfache Sprache für Klasse 5 bis 8, kurze Sätze, konkrete Wörter, keine Füllwörter. Du-Form. Fachwörter beim ersten Mal in drei Wörtern erklären.

## Zu lesen, bevor du schreibst (ganz)
1. `/Users/oliverjaegle/projects/privat/lernapps/physik-licht/.agents/skills/lernapps-explainer/SKILL.md` und dessen `references/` (`blocks.md`, `exercises.md`, `components.md`, `structure.md`, `rules.md`).
2. `/Users/oliverjaegle/projects/privat/lernapps/physik-licht/node_modules/@lernapps/app-templates/explainer/README.md` (Abschnitt Components) und `.agents/skills/lernapps-exercise-patterns/SKILL.md` mit `references/physics.md`, `success.md`.
3. Im Vorbild: `src/components/BuehneAufgabe.ts`, `.vue`, `.test.ts`, `Bewegungsbuehne.vue` (Echtzeit, reduzierte Bewegung, Skalierung), `src/umformen/hebel.yaml` (Seitenaufbau, `vue-component` mit `examples`), `test/naiv.test.ts` und `test/naiv/*.ts`.
4. Die Seiten-Tabelle (Fehlvorstellungen je Seite) in `/Users/oliverjaegle/projects/privat/lernapps/physik-licht/.vibe/plans/01-physik-licht.md` unter „Notes“.

## Harte Bedingungen für jede Übung (von Anfang an, nicht als Nacharbeit)
1. `exercise-needs-the-page` ist ein Fehler: Keine Übung, auch nicht die erste, ist aus Alltag, Titel oder absurden Optionen lösbar. Übungen prüfen, was nur die Seite lehrt.
2. Zu jedem `generated`-Block und jeder Übungskomponente zuerst ein Test mit einem naiven Löser nach Alltagsregeln. Er muss auf mindestens 70 % der 67 Seeds falsch liegen, sonst ist der Seed-Bereich zu leicht. Komponenten: Funktion `naiv(task)` in der Logikdatei und ein Test wie in `BuehneAufgabe.test.ts`; `generated`-Blöcke: Eintrag in `test/naiv/<kapitel>.ts` (Standardexport Block-ID → Löser, siehe `test/naiv/_beispiel.ts`; Dateiname = Kapitelordner).
3. Werte liegen nah beieinander: Schätzen entscheidet nicht, erst die Regel der Seite.
4. Falsche Optionen sind echte Fehlvorstellungen (siehe Tabelle); alle Optionen sind ähnlich lang (Unterschied höchstens etwa 4 Zeichen, die richtige nie deutlich die längste), die richtige steht an wechselnden Plätzen.
5. Gibt es eine Zeichnung, stehen die Werte nicht im Aufgabentext: man liest sie an Zeichnung und Skala ab. Messgeräte zeigen Zeiger oder Skala, keine Zahl mit dem gesuchten Wert.
6. Die Rückmeldung nach falscher Antwort nennt den Fehler und den Weg, nie das Ergebnis.
7. Ist der Baustein selbst Ablesen, Einsetzen oder Dreisatz, prüft die Aufgabe, was nur die Seite lehrt: Fehler in einer Auswertung finden, Gerät oder Messbereich wählen, Ablesefehler erklären, Vorhersage mit Begründung.
8. Animationen und Lösungen laufen in Echtzeit (ein Takt von 2 s dauert 2 s, Uhr: `performance.now()`), bleiben stehen, bis die Lernenden weitergehen; unter `prefers-reduced-motion` ein Standbild. Ein Test prüft die Echtzeit (z. B. eine reine Funktion `lageBei(ms)` im Logikmodul, die für 2000 ms den Zustand nach 2 s liefert).
9. Jede Komponente prüfst du bei 360 px Breite mit 5 Seeds (Playwright, Screenshot ansehen): keine überlappenden Beschriftungen, Schrift im SVG mindestens 11 px bei 360 px (viewBox-Breite 320 und Schrift ≥ 12 → etwa 11,2 px; breitere viewBox → Schrift entsprechend größer).
10. Die Rechnung für Anzeige und Prüfung ist derselbe Code (`Licht.ts` oder deine Datei), deterministisch je Seed. Das Prüfen nach „Prüfen“ darf nie anderes zeigen als das, wonach geprüft wird.
11. Mehrere Aufgabenarten je Komponente (`art`-Prop), je Seite mindestens eine Aufgabenkomponente, dazu Fragen (`single-choice` mit „Vorhersage und Begründung“ oder „Fehler finden“) und, wo Zahlen helfen, ein `generated`-Block. Ziel: möglichst viele verschiedene generated-Übungen, die echte Vorgänge zeigen. Die Aufgaben der Seite werden gegen Ende schwerer; mindestens die Hälfte wendet an oder deutet.

## Grenzen der Komponenten
- Höchstens 20 kB gzip je Komponente (Vue-Datei plus eigene Imports zählen getrennt; halte `.vue` unter etwa 450 Zeilen, Logik in `.ts`).
- Keine eigenen Farben: nur `currentColor`, die CSS-Variablen der App (siehe Vorbild, z. B. `var(--page-border)`), Form, Strichart, Muster und Beschriftung. Kein Punktestand, kein Zeitdruck.
- Props: Typen aus string, number, boolean, Literale, Arrays und Objekte davon; `describe(task, props, lang)` liefert den Text ohne JavaScript; Anzeigekomponenten mit `nojs`-Text im Block; Übungskomponenten brauchen `examples` (accepted und rejected).
- Übungsvertrag: `answer`, `seed`, `checked`; Modul mit `generate`, `check`, `solution`, `wrong`, `reason`, `describe`, `about`, `template`, `params`, `mistakes`, `show` (wie `BuehneAufgabe.ts`). Eingabe per Auswahl, Zahl, Regler mit Knöpfen oder Tippen; alles per Tastatur bedienbar, Mindestgröße 44 px für Knöpfe.
- Das Strahlenmodell ist ein Modell: das Wellenmodell des Lichts führst du nicht ein. Texte sagen „Strahl“, „Lichtbündel“.

## Seiten
- Datei `src/<kapitel>/<baustein>.yaml`, Kopfzeile mit Schema wie im Platzhalter, `competencies: [<baustein-id>]`, `description`, Abschnitte `einstieg` (erster, leichter Versuch mit einer Anzeigekomponente, mit `nojs`), `erklaerung` (kurz, Merksatz, Formel nur wo nötig), `uebung`. Höchstens 350 Wörter, höchstens 4 Textblöcke in Folge; etwas zum Anschauen oder Tun in den ersten 4 Blöcken.
- Jede Option hat `text`, `correct`, `info`; jede Frage `explanation`. Texte mit `: ` oder Komma in Anführungszeichen. Formeln in einfachen Anführungszeichen.
- Der Einstieg sagt, was Lernende nach der Seite können (iCan der Karte, in einfachen Worten). Begriffe, die später kommen, nicht vorwegnehmen; Begriffe von früheren Seiten dürfen vorkommen und werden auf die Seite verwiesen.
- Nach `npx vp build` darf deine Seite keine Zeile Warnung zeigen (`file:line: …`). Vor deinem Bericht `npx vp check --fix` für deine Dateien.

- Lies auch `.agents/skills/lernapps-content-questions/SKILL.md` und `references/question-types.md`: `links` (deutsche Wikipedia-Seite, die wirklich zur Frage passt, keine Karten-Links) gehört zu Fragen; erfinde keine Adressen, prüfe sie nicht mit Schleifen.

## Fachliche Prüfliste (Pflicht)
- Das Strahlenmodell wird am Ende als Modell mit Grenze benannt (Kapitel 5; vorher nur nennen, dass „Strahl“ ein Bild ist).
- Mondphasen entstehen NICHT durch den Erdschatten: nutze das als falsche Option.
- „Handykamera vor der Fernbedienung“ geht nicht mit jedem Gerät (Infrarotfilter).
- Ein Wellenmodell sonst nicht einführen. Ein Schlusssatz in Kapitel 5 weist auf die Wellenlänge im Explainer „Strahlung und Klima“ (`lernapps/physik-strahlung-klima`).
- `absorption-emission-transmission` und `geradlinige-lichtausbreitung` lehrt dieser Explainer.
- Brechzahlen und Grenzwinkel stehen als gerundete Werte in `Licht.ts` (`STOFF`); Grenzwinkel Glas gegen Luft etwa 42°, Wasser etwa 49°.

## Bericht
Schreibe am Ende `/Users/oliverjaegle/projects/privat/lernapps/physik-licht/.vibe/bericht-<dein-kapitel>.md` (kurz): welche Dateien, welche Aufgabenarten (Liste: Komponente, `art`, was sie prüft, Fehlvorstellung), das Ergebnis des naiven Lösers je Aufgabe (Anteil falsch auf 67 Seeds), was du bei 360 px gesehen hast, was offen bleibt und warum, und was du nicht geprüft hast. Deine letzte Antwort: zwei bis fünf Sätze, nur Fakten und Dateipfade.
Zeitrahmen: etwa 75 Minuten. Lieber ein vollständiges, geprüftes Kapitel als ein Entwurf mit vielen offenen Stellen.
