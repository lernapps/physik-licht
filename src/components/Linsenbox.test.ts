import { expect, test } from "vite-plus/test";
import { augenLinien, gesamtWeg, linsenLinien, wegBisSchirm } from "./LinsenBild.ts";
import { LICHT_TEMPO, abbildung, bahnLaenge, kuerze, lageBei } from "./Linsen.ts";
import type { LinsenAnordnung } from "./Linsen.ts";

const anord = (g: number, f: number, s: number | null): LinsenAnordnung => ({
  g,
  f,
  s,
  deckLinse: "keine",
  deckGegenstand: "keine",
});
const aus = { strahlen: false, rand: false, parallelHilfe: false, mitteHilfe: false, einfallVoll: false };

test("ohne Ergebnis zeigt die Box keinen Strahl; Hilfen und der Einfallstrahl stehen sofort da", () => {
  expect(linsenLinien(anord(6, 3, null), aus)).toEqual([]);
  const hilfen = linsenLinien(anord(6, 3, null), { ...aus, parallelHilfe: true, mitteHilfe: true, einfall: "brenn" });
  expect(hilfen.map((l) => l.stil)).toEqual(["parallel", "mitte", "einfall"]);
  expect(hilfen.every((l) => !l.animiert)).toBe(true);
  // der Parallelstrahl endet an der Linse, damit der Weg dahinter nicht verraten wird
  expect(hilfen[0]!.punkte).toHaveLength(2);
  expect(hilfen[0]!.punkte[1]!.x).toBeCloseTo(0, 9);
});

test("mit Ergebnis laufen alle drei Hilfsstrahlen und treffen sich beim Bild", () => {
  const a = anord(6, 3, 6);
  const linien = linsenLinien(a, { ...aus, strahlen: true, rand: true });
  expect(linien.filter((l) => l.stil === "rand")).toHaveLength(2);
  const b = abbildung(6, 3).b;
  for (const stil of ["parallel", "mitte", "brenn"] as const) {
    const l = linien.find((x) => x.stil === stil)!;
    const nahe = l.punkte.find((p) => Math.abs(p.x - b) < 1e-6) ?? null;
    // jeder Strahl hat bei x = b einen Eckpunkt oder läuft hindurch: prüfe die Höhe dort
    const i = l.punkte.findIndex((p, k) => k > 0 && p.x >= b - 1e-9);
    const p = l.punkte[i - 1]!;
    const q = l.punkte[i]!;
    const y = nahe ? nahe.y : p.y + ((b - p.x) / (q.x - p.x)) * (q.y - p.y);
    expect(y).toBeCloseTo(-1.5, 6);
  }
});

test("Echtzeit: nach 2 s ist das Licht 2 s weit gelaufen, nicht früher und nicht später", () => {
  const linien = linsenLinien(anord(6, 3, 6), { ...aus, strahlen: true });
  const gesamt = gesamtWeg(linien);
  expect(gesamt).toBeGreaterThan(2 * LICHT_TEMPO);
  const mitte = linien.find((l) => l.stil === "mitte")!;
  const bis2s = kuerze(mitte.punkte, lageBei(2000, gesamt).weg);
  expect(bahnLaenge(bis2s)).toBeCloseTo(2 * LICHT_TEMPO, 9);
  expect(bahnLaenge(kuerze(mitte.punkte, lageBei(1000, gesamt).weg))).toBeCloseTo(LICHT_TEMPO, 9);
  // das Bild auf dem Schirm erscheint, wenn der Mittelpunktstrahl ihn erreicht
  expect(wegBisSchirm(6, 6)).toBeCloseTo(Math.hypot(6, 1.5) + Math.hypot(6, 1.5), 9);
});

test("Auge: ohne Ergebnis keine Strahlen; mit Ergebnis zwei Randstrahlen und der Bildpunkt hinter der Netzhaut", () => {
  const a = { L: 6, fe: 8, g: Infinity, brille: 0, quelleY: 0 };
  expect(augenLinien(a, { strahlen: false, bildpunkt: true, parallelHilfe: false, mitteHilfe: false }).linien).toEqual(
    [],
  );
  const r = augenLinien(a, { strahlen: true, bildpunkt: true, parallelHilfe: false, mitteHilfe: false });
  expect(r.linien.filter((l) => l.animiert)).toHaveLength(2);
  expect(r.punkt!.x).toBeCloseTo(8, 6);
  const kurz = augenLinien(
    { ...a, fe: 4 },
    { strahlen: true, bildpunkt: true, parallelHilfe: false, mitteHilfe: false },
  );
  expect(kurz.punkt!.x).toBeCloseTo(4, 6);
});

test("Auge, nah: der Mittelpunktstrahl trifft die Netzhaut dort, wo das Bild der Spitze liegt", () => {
  const a = { L: 6, fe: 4, g: 12, brille: 0, quelleY: 1.2 };
  const r = augenLinien(a, { strahlen: false, bildpunkt: false, parallelHilfe: true, mitteHilfe: true });
  const mitte = r.linien.find((l) => l.stil === "mitte")!;
  expect(mitte.punkte.at(-1)!.x).toBe(6);
  expect(mitte.punkte.at(-1)!.y).toBeCloseTo(-0.6, 9);
});
