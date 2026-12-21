---
name: app-content
description: Use for any content work in this app - researching, writing, extending, correcting or reviewing its competencies, chapters, pages, rounds, questions, exercises, figures, terms or sources. This app's own content decisions; they take precedence over the generic lernapps content skills. Load it before you change any content.
---

# Content guide of this app

Explainer „Licht und Sehen“ (Issue lernapps/apps#369, Epic #376), Strang `physik/elektromagnetische-strahlung` der Lernlandkarte Physik. Nur Deutsch. Der Stand unten ist der Plan; der Abschnitt „Built“ am Ende hält fest, was gebaut wurde.

## Curriculum

Deutschland, Sekundarstufe I, Klassen 5 bis 8. Orientierung: Lernlandkarte Physik (`map/physik.yaml` in lernapps/apps), Bildungsstandards Physik (KMK, MSA 2024), Kerncurricula der Länder (Quellenkürzel in der Karte). Die Karte entscheidet; der Explainer ändert sie nicht. Auffälligkeiten kommen als Kommentar in lernapps/apps#679.

## Competencies

Alle 13 Bausteine, eine Seite je Baustein (Ordner = Kapitel, Datei = Baustein-ID).

1. `strahlen` (5-6): `geradlinige-lichtausbreitung`, `lichtquellen-und-sehen`, `schatten`, `streuung`
2. `sonne-erde-mond` (7-8): `mondphasen`, `finsternisse`
3. `spiegel-brechung` (7-8): `reflexion`, `brechung`, `totalreflexion-lichtleiter`
4. `linsen-auge` (7-8): `sammellinse-abbildung`, `auge-und-sehhilfen`
5. `farben` (7-8): `absorption-emission-transmission`, `farben-und-spektralzerlegung`

Die „Ich kann“-Sätze stehen in der Karte (iCan). Kein Baustein verlangt etwas außerhalb des Strangs: kein Recap.

## Content structure

Jede Seite: Abschnitt `einstieg` (erster Versuch an einer Anzeigekomponente, Text für Lesende ohne JavaScript im `nojs`), `erklaerung` (kurz, Merksatz), `uebung` (Aufgabenkomponenten, Fragen, `generated`). Höchstens 350 Wörter, Zahlen einer Aufgabe nur in der Zeichnung.

## Terminology

Lichtbox (das Brett, auf dem Lampen, Spiegel, Glas, Linsen stehen), Strahl, Lot (Senkrechte auf der Fläche), Einfallswinkel und Ausfallswinkel immer zum Lot, Schirm, Kernschatten, Halbschatten, Brennpunkt, Bildweite, Gegenstandsweite. „Strahl“ ist ein Bild für den Weg des Lichts (Modell). Das Wellenmodell kommt nicht vor; das Wort Wellenlänge nur im Schlusssatz von Kapitel 5 als Verweis auf `lernapps/physik-strahlung-klima`.

## Exercise patterns

Jede Übungskomponente folgt dem Explainer-Vertrag (`answer`, `seed`, `checked`; Modul mit `generate`, `check`, `solution`, `wrong`, `reason`, `describe`, `about`, `template`, `params`, `mistakes`, `show`, dazu `naiv`). Anzeige und Prüfung rechnen mit demselben Kern (`Licht.ts`, `Mond.ts`, `Farbe.ts`). Zu jeder Komponente gehört ein Test mit einem naiven Löser, der auf mindestens 70 % der 67 Seeds falsch liegt; zu jedem `generated`-Block ein Eintrag in `test/naiv/<kapitel>.ts`. Der Übungsstrahl erscheint erst nach „Prüfen“ in Echtzeit und bleibt stehen. Rückmeldungen nennen den Fehler und den Weg, nie das Ergebnis.

## Figures

Alle Zeichnungen sind SVG in den Komponenten. Keine eigenen Farben für Bedeutungen: Linienart, Füllung und Beschriftung unterscheiden. Schrift mindestens 11 px bei 360 px Breite. Jede Zeichnung hat einen Text für Screenreader und für Lesende ohne JavaScript.

### Linien und Flächen (gilt in jeder Komponente)

| Zeichen | Bedeutung | Beschriftung |
|---|---|---|
| durchgezogen, mit Pfeilspitze | Lichtstrahl | mehrere Strahlen in einer Zeichnung: Name am Strahlende (A–D, R/G/B, „1“/„2“ für Lampe 1/2) |
| gestrichelt | nur das Lot | „Lot“ |
| strichpunktiert | Achse oder Bezugsebene (Linsenachse, Faserachse, Erdbahnebene) | „Achse“, „Erdbahnebene“ |
| gepunktet | vorher, ohne, danach, deine Antwort, Lineal (Spiegel vorher, Weg ohne Block/Prisma, Ort danach, dein angenommener Weg nach falscher Antwort) | „vorher“, „ohne …“, „danach“, „dein Strahl“ |
| dünn durchgezogen, ohne Pfeil | Bahn, Rand, Strahlen des Lichtfächers, die an der Blende enden | „Bahn“ |
| dick durchgezogen | Wand: Blende, Schirm, Spiegel | „Blende“ (mehrere: „1“, „2“, „3“), „Schirm“, „Spiegel“ |
| grau gefüllt | Gegenstand im Licht (Pappe, Blende, Abdeckung) | „Gegenstand“, „Blende“ |
| dunkel gefüllt | kein Licht: Kernschatten, Nachtseite, dunkle Mondhälfte | „Kernschatten“, „Nacht“ |
| hell gefüllt (hellgrau) | Halbschatten | „Halbschatten“ |
| weiß | hell | – |
| // auf der Bank | Bruchstelle: hier fehlt ein Stück der Bank, die Skala zählt dahinter richtig weiter (Kapitel 1, eingeführt auf `geradlinige-lichtausbreitung`, Block `blende-bruchstelle`) | Skala in cm |

Strahlen, die mehrere sind (zwei Lampen, Farben R/G/B), unterscheiden sich durch den Namen am Strahl; ein Strichmuster dafür ist verboten, weil gestrichelt und gepunktet schon belegt sind. Muster zusätzlich zur Füllung nur, wo der Kontrast es braucht.

## Components

Jede Komponente wird beim ersten Einsatz in der App mit einer kleinen Geschichte eingeführt (2–4 Sätze, „Stell dir vor …“, Alltag der Stufe), danach: was man sieht, was man bedient. Eine Aufgabenkomponente bekommt vor ihrer ersten Aufgabe einen Satz Geschichte und „So antwortest du“. Auf jeder weiteren Seite nennt der Text die Bedienelemente, die dort vorkommen. Nichts Ungenutztes: Was eine Komponente auf einer Seite zeigt (Regler, Legende, Beschriftung, Größe), kommt im Text der Seite vor oder wird dort gebraucht.

| Komponente | Einführung (Seite, Block) | Geschichte | Bedienung | Begriffe | Beschriftung in der Zeichnung |
|---|---|---|---|---|---|
| Schattenbox | strahlen/geradlinige-lichtausbreitung, `blende-ausprobieren` | Taschenlampe im dunklen Zimmer, Pappe mit Loch, Fleck an der Wand | Regler „Höhe der Lampe“, „Höhe der Lampe 2“, „Höhe des Lochs“, „Abstand Lampe – Gegenstand“ (bei zwei Lampen „Abstand Lampen – Gegenstand“), Schritt 1 cm; Kästchen „Lampe an“, „Ball da“, „Fläche ist rau“, „Nebel in der Luft“ (das Lineal-Häkchen gibt es nicht mehr) | Lampe, Blende, Loch, Schirm, Fleck, Gegenstand, Pappe (ein Gegenstand im Weg, die Frage nennt sie), Kernschatten, Halbschatten, Bruchstelle | Lampe (1, 2) mit Höhe, Blende (1, 2, 3), Loch mit Höhe, Schirm, Fleck, Ziel mit Höhe, Gegenstand, Pappe, Kernschatten, Halbschatten, danach, Auge, Ball, Marken A–E (mit Höhe bei Bruchstelle), Skala in cm, bei Bruchstelle die Orte unter der Bank |
| SchattenAufgabe | strahlen/geradlinige-lichtausbreitung, `fleck-marke` | Mia will den Lichtfleck auf eine Marke am Schirm bringen | Auswahl „Marke A…“, Regler (Schritt 1 cm), Kästchen „Auge A…“/„Beobachter A…“, Auswahl je Punkt „hell / Halbschatten / Kernschatten“, Auswahl „Bild 1…4“; danach „Prüfen“, der Strahl läuft in Echtzeit | wie Schattenbox | wie Schattenbox |
| Mondbahn | sonne-erde-mond/mondphasen, `bahn-ausprobieren` | Jeden Abend zur gleichen Zeit aus dem Fenster nach dem Mond schauen | Regler „Stellung des Monds auf der Bahn“ (5°), Knöpfe „Eine Marke zurück/weiter“, „Mond laufen lassen“; Auswahl „Neumond/Vollmond“, Regler „Monate später“ | Bahn, Marke, Neumond, zunehmend, Vollmond, abnehmend, Erdbahnebene | Sonne, Erde, Mond, Marken, Erdbahnebene |
| MondAufgabe | sonne-erde-mond/mondphasen, `marke-stellen` | Lea hat den Mond fotografiert und will wissen, wo er auf der Bahn stand | Auswahl „Marke 1–8“ (auch Klick), Auswahl der Scheibe, Auswahl „Deine Antwort“ | wie Mondbahn | wie Mondbahn; Scheibe „So sieht die Erde den Mond“ |
| Mondschatten | sonne-erde-mond/finsternisse, `sonnenort-ausprobieren` | Mitten am Tag wird es für ein paar Minuten dunkel | Regler „Dein Ort“ | Kernschatten, Halbschatten, Nachtseite | Sonne, Erde, Mond, Du, Orte A–D, Kernschatten, Halbschatten |
| Lichtbox | spiegel-brechung/reflexion, `spiegel-ausprobieren` | Mit einem Taschenspiegel einen Sonnenfleck an die Tafel lenken | Regler mit − / + „Spiegel drehen“, „Einfallswinkel“, „Winkel zur Achse“ (1°); Auswahl „Stoff“, „Der Strahl kommt aus“ | Lot, Einfallswinkel, Ausfallswinkel, Brechungswinkel, Grenzwinkel, Totalreflexion, Achse | Lampe, Spiegel, Lot, vorher, Stoffnamen, Achse, Winkel in ° |
| LichtAufgabe | spiegel-brechung/reflexion, `winkel-ablesen` | Ein Laserstrahl in einem Escape-Raum soll über Spiegel ins Ziel | Regler mit − / +, Eingabe „Deine Antwort in Grad“, Auswahl „Deine Antwort“, Kästchen | wie Lichtbox | wie Lichtbox; Wege A–D mit Namen am Strahl |
| Linsenbox | linsen-auge/sammellinse-abbildung, `schirm-suchen` | Mit einer Lupe das Fenster auf die Wand abbilden | Regler mit − / + in Kästchen „Gegenstandsweite g“, „Brennweite f“, „Schirm“, „Brennweite der Augenlinse“; Auswahl „Linse abdecken“, „Brille“; Kästchen „Parallelstrahl bis zur Linse zeigen“, „Mittelpunktstrahl zeigen“ | Sammellinse, Brennpunkt F, Brennweite f, Gegenstandsweite g, Bildweite b, Parallelstrahl, Mittelpunktstrahl, Netzhaut, Augenlänge | Gegenstand, Linse, F, 2F, Achse, Schirm, Netzhaut, Brille, scharf/unscharf |
| LinsenAufgabe | linsen-auge/sammellinse-abbildung, `weg-hinter-linse` | Ein Fotoapparat soll scharf stellen | Auswahl „Deine Antwort“; Regler und Kästchen der Linsenbox | wie Linsenbox | wie Linsenbox |
| Farbbox | farben/absorption-emission-transmission, `kette-ausprobieren` | Ein roter Scheinwerfer im Theater auf einem weißen Kleid | Auswahl „Lampe“, „Filter“, „Körper“, „Prisma“; Knopf „Licht laufen lassen“ | Anteil, R/G/B, Filter, Körper, Absorption, Transmission, Emission, Prisma, Spektrum | Lampe, Filter, Körper, Auge, Schirm, Felder R/G/B, Strahlen mit Namen R/G/B |
| FarbAufgabe | farben/absorption-emission-transmission, `vorgang-zuordnen` | Die Bühnentechnik plant Licht für ein Stück | Auswahl „Deine Antwort“ | wie Farbbox | wie Farbbox |

Diese Tabelle ist das Soll; die Kapitel-Slices gleichen die Komponenten an. Ändert sich eine Bedienung, ändert sich die Zeile hier im selben Commit.

## Exercises that need the page (Runde 2)

- Jede Aufgabe braucht einen Gedanken der Seite (Regel, Begriff, Größe, Tabelle), der nicht im Aufgabentext steht. Fehlt er auf der Seite, kommt ein kurzer Block dazu oder die Aufgabe fliegt raus.
- Gibt es eine Zeichnung, stehen die Zahlen dort. Lineal-Abkürzungen am Bildschirm sind zu verhindern (Bruchstelle, Ziel jenseits der Zeichnung).
- Je Generator mehrere naive Löser (Alltag, Dreisatz mit Textzahlen, konstante Antwort, größte Zahl); jeder liegt bei mindestens 70 % der 67 Seeds falsch, keine konstante Antwort und nicht „die größte Zahl“ trifft mehr als 30 %.
- Aufgaben mit nur zwei Antworten meiden; bleibt eine, Begründung im Laientest-Bericht.
- Kein Pool unter 67 verschiedenen Aufgaben, wo der Generator mehr hergibt.
- Übungs-IDs bleiben, auch wenn die Art wechselt.

## Sources

Fachwissen und die Lernlandkarte (lernapps/apps, `map/physik.yaml`). Keine Fremdtexte, keine Bilder Dritter. Brechzahlen gerundet (Wasser 1,33, Glas 1,5).

## Adding a chapter or round

1. Baustein in der Karte prüfen (`iCan`, `requires`); Kapitelordner `src/<kapitel>/` mit `chapter.yaml`, Seite je Baustein; das Kapitel in `src/app.yaml` eintragen.
2. Übungsart wählen und eine Komponente erweitern oder eine neue mit Rechenkern, Anzeige, Aufgabe und Test anlegen.
3. Naiven Löser schreiben (`test/naiv/<kapitel>.ts` oder `naiv(task)`), danach die Aufgaben; `npx vp build`, `npx vp check --fix`, `npx --no -- lernapps check`.
4. Laientest durch einen frischen Prüfer, Bericht in `.vibe/laientest.md`.

## Rules learned from mistakes

Aus dem Laientest des Vorbilds `physik-bewegung-kraft` und der ersten Runde hier:

- Zahlen einer Aufgabe stehen in der Zeichnung, nie im Aufgabentext; die Rückmeldung nennt den Fehler und den Weg, nie das Ergebnis.
- Optionen sind gleich lang und gleich gebaut; jede falsche Option ist eine echte Fehlvorstellung; die richtige steht an wechselnden Plätzen.
- Der Übungsstrahl oder Ablauf erscheint erst nach „Prüfen“, läuft in Echtzeit und bleibt stehen; unter `prefers-reduced-motion` ein Standbild. Sonst probiert man nur, statt vorherzusagen.
- Ablesen und Einsetzen allein sind Alltagswissen: Aufgaben prüfen, was nur die Seite lehrt (Regel, Fehler finden, Vorhersage mit Begründung).
- Jede Aufgabenkomponente hat einen naiven Löser im Test; er muss auf mindestens 70 % der 67 Seeds falsch liegen.

## Built

Komponenten in `src/components/` (Rechenkern, Anzeige, Aufgabe, Test):

- Kapitel 1: `Schatten.ts`, `SchattenZeichnung.ts`, `Schattenbox.vue` (art: blenden, sehen, schatten, streuung), `SchattenAufgabe` (art: fleck, ausrichten, weg, augen, punkte, aenderung, blickpunkte, nebel); Daten `src/data/licht-dinge.yaml`.
- Kapitel 2: `Mond.ts`, `Mondbahn.vue`, `Mondscheibe.vue`, `Mondschatten.vue`, `MondAufgabe` (Phase, Stellung, Tage, Erdschatten, Finsternis); Daten `mond-phasen.yaml`, `mond-folge.yaml`.
- Kapitel 3: `LichtSpiegel.ts`, `LichtBrechung.ts`, `LichtTotal.ts`, `LichtTypen.ts`, `LichtZeichnung.ts/.vue`, `Lichtbox.vue` (art: spiegel, glas, lichtleiter), `LichtAufgabe` (neun art-Werte); Daten `licht-uebergaenge.yaml`, `licht-grenzfaelle.yaml`, `licht-messreihen.yaml`.
- Kapitel 4: `Linsen.ts`, `LinsenBild.ts`, `Linsenbox.vue` (art: linse, auge), `LinsenAufgabe` (acht art-Werte).
- Kapitel 5: `Farbe.ts`, `Farbbox.vue` (art: kette, prisma), `FarbAufgabe` (art: anteil, koerper, kette, prisma, spektrumfilter, spektrumkoerper); Daten `farben-lichter.yaml`, `farben-filter.yaml`, `farben-koerper.yaml`.
- Gemeinsam: `Licht.ts` (Strahlen, Spiegel, Brechung, Linse, Schatten, Zufall).

Der Bericht je Kapitel steht in `.vibe/bericht-<kapitel>.md`, der Laientest in `.vibe/laientest.md`. Naive Löser der `generated`-Blöcke: `test/naiv/<kapitel>.ts`.
