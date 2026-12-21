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

## Laientest: Funde und Entscheidungen (Überarbeitung)

Quelle: `/tmp/physik-licht-laientest/B.md`, Abschnitte 6 und 7. 11 Funde „ohne die Seite gelöst“: 7 behoben, 4 bleiben (mit Grund). Dazu die Anzeigefehler.

| Aufgabe | Fund | Entscheidung |
|---|---|---|
| `vorgang-zuordnen` | 5 von 5 durch Streifen lesen; Fachwörter durch Ausschließen | bleibt teilweise: Die Zuordnung „lässt durch“ ↔ Transmission, „verschluckt“ ↔ Absorption ist Wissen der Seite (Definitionen), die Aufgabe ist der Baustein. Verteilung geändert: Folge T-A-E-Z-A-E-… statt A-E-A-T-A, erste fünf Antworten Transmission, Absorption, Emission, Zurückwerfen, Absorption. Naiver Löser 72 % falsch. |
| `koerper-im-licht` | 5 von 5; Nr. 4 und 5 gleich | behoben: feste Mischung je Fallklasse (`ziehe`), keine Wiederholung in den ersten 25 Nummern; Klassen teils/dunkel/gleich/Malkasten-Falle; Option „grün“ (Gelb + Blau) bei gelbem Körper im blauen Licht, Rückmeldung nennt Malfarben. Naiver Löser 84 % falsch. |
| `filterkette` | Nr. 1–5 immer „Dunkel“; Nr. 6 ohne Option „Dunkel“ | behoben: Klassen teils/dunkel/gleich/Malkasten (Gelbfilter + Blaufilter), „dunkel“ in 60 % der nicht dunklen Aufgaben als Option; 67 verschiedene Aufgaben. Naiver Löser 85 % falsch. |
| `anteile-am-auge` | Nr. 1–7 immer 0 | behoben: `where` verlangt Antwort 1 oder 2 (kleiner als die Zahl der Körperanteile) oder 0 nur bei Körper mit ≥ 2 Anteilen und Filter mit 2 Anteilen. Seeds 1–12: 1,1,1,0,1,1,1,2,… (0: 19×, 1: 44×, 2: 4× von 67). Bleibt: Antwort 1 überwiegt, mehr Spielraum gibt das Modell (Filter lassen höchstens 2 Anteile durch) nicht her. Naiver Löser 100 % falsch. |
| `filter-faerbt` (Mia) | Alltag; richtige Option die längste | Optionen auf 52–54 Zeichen angeglichen, richtige nicht die längste, Platz 2. Der Alltagsweg bleibt: Die Frage ist das Fehlerfinden zur Fehlvorstellung „Filter färben“, die Seite liefert die Begründung. |
| `fernbedienung` | Alltag; Option 4 so lang wie 1 | Optionen auf 53–55 Zeichen angeglichen, dritte Option durch „Batterie leer“ ersetzt. Sachlich unverändert (Handykamera zeigt Infrarot nicht mit jedem Gerät, Filter; kein Wellenmodell; Rückblick mit Modellgrenze und Verweis auf `lernapps/physik-strahlung-klima` bleibt). Der Alltagsweg bleibt: Die Frage prüft die Deutung eines Versuchs ohne Ergebnis. |
| `gelb-unter-blau` | Malkasten falsch gelöst | Optionen auf 46–47 Zeichen angeglichen, richtige an Platz 1. Malkasten zusätzlich in `koerper-im-licht`, `filterkette` und der neuen Frage `malkasten-filter` (Gelb- und Blaufilter hintereinander) als Fehlvorstellung; Merke nennt es. |
| `prisma-reihenfolge` | Strahlen durchgezogen trotz Legende; Regenbogen-Weg 1 von 5 | behoben: Strichmuster (durchgezogen, gestrichelt, gepunktet) immer, auch vor „Prüfen“. 7 von 10 Aufgaben fragen nach dem gedrehten Prisma (Zeichnung zeigt es nach „Prüfen“ gedreht), 3 nach der gezeigten Lage. Merke sagt: nicht die Lage, sondern die Ablenkung zählt; Erklärung nennt „Ablenkung zur Basis“; Einstieg fragt „Im Regenbogen liegt Rot oben. Gilt das auch hier?“. Neue Fragen `regenbogen-prisma` (Vorhersage mit Begründung, Regenbogen als Option) und `karte-fehler` (Fehler finden). Naiver Löser 91 % falsch. |
| `filter-im-spektrum` | Filter ohne Angabe, nur raten | behoben: drei Felder R, G, B am Filter (gefüllt = geht durch, ohne eigene Farben), Legende nennt sie; wie oben 7 von 10 mit gedrehtem Prisma. Naiver Löser 87 % falsch. |
| `karte-im-spektrum` | Regenbogen-Weg, Strahlen nicht unterscheidbar | Strahlen jetzt durch Muster unterscheidbar. Bleibt zum Teil: Die Aufgabe ist der Baustein (Muster der hellen Flecken lesen, Anteile zur Farbe zusammensetzen, Tabelle von Seite 1); ein Laie braucht dafür „Rot + Grün = Gelb“ von Seite 1. Naiver Löser 82 % falsch. |
| `prisma-rotes-licht` (Ben) | Alltag (roter Laser bleibt rot) | bleibt: Kontrollfrage zur Fehlvorstellung „Prisma färbt“; der Alltag trägt hier zufällig die richtige Physik. Optionen 51–55 Zeichen, richtige nicht die längste. |
| `modell-grenze` (Rückblick) | richtige Option die längste, nur eine Option zu Farben | behoben: drei Optionen zu Farben/Schatten aus dem Modellbereich, Längen 46–50, richtige Option an Platz 2. |

Weitere Änderungen: Rückmeldungen der Prisma-Aufgaben nennen Fehler und Weg (nicht die Lösung, nicht „Rot ist …“); Strahl-Strichmuster und Feld-Muster in der Prisma-Zeichnung teilen sich dieselben Muster wie die Kette; `Farbbox.vue`: `abspielen` läuft mit `flush: "post"`, damit das Drehen des Prismas nach „Prüfen“ den Echtzeit-Ablauf nicht abbricht.
Dateien geändert: `src/components/Farbe.ts` (`malkastenGruen`, Legende), `Farbbox.vue`, `FarbAufgabe.ts`, `FarbAufgabe.vue`, `FarbAufgabe.test.ts` (neue Tests: gedrehtes Prisma, erste Aufgaben ohne Wiederholung und mit wechselnden Antworten, Malkasten), `test/naiv/farben.ts` (nur Kommentar), `src/farben/absorption-emission-transmission.yaml`, `src/farben/farben-und-spektralzerlegung.yaml`.

Prüfung: `npx vp test run` 279 Tests grün, `npx vp check --fix` ohne Befund, `npx vp build` ohne `file:line`-Warnung; die Tutor-Seite von Seite 1 ist 62,4 kB (Grenze 64 kB; dafür `about`-Texte und Aufgabentexte der Tutor-Tabelle gekürzt). Bei 360 px mit Playwright geprüft (scrollWidth 360, keine Konsolenfehler, Screenshots angesehen): `prisma-reihenfolge` Nr. 1, 2; `filter-im-spektrum` Nr. 1, 3, 5; `karte-im-spektrum` Nr. 1–3; `filterkette` Nr. 1, 2, 4; `koerper-im-licht` Nr. 1, 2, 6; `vorgang-zuordnen` Nr. 1–5 (nur Seitenbreite, Bilder nicht einzeln angesehen). Die Beschriftung „Filter“ wird in manchen Lagen von einem Strahl gekreuzt (Umrandung in Seitenfarbe macht sie lesbar).
Nicht geprüft: kein neuer Laientest, Tastaturbedienung nicht von Hand, `lernapps check` nicht gelaufen. Die Vielfalt der Prisma-Aufgaben bleibt klein (`prisma-reihenfolge` 12, `filter-im-spektrum` 8, `karte-im-spektrum` 9 verschiedene von 67); eine zweite Lampenfarbe wäre der Weg. Die Fachwörter Transmission/Absorption/Emission stehen weiter erst in der Erklärung (nicht im Einstieg), deshalb nicht geändert. Hilfsdateien liegen unter `/tmp/farben-ue/`; im Repo keine neuen.
