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

Alle Zeichnungen sind SVG in den Komponenten. Keine eigenen Farben: Linienart, Muster und Beschriftung unterscheiden (Strahlen durchgezogen, Lot gestrichelt, Hilfslinien punktiert). Schrift mindestens 11 px bei 360 px Breite. Jede Zeichnung hat einen Text für Screenreader und für Lesende ohne JavaScript.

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
