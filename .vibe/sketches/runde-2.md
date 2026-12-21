# Skizzen Runde 2

## Schattenbox mit Bruchstelle (Kapitel 1)

```
 12 |                                   ≈            |  Schirm
    |  Lampe                            ≈            |  ─ E
  8 |   ●                               ≈            |  ─ D
    |          ▌Blende                  ≈            |  ─ C
  4 |          ▌ Loch                   ≈            |  ─ B
    |          ▌                        ≈            |  ─ A
  0 +----------+------------------------≈------------+
    0          6 cm        ↔ 6 cm …    40 cm  …     46 cm
```
Links und rechts der ≈ maßstäblich, dazwischen fehlt ein Stück; die Maße stehen als Zahlen an der Bank. Der Strahl
erscheint nach „Prüfen“ links, springt über die Lücke und läuft rechts mit derselben Steigung weiter.

- `fleck-marke`: Marken A–E am fernen Schirm, Auswahl einer Marke.
- `loecher-ausrichten`: Blende 1 und 2 links, Blende 3 rechts der Lücke; Regler für Loch 2.
- `fleck-hoehe` (art `lampe`): eine Marke am fernen Schirm ist „Ziel“; Regler „Höhe der Lampe“.

## LinsenAufgabe `bildhoehe` (Kapitel 4)

```
       |               ⇕ Linse
  ↑ G  |   F           ⇕           F
  |    |---·-----------⇕-----------·------  Achse (strichpunktiert)
       0   g …        Linse
```
Kein Schirm. Kästchen „Parallelstrahl bis zur Linse zeigen“ und „Mittelpunktstrahl zeigen“. Auswahl: vier Höhen in
Kästchen. Nach „Prüfen“ erscheinen beide Strahlen bis zum Bildpunkt und das Bild.

## Generated (ohne Zeichnung)

- `schattengroesse`: „Zwei kleine Lampen … Wie breit ist der Kernschatten am Schirm?“
- `faser-hoechstwinkel`: „Eine Faser aus Glas. Strahl 1 läuft unter 30° zur Achse, Strahl 2 unter 50°. Welche
  bleiben in der Faser?“ – beide / nur Strahl 1 / keiner.
- `quelle-oder-beleuchtet`: „Du siehst A, B und C. Wie viele davon sind Lichtquellen?“ – 0 bis 3.
- `baum-netzhaut`: wie bisher, ohne Augenlänge im Text.
