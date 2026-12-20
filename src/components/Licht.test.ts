import { expect, test } from "vite-plus/test";
import {
  STOFF,
  bildweite,
  blende,
  brechungswinkel,
  brich,
  erreichtVon,
  grenzwinkel,
  helligkeit,
  richtung,
  spiegele,
  v,
  verfolge,
  winkelVon,
  zufall,
} from "./Licht.ts";
import type { Element } from "./Licht.ts";

const letzteRichtung = (punkte: { x: number; y: number }[]) => {
  const a = punkte[punkte.length - 2]!;
  const b = punkte[punkte.length - 1]!;
  return winkelVon(v(b.x - a.x, b.y - a.y));
};

test("Spiegel: ein um α gedrehter Spiegel dreht den Strahl um 2α", () => {
  const strahl = richtung(0);
  for (const alpha of [0, 10, 20, 35]) {
    const fl = richtung(90 + alpha);
    const aus = spiegele(strahl, v(-fl.y, fl.x));
    const soll = richtung(180 + 2 * alpha);
    expect(aus.x).toBeCloseTo(soll.x, 6);
    expect(aus.y).toBeCloseTo(soll.y, 6);
  }
});

test("Brechung: zum Lot hin in Glas, vom Lot weg in Luft, Grenzwinkel und Totalreflexion", () => {
  expect(brechungswinkel(40, STOFF.luft, STOFF.glas)).toBeLessThan(40);
  expect(brechungswinkel(25, STOFF.glas, STOFF.luft)).toBeGreaterThan(25);
  expect(grenzwinkel(STOFF.glas, STOFF.luft)).toBeCloseTo(41.81, 1);
  expect(grenzwinkel(STOFF.wasser, STOFF.luft)).toBeCloseTo(48.75, 1);
  expect(brechungswinkel(45, STOFF.glas, STOFF.luft)).toBeNull();
  expect(brechungswinkel(40, STOFF.glas, STOFF.luft)).not.toBeNull();
  expect(grenzwinkel(STOFF.luft, STOFF.glas)).toBeNull();
  const neu = brich(richtung(-60), v(0, 1), 1, 1.5);
  expect(neu).not.toBeNull();
  // der Strahl kommt von oben unter 30° zum Lot und wird zum Lot hin gebrochen: steiler als −60°
  expect(winkelVon(neu!)).toBeLessThan(-60);
});

test("verfolge: Spiegel, Wand mit Loch, Schirm", () => {
  const spiegel: Element = { art: "spiegel", a: v(5, -5), b: v(5, 5) };
  const weg = verfolge(v(0, 0), richtung(0), [spiegel]);
  expect(weg.punkte[1]!.x).toBeCloseTo(5, 9);
  expect(weg.ende).toBe("frei");
  expect(weg.punkte[weg.punkte.length - 1]!.x).toBeLessThan(0);

  const schirm: Element = { art: "schirm", a: v(8, -5), b: v(8, 5) };
  const wand = blende(4, -5, 5, [[0.5, 1.5]]);
  expect(verfolge(v(0, 1), richtung(0), [...wand, schirm]).ende).toBe("schirm");
  expect(verfolge(v(0, 3), richtung(0), [...wand, schirm]).ende).toBe("wand");
});

test("verfolge: Glasplatte verschiebt den Strahl parallel, Totalreflexion im Glas", () => {
  const platte: Element[] = [
    { art: "grenze", a: v(2, -5), b: v(2, 5), links: 1, rechts: 1.5 },
    { art: "grenze", a: v(4, -5), b: v(4, 5), links: 1.5, rechts: 1 },
  ];
  const weg = verfolge(v(0, 0), richtung(30), platte);
  expect(letzteRichtung(weg.punkte)).toBeCloseTo(30, 6);
  // der Strahl ist verschoben: er liegt nicht auf der Verlängerung des ersten Stücks
  const ohne = weg.punkte[1]!.y + (weg.punkte[3]!.x - weg.punkte[1]!.x) * Math.tan((30 * Math.PI) / 180);
  expect(Math.abs(weg.punkte[3]!.y - ohne)).toBeGreaterThan(0.1);

  const glasOben: Element = { art: "grenze", a: v(-10, 0), b: v(10, 0), links: 1.5, rechts: 1 };
  expect(verfolge(v(0, 5), richtung(-30), [glasOben]).totalreflexion).toBe(true); // 60° zum Lot
  expect(verfolge(v(0, 5), richtung(-80), [glasOben]).totalreflexion).toBe(false); // 10° zum Lot
});

test("verfolge: dünne Linse, Parallelstrahl durch den Brennpunkt, Mittelpunktstrahl geradeaus, Linsenformel", () => {
  const linse: Element = { art: "linse", mitte: v(0, 0), achse: v(1, 0), halb: 4, f: 5 };
  const par = verfolge(v(-10, 2), richtung(0), [linse], 20);
  const q = par.punkte[1]!;
  const n = par.punkte[2]!;
  expect(q.y + ((n.y - q.y) / (n.x - q.x)) * (5 - q.x)).toBeCloseTo(0, 6);
  const w = (Math.atan2(3, 10) * 180) / Math.PI;
  const mitte = verfolge(v(-10, -3), richtung(w), [linse], 20);
  expect(mitte.punkte[1]!.y).toBeCloseTo(0, 6);
  expect(letzteRichtung(mitte.punkte)).toBeCloseTo(w, 6);
  expect(bildweite(10, 5)).toBeCloseTo(10, 9);
  expect(bildweite(7.5, 5)).toBeCloseTo(15, 9);
  expect(bildweite(3, 5)).toBeLessThan(0);
});

test("Schatten: zwei Lampen, Kern- und Halbschatten, ein Hindernis", () => {
  const lampen = [v(0, 3), v(0, -3)];
  const hindernis = [{ a: v(5, -2), b: v(5, 2) }];
  expect(helligkeit(v(10, 0), lampen, hindernis)).toBe("kernschatten");
  expect(erreichtVon(v(10, 0), lampen, hindernis)).toBe(0);
  expect(helligkeit(v(10, 4), lampen, hindernis)).toBe("halbschatten");
  expect(helligkeit(v(10, 12), lampen, hindernis)).toBe("hell");
});

test("zufall: gleicher Seed, gleiche Folge", () => {
  const a = zufall(7);
  const b = zufall(7);
  expect([a(), a(), a()]).toEqual([b(), b(), b()]);
});
