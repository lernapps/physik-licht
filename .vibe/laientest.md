# Laientest und Fachprüfung

Prüfer: frische Sub-Agenten, die die App nicht geschrieben haben und den Quellcode nicht lesen. Der Laie kennt den Alltag (Klasse 5 bis 6 für Kapitel 1 und 2, Klasse 7 bis 8 für Kapitel 3 bis 5) und sonst nichts. Methode: erst nur den Abschnitt „Übung“ lösen (5 Seeds je Generator und je Aufgabenkomponente, nur mit Alltagsregeln), dann die Seite lesen und alle Bedienelemente nutzen, dann die Übung wiederholen. Prüfung bei 360 px und 1280 px. Rohberichte (nicht im Repo): `/tmp/physik-licht-laientest/A.md` (Kapitel 1 und 2), `B.md` (Kapitel 3 bis 5), `/tmp/physik-licht-fach/bericht.md`. Die Tabellen „Funde und Entscheidungen“ je Kapitel stehen in `.vibe/bericht-<kapitel>.md`.

## Runde 1 (nach dem Bau aller 13 Seiten)

Funde (Aufgabe ohne die Seite im ersten Versuch gelöst): 29 in Kapitel 1 und 2, 37 in Kapitel 3 bis 5, dazu Anzeigefehler.

Anzeigefehler, alle behoben:

- Schrift in den Figuren von Kapitel 1 gemessen mit 10,1 px bei 360 px; jetzt 11,4 px.
- Beschriftungen von Augen oder Strahlen verdeckt (Streuung, Schatten, Finsternisse, Linsenbox „Schirm“ und „F“), Marke B fehlte in Streuung Übung 3, Rahmen sprangen um 28 px.
- Fehltext „vom Lot weg gebrochen“ bei 0° und Wort „Totalreflexion“ in der Einstiegsfigur vor der Erklärung (Brechung).
- Prisma-Übungen zeichneten alle Strahlen durchgezogen, obwohl die Legende gestrichelt und gepunktet nannte; der Filter zeigte nicht, was er durchlässt.
- Rundung bei Mondtagen (44,2 und 51,7 statt 44,3 und 51,6): jetzt zählt jede Rechnung mit den Zahlen der Seite.
- Reglerstartwert gleich Lösung (Blenden-Regler, Linse nachstellen): der Regler beginnt nie auf der Lösung.
- Doppelte Aufgaben bei verschiedenen Seeds (z. B. `faser-hoechstwinkel`, `koerper-im-licht`): behoben.

Gelöste Funde nach Art (Einzelheiten je Aufgabe in den Berichten): Alltagswissen („Strohhalm im Wasser“, „Münze im Becher“, Beamer, Lupe) wurde zu Vorhersage mit Begründung umgebaut; Optionen wurden angeglichen (die richtige nie deutlich die längste, wechselnde Plätze), Rückmeldungen nennen den Fehler und den Weg und streichen keine Optionen mehr, Verteilungen über die Seeds wurden korrigiert (die ersten Aufgaben haben nicht mehr dieselbe Antwort), Fachwörter vor der Erklärung wurden im Einstieg geklärt.

## Funde, die bewusst bleiben (einzeln begründet)

Die Aufgabe ist selbst der Baustein, und ein Laie löst sie nur durch das Verfahren, das die Seite lehrt, oder die Zeichnung trägt die Regel.

| Aufgabe | Grund |
|---|---|
| Geradlinig: `fleck-marke`, Blenden-Regler, `fleck-hoehe`, `loch-drei`; Schatten `punkte`; Streuung `blickpunkte`, `nebel` | Baustein „Lichtstrahlen zeichnen“: Strahl mit dem Lineal verlängern. Marken liegen mindestens 2 cm auseinander, Augenmaß trifft nicht; die Fehlvorstellungen (Höhe der Lampe, waagerecht) bleiben als Optionen; naiver Löser 82 bis 100 % falsch. |
| Lichtquellen `weg`, `augen` (Sehen) | Grundregel „Sehen = Licht ins Auge“ ist Alltagswissen der Klasse 5; die Aufgabe prüft sie an Grenzfällen (Mond, Spiegel, Pappe im Weg). |
| Streuung Übung 6 (Zuordnung) | Zuordnung ist der Baustein, jede Fläche hat eine eigene Rolle. |
| Mondphasen Übung 1 (Marke), Finsternisse Übung 1, 3, 5 | Baustein ist die Zuordnung Scheibe zu Marke und das Ablesen der Seitenansicht; welche der zwei gespiegelten Marken gilt, sagt nur die Regel der Seite (gegen den Uhrzeigersinn, zunehmend rechts hell). Naiver Löser 81 bis 100 % falsch. |
| Reflexion `spiegel-ziel` | „Das Lot halbiert die Strahlen“ ist selbst die Regel; wer genau abliest, findet sie. Das Ziel liegt zwischen den Marken, über 40 % der Mitten treffen nicht. |
| Brechung `weg-an-der-grenze`, `weg-durch-block` | Baustein ist die Richtung des Knicks nach der Regel der Seite. |
| Sammellinse `schirm-vorhersagen`, Auge u4 | Konstruktion mit dem Parallelstrahl durch F ist der Baustein; der Strahl hinter der Linse erscheint erst nach „Prüfen“. |
| Auge `bildpunkt-lage` | Verteilung vor/auf/hinter über die Seeds, naiver Löser 81 % falsch. |
| Farben `vorgang-zuordnen`, `karte-im-spektrum`, `filter-faerbt`, `fernbedienung`, `prisma-rotes-licht`, `anteile-am-auge` | Zuordnung der Fremdwörter, Muster lesen und zur Farbe zusammensetzen, Kontrollfragen zu Fehlvorstellungen; die Antwort 1 überwiegt bei `anteile-am-auge`, weil Filter im Modell höchstens zwei Anteile durchlassen. |
| Einstiegsfiguren Auge und Linse zeigen „scharf“ live | Absicht: Der Einstieg ist zum Ausprobieren. In der Übung erscheint das Ergebnis erst nach „Prüfen“. |
| Tutor-Auswahlfeld ragt bei 360 px 7 px über den Rand; Bedienelemente der Vorlage (Optionsfelder, „Feedback“-Knopf) unter 44 px | Teil der Laufzeit `@lernapps/app-templates`, nicht dieser Seiten. |
| Schatten `aenderung-vorhersage`: nur zwei der vier Antworten kommen vor | Der Gegenstand ist immer kleiner als der Lampenabstand; ein Versuch mit größeren Gegenständen ließ den naiven Löser unter 70 % fallen. Für eine zweite Version vorgemerkt. |

## Runde 2 (nach den Korrekturen, alle 13 Seiten, 360 px, frischer Laie Klasse 7)

Rohbericht: `/tmp/physik-licht-laientest2/bericht.md`. Gezählt wurde jede einzelne Aufgabe (Nr. 1 bis 3 je Komponente), die im ersten Versuch richtig war, wenn ein Alltagsweg bestand: 137 Aufgaben (Kapitel 1 und 2: 66, Kapitel 3 bis 5: 71). Die Zahl ist nicht mit Runde 1 vergleichbar (dort zählten Aufgabenblöcke). Anzeige: kein seitliches Scrollen, keine Schrift unter 11 px, keine abgeschnittenen Wörter; einzig das Tutor-Auswahlfeld der Vorlage ragt 7 px über den Rand. Keine Rückmeldung nennt das Ergebnis; einzelne nennen die Regel oder die Strategie (Beispiele im Rohbericht).

Nicht ohne die Seite lösbar (0 von 3): Spiegel drehen, Drehung doppelt, Marke stellen, zwei Spiegel, Schirm stellen, Gegenstand rückt, Linse nachstellen, Prisma-Reihenfolge, Filter im Spektrum, Karte im Spektrum, Ben/Malkasten, Handykamera.

Weiter ohne die Seite lösbar, nach Weg:

| Weg des Laien | Aufgaben | Entscheidung |
|---|---|---|
| Zeichnung lesen mit Lineal oder Augenmaß | Fleck-Marke, Löcher ausrichten, Schatten Punkte ordnen, Finsternisse (erkennen, Sonnenort, Mondort), Faser, Reflexion `spiegel-ziel`, Winkel ablesen | bleibt: Baustein ist das Zeichnen und Ablesen von Strahlen; die Regel steht auf der Seite (Gerade, Lot, Seitenansicht); die Fehlvorstellungen sind die Optionen |
| Dreisatz aus Zahlen im Aufgabentext oder der Zeichnung | Fleckhöhe, Loch drei, Schattengröße, Bildhöhe, Baum auf Netzhaut, Faser-Höchstwinkel (90° minus Grenzwinkel) | bleibt offen für die zweite Version: Der Strahlensatz ist die Regel der Seiten, aber die Zahlen im Text lassen die Rechnung ohne die Seite zu. Besserer Weg: Fehler in einer Auswertung finden, Zahlen nur in der Zeichnung. Vorgemerkt. |
| Schnittmengen aus den gezeigten R/G/B-Feldern | Vorgang zuordnen, Körper im Licht, Anteile am Auge, Filterkette | bleibt: Die Streifen tragen die UND-Regel, die Seite lehrt, dass Filter und Körper nur Anteile durchlassen oder zurückwerfen. Zweiter Weg: Fehler finden (Malkasten, Ben) wird von Laien nicht gelöst. |
| Alltagswissen | Stab im Wasser, Münze, Tim, Mia, Max, Kissen/Staub, nasse Straße, Halbmond links, halbe Linse | bleibt: Kontrollfragen zu Fehlvorstellungen mit Begründung; je Seite höchstens zwei |
| Merkregel oder Sichtlinie | Quelle oder beleuchtet, Welche Augen sehen den Ball, Weg des Lichts | bleibt: Grundregel Sehen ist Klasse 5 und 6; die Aufgabe prüft sie an Grenzfällen |

Der Owner entscheidet, ob die Dreisatz-Aufgaben vor dem Merge umgebaut werden oder in einer zweiten Version.

## Fachprüfung (Sub-Agent mit der Prüfliste des Owners)

Alle Zahlenaufgaben und Seeds nachgerechnet: keine Musterlösung ist falsch. Prüfliste: Strahlenmodell als Modell mit Grenze (erfüllt, Rückblick auf der letzten Seite); Mondphasen nicht durch den Erdschatten (nur als falsche Option; der Merksatz mit der negierten Aussage ist umformuliert); Handykamera mit Vorbehalt Infrarotfilter (erfüllt); Wellenmodell nirgends sonst (erfüllt, nur das Wort Wellenlänge im Rückblick); Absorption, Emission, Transmission und geradlinige Lichtausbreitung werden hier gelehrt (erfüllt).

Behoben: 29,5 Tage als Phasenzyklus statt Umlauf; „Dreiviertelmond“ ist fast ganz hell (85 %), nicht „drei Viertel“; „Viertelmond“ nur für den zunehmenden Halbmond; Finsternis „in der Nähe“ der Knoten; Brechung: der Strahl knickt zum Lot hin; Begründung „Zwei Parallelen kreuzen sich nicht“ ersetzt; Schattenhöhe als Vielfaches; „wirklich“ durch „nach dem Modell“; Brücke zur Wellenlänge nennt den richtigen Titel „Unsichtbare Strahlung und Klima“ und verspricht nicht, dass dort die Brechung erklärt wird; Frage „Kernschatten hinter dem Gegenstand“ nennt den weit entfernten Schirm.

Bleibt (Modellvereinfachungen und Umfang): das reduzierte Auge mit 24 mm Länge ohne Hornhaut; Weitsichtigkeit nur im entspannten Auge; Gelb als Rot plus Grün (Bildschirmgelb) und drei Anteile statt Spektralfarben; kein virtuelles Bild der Lupe (g kleiner f: „kein Bild auf dem Schirm“); keine ringförmige Sonnenfinsternis. Das sind Kürzungen für die Klassenstufe und stehen als Modell. Die schwächsten Seiten nach der Schätzung des Prüfers (Übungen jenseits des Wiederholens: Finsternisse 40 %, Lichtquellen und Auge etwa 50 %) bleiben für eine zweite Version vorgemerkt; Ideen stehen im Rohbericht.

## Nicht geprüft

Safari und Firefox, Bildschirmleser und Tastaturbedienung von Hand, Lehrplan und Schulbuch eines Bundeslands.

## Runde 2 der Überarbeitung (Issue #2, Branch `runde-2`)

Prüfer: frische Sub-Agenten ohne Kenntnis der Absicht und der Lösungen, nur Browser (Brief der Vorlage `lernapps-learner-check`). Erst die Übung ohne die Seite (5 Aufgabennummern je Übung), dann die Seite lesen.

### Kapitel 1, Musterseite `geradlinige-lichtausbreitung` (Laie Klasse 5, 360 und 1280 px)

Ohne die Seite im ersten Versuch richtig (vor den Korrekturen):

| Übung | Richtig | Weg | Entscheidung |
|---|---|---|---|
| `fleck-marke` (ferner Schirm hinter der Bruchstelle) | 0 von 5 | Lineal über die Bruchstelle | bleibt; nach dem Lesen 5 von 5 |
| `fleck-hoehe` (Lampe einstellen, Umkehraufgabe) | 1 von 5 | Lineal, einmal geraten | bleibt; nach dem Lesen 5 von 5 |
| `loecher-ausrichten` | 5 von 5 | Lineal von der Lampe durch Loch 1 bis Blende 2 (Blende 2 stand vor der Bruchstelle) | behoben: Blende 2 und 3 stehen jetzt beide hinter der Bruchstelle |
| `lampe-hoeher` | 1 von 1 | Alltag („Taschenlampe zeigt nach unten“), Option mit „Gerade“ | ersetzt: Vorhersage „Blende näher an die Lampe“, Optionen gleich gebaut |
| `toms-zeichnung` | 1 von 1 | Abzählen der Zahlen im Text | ersetzt: Fehler finden mit der Bruchstelle (Lineal über die Lücke), keine Zahlen |

Weitere Funde, behoben: Lineal-Häkchen ohne Wirkung (entfernt), Fächerlinien unerklärt, Einstieg zeigt das Ergebnis vor der Vorhersage (jetzt erst „Was glaubst du?“), Beispiel der Bruchstelle stand schon eingestellt (startet jetzt anders), „≈“ statt „//“, Höhen zwischen Gitterlinien zu schätzen (Höhen von Lampe, Löchern, Marken und Ziel stehen jetzt an der Zeichnung, Orte hinter der Bruchstelle unter der Bank), Skalenzahlen stießen an die Bruchstriche und „cm“, „Fleck“ lag auf einer Marke, Legende brach um („Deine Antwort“), Rückmeldungen sprachen vom Lineal, obwohl keins benutzt wurde, „Verhältnis“ und „Merkregel“ (jetzt „Regel im Kasten „Merke““), Namen fehlten nach falscher Antwort.

Nicht übernommen: Schrift in den Zeichnungen „8–9 px“ (gemessen: Textkasten 14 px bei 360 px, Schriftgröße etwa 11,4 px); „Worum geht es?“ nennt die ganze App (Text der Vorlage); grauer „Prüfen“-Knopf nach Fehler (Vorlage).

### Fachprüfung Kapitel 1 (Musterseite)

Rechnungen, Strahlen über die Bruchstelle und Lösungen nachgemessen: stimmen. Behoben: Loch zu groß (ein ganzes Bündel traf mehrere Marken; jetzt winziges Loch, Lampe als Punkt, im Text als Modell benannt), „Strahl“ gegen „Lichtbündel“ klargestellt, „das Licht fällt“ ersetzt durch „die Höhe nimmt ab“ / „läuft schräg nach unten“, Lösungen der Marken folgten einem Fünfertakt (jetzt gemischt), Reihenfolge der Übung von leicht zu schwer, Wikipedia-Links für Klasse 5 entfernt. Bleibt: Die Merkregel ist eine proportionale Zuordnung; alle Zahlen gehen glatt auf (Vielfache), die Rechnung bleibt in Klasse 5 und 6 machbar.

### Kapitel 2 bis 5 (je ein fremder Laientest nach der Überarbeitung, vor den Korrekturen)

Je Kapitel ein frischer Sub-Agent (Klasse 7 bzw. 8), erst die Übung ohne die Seite (5 Nummern je Übung), dann die Seite.

| Kapitel | Ohne die Seite im ersten Versuch gelöst | Wichtigste weitere Funde |
|---|---|---|
| 2 Sonne, Erde, Mond | `marke-stellen` 5/5 (Tag-/Nachthälfte der Erde zeigt die Sonne), `phase-nach-tagen` 5/5 (Reihenfolge stand in den Optionen, mit 30 Tagen gezählt), `finsternis-erkennen` 5/5 (Zeichnung lesen), `mondort-zaehlen` 5/5 (Alltag: Mond nachts), `sonnenort-finden` 4/5; Einzelfragen zum Erdschatten, Halbmond links, jeder Neumond, Mondfinsternis | Vorlesetext von `mondort-zaehlen` gespiegelt (Bildschirmleser bekamen eine andere Lösung); Optionen von `finsternis-erkennen` bei 360 px ineinander; Beschriftungen überlappen oder sind abgeschnitten; „Dreiviertel“ in zwei Bedeutungen; „Echtzeit“ ohne Ablauf |
| 3 Spiegel und Brechung | `tim-fehler` (Ausschließen), `winkel-ablesen` 3/5 (Geometrie), `messreihe-pruefen` 3/5 | Zahl mit Gradzeichen galt als leer; Rückmeldungen passten nicht (unvollständig als falsche Regel, „genau umgekehrt“, „senkrecht“); Alpha unerklärt; Beschriftungen an falschem Spiegel; Grenzfall 42° |
| 4 Linsen und Auge | `bildpunkt-lage` 4/5 (F ablesen), `brille-waehlen` 4/5 (Wortbedeutung Sammel/Zerstreuung), Frage Jan | Nach FALSCHER Antwort zeigten `weg-hinter-linse` und `halbe-linse` die Lösung; Rückmeldungen nannten den falschen Teil; Konstruktion ohne Zeichenwerkzeug auf ein halbes Kästchen genau; Strahlen aus dem Bild, Ziffern übereinander |
| 5 Farben | `vorgang-zuordnen` 5/5 (Wortgefühl und Zeilen „lässt durch/wirft zurück“), `filterkette` 5/5 (Malkasten-Mischen ist hier wie Filter), Einzelfragen durch Ausschließen | Gedrehtes Prisma vor „Prüfen“ ungedreht gezeichnet; zwei falsche Rückmeldungen (Gelb, Grün fehlt); Zeile „wirft zurück“ zeigt Körperfarbe statt Ergebnis; Auswahlfeld 1280 px abgeschnitten |

Gemessen statt geschätzt: Die Prüfer meldeten 7–9 px Schrift in den Zeichnungen. Gemessen bei 360 px (berechnete Schriftgröße mal Maßstab des SVG): auf allen Seiten mindestens 11 px, einzig „Sonne“ auf `finsternisse` 10,2 px (wird behoben).

Behoben sofort (Kapitel 3, von mir): Gradzeichen, Minuszeichen U+2212 und „+“ in der Zahleingabe; Rückmeldungen zu unvollständiger Auswahl, „genau umgekehrt“ entfernt, „lenkt um 90°“; Alpha erklärt; „Bei welchem Strahl gibt es Totalreflexion?“. Die übrigen Funde gehen an die Kapitel-Agenten zurück; Ergebnis und bewusste Reste stehen unten.

### Nach den Korrekturen: was bewusst bleibt (je Aufgabe begründet)

| Aufgabe | Rest | Grund |
|---|---|---|
| Kap. 1 `lampe-hoeher`, `toms-zeichnung` u. a. Einzelfragen | Nachdenken über Geraden führt ans Ziel | Gerade Ausbreitung ist der Baustein; die Optionen sind Fehlvorstellungen der Stufe, die Bruchstelle braucht die Merke-Regel |
| Kap. 2 `marke-stellen`, `scheibe-vorhersagen` | 64 statt 67 Aufgaben; Neu- und Vollmond aus dem Alltag | 8 Phasen × 8 Sonnenrichtungen; rechts hell und gegen den Uhrzeigersinn braucht die Seite (naiver Löser „gespiegelt“ 73 % falsch) |
| Kap. 2 `mondort-zaehlen` | „Mond sieht man nachts“ hilft | Der Gedanke der Seite selbst; die Aufgabe prüft die Fehlvorstellung „schmaler Streifen wie bei der Sonnenfinsternis“, die Nachtseite ist nicht gezeichnet |
| Kap. 3 `tim-fehler` | Wer nur „Einfallswinkel = Ausfallswinkel“ kennt, rät 50 % | Vier gleich gebaute Winkelpaare; zwischen den zwei gleichen entscheidet nur „vom Lot“ |
| Kap. 3 `winkel-ablesen`, Fall „Winkel zwischen den Strahlen“ | Halbieren trifft | Nur wer vom Lot misst; wer von der Fläche misst, bekommt eine eigene Rückmeldung |
| Kap. 3 Grenzwinkel Diamant | in der Tabelle 25° statt 24° | Modell n = 2,4 gibt 24,6°; „ab dem Grenzwinkel“ soll in Zeichnung und Tabelle gleich gelten (Literatur: etwa 24,4°) |
| Kap. 4 `brille-waehlen`, Frage Jan | Wortbedeutung Sammel/Zerstreuung hilft teilweise | Die Lage des Bildpunkts liest man nur über F gegen Netzhaut ab; naive Löser ≥ 70 % falsch |
| Kap. 4 `bildhoehe` | 43 verschiedene Zeichnungen (67 Aufgaben über die Höhenauswahl) | Kästchengitter: g und f ganz oder halb, Bild im Bild |
| Kap. 5 `prisma-reihenfolge` 8, `spektrumfilter` 20, `vorgang-zuordnen` 26, `koerper-im-licht` 48, `karte-im-spektrum` 34 verschiedene Aufgaben | unter 67 | Modell mit drei Stellen (Grün immer in der Mitte), vier Lampen, zwei Lagen; mehr Fälle bringen Regenbogen- oder Wortgefühl-Löser über 30 % |
| Kap. 5 Prisma | „immer umgekehrt zum Regenbogen“ trifft oft | Folgt daraus, dass „Rot oben“ höchstens 30 % treffen darf; der Gedanke der Seite (Ablenkung zur Basis) entscheidet über die Lage |
| Generierte Zahlenfelder (`tage-bis-phase`, `baum-netzhaut`) | Einheit rutscht bei 360 px unter das Feld | Layout der Vorlage (`generated`, `unit`), an den Orchestrator gemeldet |
| Textmenge | Hinweise „über 350 Wörter“ auf mehreren Seiten | Geschichte, Bedienung und durchgerechnetes Beispiel sind verlangt; nur Hinweis |

Nicht mehr geprüft: ein zweiter fremder Laientest nach diesen Korrekturen (Vorgabe: höchstens einer je Kapitel). Die Korrekturen sind durch Tests (naive Löser, feste Antwort, Pools, Vorlesetext gegen Zeichnung) und Bildschirmfotos bei 360 px abgesichert.

### Fachprüfung Kapitel 2 bis 5 (ein frischer Sub-Agent, je Übung mindestens 6 Aufgaben nachgerechnet)

Breit geprüft (Nr. 1–40 bzw. 1–60): `schattengroesse`, `brechungswinkel-vergleich`, `weg-an-der-grenze`, `total-ja-nein`, `faser-hoechstwinkel`, `bildhoehe`, `schirm-vorhersagen`. Ergebnis: **keine falsche Lösung**. Tabellenwerte der Grenzwinkel (49°, 42°, 24°) und die genauen Werte (48,6°, 41,8°, 24,4°) geben in keiner Aufgabe verschiedene Antworten; Diamant steht wieder mit 24° in der Tabelle (Modell n = 2,42).

Behoben:
- Vorlesetext von `linse-nachstellen` nannte den Startwert falsch (5,5 statt 9 Kästchen).
- Mondfinsternis bei 1,2° über der Ebene: Der Vollmond streift dort nur den Halbschatten. Bei Vollmond liegen die Höhen „in der Linie“ jetzt bis 1°, die Seite sagt das in einem Satz.
- Mehrdeutige Rundung bei `schirm-vorhersagen` (z. B. b = 4,29: 4 und 4,5 beide vertretbar) und `linse-nachstellen`: nur Fälle, deren genauer Wert höchstens 0,15 Kästchen neben der Reglerstellung liegt.
- `finsternisse-zaehlen`: keine Vielfachen von 6 Monaten mehr (dort war „etwa alle 6 Monate“ mehrdeutig); Antworten 0 bis 4, keine über 30 %.
- Rückmeldungen, die die Lösung verrieten (`lot-senkrecht` D, `tim-fehler` B und C, `diamant-funkelt` C, `regenbogen-prisma` D, `stab-im-wasser` C, `muenze-im-becher` A): nennen jetzt den Gedanken, nicht die Gegenantwort.
- `modell-grenze`: zwei Optionen gehörten zum Modell der drei Anteile; jetzt reine Strahlenfragen.
- „Reflexion wie ein Spiegel“ für farbige Körper und „eine Malfarbe verschluckt nur“ präzisiert.

Anteil der Übungen über das Wiederholen hinaus: je Seite 6/7 bis 8/8. Bleibt: Das Auge rechnet im Modell mit 24 mm Bildweite (Linse vorne), echte Netzhautbilder sind kleiner; die Seite nennt es Modell.
