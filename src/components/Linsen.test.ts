import { expect, test } from "vite-plus/test";
import {
  GEGENSTAND,
  LICHT_TEMPO,
  abbildung,
  augenBild,
  bahnLaenge,
  brillenBrennweite,
  helligkeitLinse,
  hilfsstrahl,
  kuerze,
  lageBei,
  scharfeBrennweite,
  schirmBild,
  schneideAb,
} from "./Linsen.ts";
import type { AugenAnordnung, LinsenAnordnung } from "./Linsen.ts";
import { v } from "./Licht.ts";

const linse = (g: number, f: number, s: number | null, extra: Partial<LinsenAnordnung> = {}): LinsenAnordnung => ({
  g,
  f,
  s,
  deckLinse: "keine",
  deckGegenstand: "keine",
  ...extra,
});

test("Echtzeit: nach 2000 ms hat das Licht 2 s lang gebraucht, nicht mehr und nicht weniger", () => {
  expect(lageBei(0, 50).weg).toBe(0);
  expect(lageBei(2000, 50).weg).toBeCloseTo(2 * LICHT_TEMPO, 9);
  expect(lageBei(500, 50).weg).toBeCloseTo(0.5 * LICHT_TEMPO, 9);
  expect(lageBei(Infinity, 7)).toEqual({ weg: 7, fertig: true });
  expect(lageBei(100, 7).fertig).toBe(false);
});

test("Linienzug kürzen und am Rand abschneiden", () => {
  const z = [v(0, 0), v(4, 0), v(4, 3)];
  expect(bahnLaenge(z)).toBe(7);
  expect(kuerze(z, 5).at(-1)).toEqual(v(4, 1));
  expect(kuerze(z, 2).at(-1)).toEqual(v(2, 0));
  expect(schneideAb([v(0, 0), v(10, 10)], 4).at(-1)).toEqual(v(4, 4));
});

test("Bildweite aus dem Strahlenweg: Parallelstrahl und Mittelpunktstrahl kreuzen sich bei b", () => {
  for (const [g, f] of [
    [6, 3],
    [8, 4],
    [4.5, 3],
    [12, 3],
  ] as const) {
    const a = linse(g, f, null);
    const ab = abbildung(g, f);
    const par = hilfsstrahl(a, "parallel").punkte;
    const mitte = hilfsstrahl(a, "mitte").punkte;
    // der Parallelstrahl hinter der Linse
    const p1 = par[1]!;
    const p2 = par[2]!;
    const steigung = (p2.y - p1.y) / (p2.x - p1.x);
    expect(p1.y + steigung * (ab.b - p1.x)).toBeCloseTo((-GEGENSTAND * ab.b) / g, 6);
    expect(mitte[2]!.y / mitte[2]!.x).toBeCloseTo(-GEGENSTAND / g, 6);
    // durch den rechten Brennpunkt
    expect(p1.y + steigung * (f - p1.x)).toBeCloseTo(0, 6);
  }
});

test("Brennpunktstrahl verlässt die Linse parallel zur Achse", () => {
  const w = hilfsstrahl(linse(8, 4, null), "brenn").punkte;
  expect(w[2]!.y).toBeCloseTo(w[1]!.y, 9);
});

test("Schirm: scharf bei b, sonst Unschärfe, die mit dem Abstand wächst", () => {
  const b = abbildung(6, 3).b;
  expect(b).toBe(6);
  expect(schirmBild(linse(6, 3, b))!.scharf).toBe(true);
  const nah = schirmBild(linse(6, 3, b + 1))!;
  const fern = schirmBild(linse(6, 3, b + 2))!;
  expect(nah.scharf).toBe(false);
  expect(fern.r).toBeGreaterThan(nah.r);
  // Schirm vor oder hinter dem Bildort gleich weit weg: gleiche Unschärfe nach dem Verhältnis |s − b| / b
  expect(schirmBild(linse(6, 3, b - 1))!.r).toBeCloseTo(3.5 * (1 / b), 6);
  expect(schirmBild(linse(6, 3, b + 1))!.r).toBeCloseTo(3.5 * (1 / b), 6);
});

test("Linse halb abdecken: das Bild bleibt ganz und scharf, aber halb so hell", () => {
  const b = abbildung(6, 3).b;
  const ganz = schirmBild(linse(6, 3, b))!;
  const halb = schirmBild(linse(6, 3, b, { deckLinse: "oben" }))!;
  expect(halb.scharf).toBe(true);
  expect(halb.kern).toEqual(ganz.kern);
  expect(halb.hell).toBeCloseTo(0.5 * ganz.hell, 9);
  expect(helligkeitLinse(linse(6, 3, b, { deckLinse: "unten" }))).toBe(0.5);
});

test("Gegenstand halb abdecken: nur der sichtbare Teil gibt ein Bild", () => {
  const b = 6;
  const unten = schirmBild(linse(6, 3, b, { deckGegenstand: "oben" }))!;
  const ganz = schirmBild(linse(6, 3, b))!;
  expect(Math.abs(unten.kern[1])).toBeCloseTo(Math.abs(ganz.kern[1]) / 2, 9);
});

test("Brennweite ohne Schirm: kein Bild bei g < f", () => {
  expect(abbildung(2, 3).real).toBe(false);
  expect(abbildung(3, 3).real).toBe(false);
  expect(abbildung(4, 3).real).toBe(true);
});

const auge = (extra: Partial<AugenAnordnung> = {}): AugenAnordnung => ({
  L: 6,
  fe: 6,
  g: Infinity,
  brille: 0,
  quelleY: 0,
  ...extra,
});

test("Auge: Bildpunkt vor, auf oder hinter der Netzhaut", () => {
  expect(augenBild(auge()).lage).toBe("auf");
  expect(augenBild(auge()).scharf).toBe(true);
  expect(augenBild(auge({ fe: 4 })).lage).toBe("vor");
  expect(augenBild(auge({ fe: 4 })).b).toBeCloseTo(4, 6);
  expect(augenBild(auge({ fe: 8 })).lage).toBe("hinter");
  expect(augenBild(auge({ fe: 4 })).scharf).toBe(false);
});

test("Auge: ein nahes Ding liegt hinter der Netzhaut, die dickere Linse holt das Bild nach vorn", () => {
  expect(augenBild(auge({ g: 12 })).lage).toBe("hinter");
  expect(augenBild(auge({ g: 12, fe: scharfeBrennweite(12, 6) })).lage).toBe("auf");
  expect(scharfeBrennweite(12, 6)).toBe(4);
  const nah = augenBild(auge({ g: 12, fe: 4, quelleY: 1.2 }));
  expect(nah.scharf).toBe(true);
  expect(nah.yNetzhaut).toBeCloseTo(-0.6, 6);
});

test("Brille: Zerstreuungslinse hilft bei Bild vor der Netzhaut, Sammellinse bei Bild dahinter", () => {
  const kurz = auge({ fe: 4 });
  const fk = brillenBrennweite(4, 6);
  expect(fk).toBeLessThan(0);
  expect(augenBild({ ...kurz, brille: fk }).scharf).toBe(true);
  expect(augenBild({ ...kurz, brille: -fk }).scharf).toBe(false);
  const weit = auge({ fe: 8 });
  const fw = brillenBrennweite(8, 6);
  expect(fw).toBeGreaterThan(0);
  expect(augenBild({ ...weit, brille: fw }).scharf).toBe(true);
  expect(augenBild({ ...weit, brille: -fw }).scharf).toBe(false);
  expect(brillenBrennweite(6, 6)).toBe(0);
});
