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

## Laientest: Funde und Entscheidungen

Die Tabelle „Aufgabenarten“ oben gilt mit diesen Änderungen: `strahl` (7 von 10 Aufgaben Brennpunktstrahl), `bild` (5 von 10 zwischen F und 2F, Option „größer, richtig herum“ steht immer da), `abdecken` (Linse, Gegenstand oder beides; 6 mögliche Antworten, je 4 Optionen), `naeher` (jetzt: Wo steht der Schirm danach? zwischen F und 2F, auf 2F, hinter 2F, bleibt), `brille` (5 von 10 kurzsichtig, 3 ohne Brille, 2 weitsichtig). Naive Löser (Alltagsregel des Laien) falsch auf 67 Seeds: schirm 91 %, bild 70 %, strahl 70 %, abdecken 81 %, naeher 82 %, bildpunkt 81 %, brille 81 %, nah 100 %, bildhoehe und baum-netzhaut je 100 %. Tests: 286 bestanden (alle Dateien), `npx vp build` ohne Warnung, `npx vp check --fix` ohne Fund.

| Aufgabe | Fund | Entscheidung |
|---|---|---|
| Figur | „Schirm“ ragt bei Stellung 9 rechts heraus | behoben: Beschriftung rechts neben dem Balken, ab Stellung 7,5 links davon (`Linsenbox.vue`); bei Stellung 1 liegt sie nicht mehr auf der Linse |
| Figur | „F“ unter dem Schirmbalken; „F“ von gepunktetem Strahl durchgestrichen | behoben: Schirm zuerst, Strahlen danach, Buchstaben F/2F zuletzt mit Rand |
| Figur | etwa 90 px leer unter der Skala | behoben: das Feld „Gegenstand / Bild auf dem Schirm“ gibt es nur, wenn das Bild gezeigt wird |
| Figur | Skala ohne Einheit | behoben: Zeile „Abstand von der Linse in Kästchen“ unter den Zahlen |
| Figur | Strahlen ohne Legende | behoben: Legende unter der Figur (Linienart und Name), nur für gezeichnete Strahlen |
| Auge u1 Nr. 3 | Pfeil statt „ferner Gegenstand →“ | behoben: Beschriftung „naher Gegenstand“ |
| Auge | „Brille“ unten abgeschnitten (nach dem Bau nie angesehen) | behoben: Beschriftung über der Brille |
| Figur | „kein Bild“ mit Mittelpunkt überdeckt | behoben: Punkt entfällt |
| u5 schirm-vorhersagen | Parallelstrahl endet an der Linse, Konstruktion nötig | bleibt: Das ist die Aufgabe (Regel „Parallelstrahl durch rechten F“ anwenden), steht jetzt in der Frage; ohne Prüfen kein Probieren |
| u5 schirm-vorhersagen | Regler: Startwert und Bereich | geprüft, kein Fehler: Start 1, Lösung immer 2 bis 9, nie der Startwert; neu: g höchstens 9, damit „b = g“ am Regler einstellbar ist und der Bereich es nicht verrät (Test) |
| u4 linse-nachstellen Nr. 1 | Regler „schon richtig“ | behoben: Ursache war die alte Antwort der Vorgängeraufgabe im Explainer; `LinsenAufgabe.vue` meldet bei neuer Aufgabe `answer undefined` |
| u7 gegenstand-rueckt | Beamer-Alltag löst | behoben: Frage „Wo steht der Schirm danach?“ mit Zonen F/2F aus der Tabelle der Seite; Beamer-Regel ist nur in 2 von 10 richtig |
| u8 bildhoehe | Dreisatz ohne Zeichnung | behoben: Abstand Pfeil–Schirm gegeben, Bildweite = Abstand − g (Weiten von der Linse aus, Regel der Seite); Fehler „D statt b“ mit Rückmeldung |
| u1 weg-hinter-linse | 3 von 5 durch Lupe | behoben: Brennpunktstrahl (nur die Seite lehrt ihn) in 7 von 10; naiver Löser = Lupe-Regeln |
| u3 bild-vorhersagen | Option „größer, richtig herum“ fehlte bei g < f | behoben: diese Option steht immer da; Verteilung 5 von 10 zwischen F und 2F; naiver Löser = Lupe (70 % falsch) |
| u2 Tim | Optionen Unsinn | behoben: vier echte Fehlvorstellungen, richtige nicht die längste |
| u4 Lena Fenster | 50/50 | behoben: vier Optionen (eine Brennweite / zwei Brennweiten / so weit wie das Fenster, je „auf dem Kopf“, dazu „richtig herum“) |
| u6 halbe-linse | Spitze/Fuß weg gedacht; Lösung immer „dunkler“ | behoben: Linse, Gegenstand und beides, 5 verschiedene Lösungen, die ersten 5 Seeds mit 3 verschiedenen |
| u1, u5, u6 Rückmeldungen | verraten Regel, Weg, Gegenaussage | behoben: alle Rückmeldungen nennen nur, was zu prüfen ist (Tests: keine Zahl, kein „vertauscht“) |
| u5 schirm-vorhersagen | Strahl vor „Prüfen“ nur bis zur Linse, Bildfeld „•“ | bleibt: Absicht, sonst wird probiert statt konstruiert |
| u7 gegenstand-rueckt | Bildfeld zeigt schon „scharf“ | bleibt: das ist die Ausgangslage, die Frage gilt dem neuen Schirm |
| Sammellinse | Wörter Brennpunkt, Gegenstandsweite, Bildweite | bleibt: stehen in Einstieg und Erklärung vor der Übung |
| u6 baum-netzhaut | Dreisatz mit Einheiten | behoben: „Du gehst d m auf den Baum zu“, ohne Hinweis auf den Mittelpunktstrahl; Fehler „alte Entfernung“ mit Rückmeldung |
| u3 Jan | 50/50, richtige Option unterscheidbar | behoben: vier Fehlvorstellungen (Sammellinse später, stärker, Linse dünner), richtige Option nicht die längste |
| u5 Buch und Berg | 50/50, Rückmeldung verrät Richtung | behoben: 2 × 2 (dünner/dicker × vor/hinter), Rückmeldungen nennen nur, was zu prüfen ist |
| u2 brille-waehlen | „Brille = Sammellinse“ | behoben: 5 von 10 zerstreu, 3 keine, 2 sammel; naiver Löser „immer Sammellinse“ |
| u2 Nr. 5 | Rückmeldung „vertauscht“ bei „keine Brille“ | behoben: Rückmeldung je Fall, bei „keine Brille“ nennt sie keine Brille |
| u1 bildpunkt-lage | immer „auf der Netzhaut“ | bleibt: 13 von 67 Seeds „auf“, die ersten fünf mit vor, hinter, vor, hinter, auf; naiver Löser 81 % falsch |
| Auge u1, u2 | „F“ nicht erklärt | behoben: ein Satz im Einstieg; das Vergleichen von F mit der Netzhaut ist die Regel der Seite (bleibt als Verfahren) |
| Auge u4 | keine Formel, nur Hilfsstrahlen | bleibt: Konstruktion mit dem Parallelstrahl durch F ist der Baustein |
| Auge Erklärung | „Zerstreuungslinse“ vor der Erklärung | behoben: ein Satz vor den Figuren (Sammellinse dick, Zerstreuungslinse dünn) |
| Auge Einstiegsfigur | „scharf“ live, in Übungen nicht | bleibt, Absicht: Der Einstieg ist zum Ausprobieren, dort ist „scharf“ die Rückmeldung; in der Übung stünde sonst die Antwort in der Figur (Zeigen erst nach „Prüfen“) |

Zahl: 24 behoben, 7 bleiben, 1 geprüft ohne Fehler (Regler). 360 px (Playwright, je 5 Seeds, vor und nach „Prüfen“, angesehen): `strahl`, `abdecken`, `schirm`, `naeher`, `bildpunkt`, `nah`, Einstieg und Brillenfiguren; `brille` (Aufgabe) vor der letzten Änderung. Nicht angesehen: `bild`, die Beschriftung „Brille“ nach der Verschiebung nach oben. `Linsenbox.vue` hat jetzt 806 Zeilen (gzip 7,7 kB), nicht aufgeteilt; kein Laientest nach der Überarbeitung.
