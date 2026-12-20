# Bericht Kapitel 5 „Farben“

## Dateien

- `src/components/Farbe.ts` (Rechenkern): Licht als Menge der Anteile R, G, B als Zeichenfolge („RG“ = gelb). Filter lassen durch, Körper werfen zurück,
  der Rest wird verschluckt; Körper und Filter können selbst senden (Emission). Zeilen der Anzeige, Echtzeit (`fortschrittBei`),
  Prisma (`prismaSzene` mit `verfolge` aus `Licht.ts`), Auswahlfelder, Beschreibungstexte.
- `src/components/Farbbox.vue` (Anzeige, `art`: `kette` | `prisma`) mit `Farbbox.test.ts`.
- `src/components/FarbAufgabe.ts`, `.vue`, `.test.ts`: sechs Aufgabenarten, ein Vertrag.
- `src/data/farben-lichter.yaml`, `farben-filter.yaml`, `farben-koerper.yaml` für den `generated`-Block.
- `test/naiv/farben.ts`: naiver Löser für `anteile-am-auge`.
- `src/farben/absorption-emission-transmission.yaml`, `src/farben/farben-und-spektralzerlegung.yaml` (Platzhalter ersetzt).
- Nicht angefasst: `Licht.ts` (kein Fehler gefunden), `app.yaml`, `chapter.yaml`. Keine Seite mehr oder weniger nötig.

## Aufgabenarten von `FarbAufgabe` und der naive Löser (Anteil falsch auf 67 Seeds)

| `art` | Seite | prüft | Fehlvorstellung (naiver Löser) | falsch |
|---|---|---|---|---|
| `anteil` | 1 | Welcher Vorgang geschieht mit einem genannten Anteil: Transmission, Absorption, Emission, Zurückwerfen (Streifen ablesen; Lampe kann aus sein) | „Licht geht durch oder wird zurückgeworfen, verschluckt wird nichts, Gegenstände senden nicht“ | 53 (79 %) |
| `koerper` | 1 | Farbe eines Körpers unter farbigem Licht (Schnittmenge) | Körper hat seine Farbe immer | 58 (87 %) |
| `kette` | 1 | Farbe hinter zwei oder drei Filtern auf weißem Schirm | „Filter färben“: Farbe des letzten Filters | 58 (87 %) |
| `prisma` | 2 | Lage von Rot/Blau oder Farbe am oberen/unteren Rand bei Spitze oben oder unten (Rechnung mit `verfolge`) | Regenbogenreihenfolge („Rot oben“) unabhängig vom Prisma | 58 (87 %) |
| `spektrumfilter` | 2 | Welche Stelle des Schirms bleibt hinter einem Filter dunkel | Regenbogenreihenfolge | 54 (81 %) |
| `spektrumkoerper` | 2 | Körperfarbe aus hellen und dunklen Flecken im Spektrum einer Karte | Flecken wie im Regenbogen den Anteilen zugeordnet | 55 (82 %) |

`generated` `anteile-am-auge` (Seite 1): Lampe, Filter und Körper aus Datendateien, Frage nach der Zahl der Anteile, die ins Auge kommen.
Naiver Löser („Anzahl der Anteile des Körpers“) liegt wegen `where` auf 100 % der Seeds falsch.

Seiten ohne Aufgabenkomponente, Fragen (`single-choice`): Seite 1 `filter-faerbt` (Fehler finden), `fernbedienung` (Deutung, Handykamera mit Infrarotfilter),
`gelb-unter-blau` (Vorhersage mit Begründung; falsche Option „Gelb und Blau mischen sich zu Grün“); Seite 2 `prisma-rotes-licht` (Vorhersage:
rotes Licht durchs Prisma ergibt einen roten Fleck, das Prisma färbt nicht), `modell-grenze` (Rückblick: das Strahlenmodell erklärt nicht, warum Blau stärker gebrochen wird).
Schlusssatz mit Verweis auf „Strahlung und Klima“ (`lernapps/physik-strahlung-klima`) und die Wellenlänge steht im Rückblick von Seite 2; das Wellenmodell wird nicht eingeführt.

## Wie die Bedingungen erfüllt sind

- Werte nur in der Zeichnung: Streifen mit drei Feldern (R, G, B) und Name der Farbe als Text; beim Prisma Lage und Weg der Strahlen. Ergebnisse (Strahl nach dem Gegenstand, was das Auge sieht, Buchstaben am Schirm) sind bis „Prüfen“ verdeckt.
- Rückmeldungen nennen Fehler und Weg, nie die Antwort (Test prüft, dass die Lösung nicht im Satz steht).
- Optionen gleich lang (Test: höchstens 5 Zeichen Unterschied), richtige Antwort an wechselnden Plätzen (Test: mindestens 3 Plätze). Bei den Auswahlfeldern „Oben/Mitte/Unten“ bleibt die natürliche Reihenfolge.
- Echtzeit: nach „Prüfen“ läuft das Licht in 3 s (`LAUFZEIT`) von der Lampe zum Ende, Uhr `performance.now()`, danach Standbild; bei `prefers-reduced-motion` sofort Standbild. Test: `fortschrittBei(1500) = 0,5`, `fortschrittBei(2000) = 2/3`. Der Ablauf ist eine Anzeigezeit (Licht ist in Wirklichkeit fast sofort da); die Seite sagt das.
- Keine eigenen Farben: `currentColor` und `--page-*`; Anteile durch Strichmuster (durchgezogen, gestrichelt, gepunktet), Feldfüllung (schräg, Punkte, Linien) und Buchstaben.
- Anzeige und Prüfung rechnen mit derselben Funktion (`kette`, `prismaSzene`, `amSchirm`); Tests vergleichen die Lösung der Aufgabe mit der Anzeige-Rechnung.
- Brechzahlen im Prisma: 1,44 / 1,52 / 1,60 (rot / grün / blau), Scheitelwinkel 50°. Das weicht vom Vorschlag 1,51 / 1,52 / 1,53 ab, weil bei 1,51 bis 1,53 die drei Flecken bei 360 px übereinander liegen. Die Seite sagt, dass die Unterschiede stark vergrößert sind.

## 360 px

Geprüft in einem Teststand (Playwright, Viewport 360 px, `.vibe/harness/`, Screenshots in `.vibe/harness/out/`): `prisma`, `spektrumfilter`, `spektrumkoerper`, `anteil` je 5 Seeds (Seeds 3 bis 7) nach „Prüfen“, `koerper` und `kette` je 2 bis 3 Seeds, vor und nach „Prüfen“. Beschriftungen überlappen nicht; Schrift 12 px bei viewBox-Breite 320, also etwa 11,2 bis 12,9 px.
Anfangs waren die Beschriftungen am Schirm (R dunkel) abgeschnitten und die Feldmuster zu dunkel; behoben (Maßstab, Muster mit halber Deckkraft).

## Offen und nicht geprüft

- Ganze Seiten im echten Explainer bei 360 px: nach dem Build (grün, ohne Zeile `file:line`) beide Seiten geladen: keine seitliche Verbreiterung (scrollWidth 360), Farbbox lesbar, keine Konsolenfehler. Die Aufgaben der Seiten im echten Explainer nicht einzeln durchgeklickt (dort nur die Einstiegs-Farbboxen als Bild geprüft); `lernapps check` nicht gelaufen.
- Hinweis des Builds (Info, keine Warnung): `prisma-reihenfolge` hat 28 und `filter-im-spektrum` 6 verschiedene Aufgaben statt 67. Ursache: wenige Kombinationen aus Spitze, gefragtem Rand und Filter. Abhilfe wäre eine zweite Lampenfarbe im Prisma; nicht gebaut.
- `Farbbox.vue` hat etwa 485 Zeilen (Brief: etwa 450); die Rechnung steht in `Farbe.ts`, Größe unter 20 kB gzip nicht eigens gemessen (der Build meldet keinen Verstoß).
- Links: `Absorption_(Physik)`, `Infrarotstrahlung`, `Prisma_(Optik)` bei Wikipedia einzeln geöffnet (die Seiten gibt es und passen zur Frage); Inhalt nicht Satz für Satz geprüft.
- Kein Laientest und kein Fachcheck durch frische Prüfer; Tastaturbedienung nur über Standard-Elemente (Auswahlfelder, Radioknöpfe, Knöpfe) vorgesehen, nicht von Hand durchgespielt.
- Fachliche Vereinfachungen, die der Fachcheck prüfen soll: Drei Anteile als Modell (gelb = Rot + Grün), Filter werfen nichts zurück, der Körper „magenta“ statt „violett“ (Violett bleibt dem Spektrum vorbehalten).
- Aufräumen für den Konduktor: `.vibe/vitest.farbe.config.ts`, `.vibe/harness/`, `.vibe/reorder.py`, `.vibe/site-farben/` sind Hilfsdateien und gehören nicht in den Commit.
