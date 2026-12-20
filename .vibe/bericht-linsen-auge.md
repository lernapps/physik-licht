# Bericht Kapitel 4 `linsen-auge`

## Dateien

- Seiten (ersetzt): `src/linsen-auge/sammellinse-abbildung.yaml`, `src/linsen-auge/auge-und-sehhilfen.yaml`.
- Rechnung: `src/components/Linsen.ts` (Sammellinse mit Schirm, Auge mit Brille, Echtzeit `lageBei`, `kuerze`), `src/components/LinsenBild.ts` (die Linien, die gezeichnet werden; nutzt `verfolge` aus `Licht.ts`). `Licht.ts` unverändert, kein Fehler gefunden.
- Komponenten: `Linsenbox.vue` (Anzeige, `art: linse | auge`) mit `Linsenbox.test.ts`; `LinsenAufgabe.ts`, `.vue`, `.test.ts` (8 `art`-Werte); `Linsen.test.ts`.
- Naiver Löser der generated-Blöcke: `test/naiv/linsen-auge.ts` (`bildhoehe`, `baum-netzhaut`).
- Hilfsdateien in `.vibe/` (nur für mich, können weg): `linsen-probe.sh` (baut und testet Kapitel 4 in einer Kopie des letzten Commits, weil fremde Komponenten ohne Test den Build des Ordners stoppen), `linsen-vt.config.ts`, `linsen-shot.mjs`, `linsen-aufgabe-shot.mjs` (Playwright bei 360 px).

## Aufgabenarten

Alle Aufgaben zeigen vor „Prüfen“ weder Strahlen noch Bild noch Unschärfe (`erst`). Nach „Prüfen“ läuft das Licht in Echtzeit (4 Kästchen/s, Uhr `performance.now()`), bleibt stehen, unter `prefers-reduced-motion` ein Standbild. Richtig bei Zahlen heißt: Das Bild wird mit dieser Stellung nach der Rechnung der Anzeige scharf (Unschärferadius ≤ 0,2 Kästchen). Anzeige und Prüfung benutzen `schirmBild`/`augenBild`.

| Komponente / Block | `art` | prüft | Fehlvorstellung | naiver Löser, falsch auf 67 Seeds |
|---|---|---|---|---|
| LinsenAufgabe | `schirm` | Schirm so stellen, dass das Bild scharf ist; g und f an den Kästchen ablesen, Knöpfe zeigen Parallelstrahl bis zur Linse und Mittelpunktstrahl | Bild liegt so weit hinter der Linse wie der Gegenstand davor / im Brennpunkt | Schirm bei g: 61 (91 %) |
| LinsenAufgabe | `bild` | Größe und Lage des Bildes aus g gegen F und 2F; Fall „kein Bild“ | Bild steht aufrecht | „größer, richtig herum“: 67 (100 %) |
| LinsenAufgabe | `strahl` | Weg eines Strahls hinter der Linse (Parallel-, Brennpunkt-, Mittelpunktstrahl) | Linse lenkt den Strahl nicht ab | „gerade weiter“: 51 (76 %) |
| LinsenAufgabe | `abdecken` | halbe Linse oder halber Gegenstand abgedeckt | halbe Linse gibt halbes Bild | abgedeckter Teil fehlt: 54 (81 %) |
| LinsenAufgabe | `naeher` | Gegenstand rückt näher oder weg: wohin der Schirm rückt, wie sich die Bildgröße ändert | Schirm folgt dem Gegenstand | gleiche Richtung: 67 (100 %) |
| LinsenAufgabe | `bildpunkt` | Bildpunkt vor, auf oder hinter der Netzhaut (ferne und nahe Gegenstände) | Das Auge sieht immer scharf | „auf“: 54 (81 %) |
| LinsenAufgabe | `brille` | Brille wählen; nach „Prüfen“ zeigt die Zeichnung die gewählte Brille mit der Rechnung | Sammel- und Zerstreuungslinse vertauscht | vertauscht: 67 (100 %) |
| LinsenAufgabe | `nah` | Brennweite der Augenlinse für einen nahen Pfeil so stellen, dass sein Bild auf der Netzhaut liegt | Augenlinse bleibt wie für ferne Gegenstände | f = Augenlänge: 67 (100 %) |
| generated `bildhoehe` | | Bildhöhe aus B : G = b : g | Bild gleich groß | B = G: 100 % |
| generated `baum-netzhaut` | | Bild eines Baums auf der Netzhaut (Augenlänge 24 mm) | Bild so hoch wie der Baum | B = G: 100 % |

Dazu Fragen: Seite 1 `tims-zeichnung` (Fehler finden), `fenster-an-der-wand` (Vorhersage mit Begründung); Seite 2 `jans-brille` (Fehler in einer Brillenbegründung), `buch-und-berg` (Vorhersage mit Begründung). Optionen sind ähnlich lang (Test: Unterschied höchstens 5 Zeichen, die richtige höchstens 4 über der kürzesten, wechselnde Plätze); bei `brille` und `jans-brille` bleiben Fachwörter länger. Die Rückmeldungen nennen den Fehler und den Weg, nie das Ergebnis (Test).

## Prüfung

- Tests (`Linsen*.test.ts`, `test/naiv.test.ts`): 59 bestanden in der Kopie des letzten Commits mit meinen Dateien. Dazu: Parallel- und Mittelpunktstrahl kreuzen sich bei der Bildweite; Echtzeit (2000 ms = 2 s Lichtweg); die richtige Brille macht scharf, die falsche nicht; die Lösung von `nah` ist scharf, ±0,5 nicht; höchstens zwei Reglerstellungen des Schirms sind richtig.
- `npx vp build` in der Kopie: keine Zeile Warnung. Hinweise (info) bleiben: `schirm-vorhersagen` hat 49, `baum-netzhaut` 32, `bildpunkt-lage` 32, `brille-waehlen` 30, `linse-nachstellen` 9 verschiedene Aufgaben statt 67 (die Zahlenbereiche mit scharf ablesbaren Bildweiten sind klein).
- `npx vp check --fix` (in der Kopie, dann zurückkopiert) und `lernapps check`: keine Funde zu Kapitel 4.
- 360 px (Playwright, Screenshot angesehen): Seite 1 ganz, Seite 2 ganz, Aufgaben `schirm` (Seed 1, 5), `bild` (3, 10), `abdecken` (1, 5, 10), `strahl` (1, 5), `naeher` (1), `bildpunkt` (3), `brille` (1), `nah` (1), jeweils vor und nach „Prüfen“. Schrift 13,5 im viewBox 320, in der schmalsten Aufgabenkarte (267 px) etwa 11,3 px. Keine überlappenden Beschriftungen gesehen außer: „Schirm“ liegt bei Stellung 1 auf dem Doppelpfeil der Linse; „2F“ und „F“ am rechten Rand liegen unter einem Strahl (mit Rand gegen den Hintergrund lesbar). Die Beschriftung „Brille“ habe ich nach der Änderung nicht noch einmal angesehen.

## Offen und nicht geprüft

- `Linsenbox.vue` hat nach dem Formatieren 710 Zeilen (Brief: etwa 450); gzip des Codes etwa 5,6 kB. Ein Abspalten des Schirmbilds in eine zweite Komponente habe ich nicht gemacht.
- Laientest nicht gemacht (keine Sub-Agenten). Vermutung: `schirm` ist mit den Knöpfen „Parallelstrahl bis zur Linse“ und „Mittelpunktstrahl“ ohne die Seite probierbar; ohne die Regel „Parallelstrahl läuft durch den rechten F“ fehlt der Weg hinter der Linse. `bildpunkt` setzt „ferne Strahlen laufen durch F“ voraus (steht auf Seite 1).
- Das Wikipedia-Links (`Linse_(Optik)`, `Brennweite`, `Kurzsichtigkeit`, `Akkommodation_(Auge)`) habe ich nicht aufgerufen; der Check meldete keinen Fehler.
- Der Link von Seite 1 auf `/spiegel-brechung/brechung/` und von Seite 2 auf Seite 1 sind geprüft (Build). Der Inhalt von `brechung` ist ein Platzhalter eines anderen Kapitels; die Seite 1 setzt nur voraus, dass „Glas lenkt Licht ab“ dort steht.
- Im Kapitel wird das Strahlenmodell nicht als Modell mit Grenze benannt (Aufgabe von Kapitel 5).
- Ich habe auf Port 4173 einen fremden Python-Server beendet (Verwechslung mit meinem eigenen); er diente nur als statischer Server.
