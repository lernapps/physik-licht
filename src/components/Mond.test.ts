import { expect, test } from "vite-plus/test";
import {
  TAGE_PRO_MARKE,
  anteil,
  bahnPunkt,
  dauerVon,
  finsternis,
  hellPfad,
  hellSeite,
  hoeheGrad,
  lageBei,
  markeVon,
  markenNach,
  nachTagen,
  phasenName,
  tageSeit,
  zunehmend,
} from "./Mond.ts";

test("die acht Marken: Neumond, Viertel, Vollmond mit dem Anteil der hellen Scheibe", () => {
  expect([0, 45, 90, 135, 180, 225, 270, 315].map((w) => Math.round(anteil(w) * 100))).toEqual([
    0, 15, 50, 85, 100, 85, 50, 15,
  ]);
  expect(phasenName(0)).toBe("Neumond");
  expect(phasenName(90)).toBe("zunehmender Halbmond");
  expect(phasenName(270)).toBe("abnehmender Halbmond");
  expect(phasenName(180)).toBe("Vollmond");
});

test("zunehmend ist rechts hell, abnehmend links", () => {
  expect(hellSeite(45)).toBe("rechts");
  expect(hellSeite(315)).toBe("links");
  expect(zunehmend(100)).toBe(true);
  expect(zunehmend(200)).toBe(false);
  expect(hellSeite(0)).toBe("neu");
  expect(hellSeite(180)).toBe("voll");
});

test("die Draufsicht: Neumond links zur Sonne, erstes Viertel unten, Vollmond rechts", () => {
  expect(bahnPunkt(0, 10).x).toBeCloseTo(-10, 9);
  expect(bahnPunkt(90, 10).y).toBeCloseTo(10, 9);
  expect(bahnPunkt(180, 10).x).toBeCloseTo(10, 9);
});

test("der Weg der hellen Fläche: leer bei Neumond, Halbkreis rechts bei erstem Viertel, Spiegelbild bei letztem", () => {
  expect(hellPfad(0, 10)).toBe("");
  expect(hellPfad(90, 10)).toBe("M0 -10A10 10 0 0 1 0 10L0 -10Z");
  expect(hellPfad(270, 10)).toBe("M0 -10A10 10 0 0 0 0 10L0 -10Z");
  expect(hellPfad(45, 10)).toMatch(/A7\.07\d+ 10 0 0 0 0 -10/);
  expect(hellPfad(135, 10)).toMatch(/A7\.07\d+ 10 0 0 1 0 -10/);
});

test("Tage und Marken: 3,7 Tage je Marke, 29,5 Tage ein Umlauf", () => {
  expect(TAGE_PRO_MARKE).toBeCloseTo(3.6875, 9);
  expect(tageSeit(180)).toBeCloseTo(14.75, 9);
  expect(nachTagen(315, 7.375)).toBeCloseTo(45, 9);
  expect([7, 11, 15, 18, 22, 26].map(markenNach)).toEqual([2, 3, 4, 5, 6, 7]);
  expect(markeVon(359)).toBe(0);
});

test("Echtzeit: nach 2000 ms ist der Mond zwei Marken weiter, am Ziel bleibt er stehen", () => {
  expect(lageBei(2000, 0, 360)).toBe(90);
  expect(lageBei(500, 90, 360)).toBe(112.5);
  expect(lageBei(60000, 0, 135)).toBe(135);
  expect(dauerVon(0, 135)).toBe(3000);
});

test("Finsternis: Sonnenfinsternis nur bei Neumond am Knoten, nicht jeden Monat", () => {
  expect(finsternis(0, 0)).toBe("sonne");
  expect(finsternis(180, 5)).toBe("mond");
  expect(finsternis(0, 3)).toBe("keine");
  expect(finsternis(90, 0)).toBe("keine");
  // die Neigung der Bahn: höchstens 5° über oder unter der Erdbahnebene
  for (let m = 0; m <= 12; m++)
    for (const w of [0, 90, 180, 270]) expect(Math.abs(hoeheGrad(w, m))).toBeLessThanOrEqual(5.0001);
  // in zwölf Monaten gibt es nur wenige Finsternisse
  const alle = Array.from({ length: 13 }, (_, m) => [finsternis(0, m), finsternis(180, m)]).flat();
  expect(alle.filter((f) => f !== "keine").length).toBeLessThanOrEqual(8);
});
