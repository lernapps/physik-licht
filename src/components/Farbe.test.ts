import { expect, test } from "vite-plus/test";
import {
  ANTEILE,
  FARBNAME,
  FILTER,
  KOERPER,
  LAUFZEIT,
  LICHTER,
  amSchirm,
  anteileText,
  farbname,
  fortschrittBei,
  kette,
  kuerzeBeiX,
  lauf,
  norm,
  ohne,
  prismaSzene,
  schnitt,
  teilweg,
  vereine,
  zeilen,
  zeilenBruch,
} from "./Farbe.ts";

test("Anteile: Mengen von R, G und B mit Namen", () => {
  expect(norm("BRG")).toBe("RGB");
  expect(schnitt("RG", "GB")).toBe("G");
  expect(vereine("R", "B")).toBe("RB");
  expect(ohne("RGB", "G")).toBe("RB");
  expect(farbname("RG")).toBe("gelb");
  expect(farbname("GB")).toBe("türkis");
  expect(farbname("RB")).toBe("magenta");
  expect(farbname("RGB")).toBe("weiß");
  expect(farbname("")).toBe("dunkel");
  expect(Object.keys(FARBNAME)).toHaveLength(8);
  expect(anteileText("RG")).toBe("Rot und Grün");
  expect(anteileText("RGB")).toBe("Rot, Grün und Blau");
  expect(anteileText("")).toBe("kein Anteil");
});

test("Körper: ein roter Körper in grünem Licht ist dunkel, in weißem Licht rot, ein weißer in rotem Licht rot", () => {
  expect(farbname(kette({ lampe: "G", koerper: "R" }).ende)).toBe("dunkel");
  expect(farbname(kette({ lampe: "RGB", koerper: "R" }).ende)).toBe("rot");
  expect(farbname(kette({ lampe: "R", koerper: "RGB" }).ende)).toBe("rot");
  expect(farbname(kette({ lampe: "GB", koerper: "RG" }).ende)).toBe("grün");
});

test("Filter färben nicht: Rot dann Grün lässt nichts durch, Gelb dann Türkis lässt Grün durch", () => {
  expect(kette({ lampe: "RGB", filter: ["R", "G"], sicht: "schirm" }).ende).toBe("");
  expect(farbname(kette({ lampe: "RGB", filter: ["RG", "GB"], sicht: "schirm" }).ende)).toBe("grün");
  const k = lauf("RGB", [{ art: "filter", name: "F", durch: "R", zurueck: "", sendet: "", weiter: "durch" }]);
  expect(k.schritte[0]?.verschluckt).toBe("GB");
});

test("Jeder ankommende Anteil wird durchgelassen, zurückgeworfen oder verschluckt, nie doppelt gezählt", () => {
  for (const lampe of LICHTER)
    for (const d of KOERPER)
      for (const z of KOERPER) {
        const t = lauf(lampe, [{ art: "koerper", name: "K", durch: d, zurueck: z, sendet: "", weiter: "durch" }])
          .schritte[0]!;
        expect(norm(t.durch + t.zurueck + t.verschluckt)).toBe(t.ein);
        expect(t.durch.length + t.zurueck.length + t.verschluckt.length).toBe(t.ein.length);
      }
});

test("Ein Körper, der selbst sendet, sendet auch im Dunkeln", () => {
  const k = kette({ lampe: "", koerper: "", sendet: "G", sicht: "auge" });
  expect(k.ende).toBe("G");
});

test("Zeilen: Lampe, Strahl, Stufen, Ende; die Zeilen liegen untereinander, die Ergebnisse laufen der Reihe nach", () => {
  const z = zeilen(kette({ lampe: "RGB", filter: ["R"], koerper: "RG" }), "auge", false);
  expect(z.zeilen.map((x) => x.typ)).toEqual(["lampe", "strahl", "filter", "strahl", "koerper", "strahl", "auge"]);
  expect(z.zeilen.filter((x) => x.anim >= 0).map((x) => x.anim)).toEqual([0, 1, 2, 3]);
  for (let i = 1; i < z.zeilen.length; i++) expect(z.zeilen[i]!.y).toBe(z.zeilen[i - 1]!.y + z.zeilen[i - 1]!.h);
  expect(z.hoehe).toBeGreaterThan(z.zeilen[z.zeilen.length - 1]!.y);
  // ohne Ende: nach dem letzten Gegenstand läuft nur ein Strahl weiter
  const k = zeilen(kette({ lampe: "RGB", koerper: "G", koerperDurch: "R", sicht: "keins" }), "keins", true);
  expect(k.zeilen.map((x) => x.typ)).toEqual(["lampe", "strahl", "koerper", "strahl"]);
});

test("Echtzeit: nach der halben Laufzeit ist der Ablauf bei der Hälfte, nach der ganzen am Ende und bleibt dort", () => {
  expect(fortschrittBei(0)).toBe(0);
  expect(fortschrittBei(LAUFZEIT / 2)).toBe(0.5);
  expect(fortschrittBei(LAUFZEIT)).toBe(1);
  expect(fortschrittBei(10 * LAUFZEIT)).toBe(1);
  expect(fortschrittBei(-5)).toBe(0);
  // vier Zeilen im Ablauf: bei der Hälfte ist die dritte Zeile noch nicht angefangen
  expect(zeilenBruch(0.5, 1, 4)).toBe(1);
  expect(zeilenBruch(0.5, 2, 4)).toBe(0);
  expect(zeilenBruch(0.375, 1, 4)).toBeCloseTo(0.5);
});

test("Prisma: Rot wird am wenigsten abgelenkt, Blau am meisten; bei Spitze oben liegt Rot oben", () => {
  const oben = prismaSzene("oben");
  expect(oben.stelle).toEqual({ R: "oben", G: "Mitte", B: "unten" });
  const unten = prismaSzene("unten");
  expect(unten.stelle).toEqual({ R: "unten", G: "Mitte", B: "oben" });
  for (const s of [oben, unten]) {
    const ablenkung = (a: "R" | "G" | "B") => Math.abs(s.treffer[a].y - s.lampeY);
    expect(ablenkung("R")).toBeLessThan(ablenkung("G"));
    expect(ablenkung("G")).toBeLessThan(ablenkung("B"));
    // alle drei Treffer liegen mit Abstand untereinander auf dem Schirm (mindestens 2 Einheiten)
    const ys = ANTEILE.map((a) => s.treffer[a].y).sort((a, b) => a - b);
    expect(ys[1]! - ys[0]!).toBeGreaterThan(2);
    expect(ys[2]! - ys[1]!).toBeGreaterThan(2);
    // das Licht kommt hinein und läuft bis zum Schirm: vier Punkte
    for (const a of ANTEILE) expect(s.wege[a]).toHaveLength(4);
  }
  // Spiegelbild: die Spitze unten spiegelt alles an der Waagerechten
  for (const a of ANTEILE) expect(unten.treffer[a].y).toBeCloseTo(-oben.treffer[a].y);
});

test("Linienzug: kürzen bei x und Teilweg nach Länge", () => {
  const w = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
  ];
  expect(kuerzeBeiX(w, 5)).toEqual([
    { x: 0, y: 0 },
    { x: 5, y: 0 },
  ]);
  expect(kuerzeBeiX(w, 20)).toEqual(w);
  expect(teilweg(w, 0.5)).toEqual([
    { x: 0, y: 0 },
    { x: 10, y: 0 },
  ]);
  expect(teilweg(w, 0.75).at(-1)).toEqual({ x: 10, y: 5 });
  expect(teilweg(w, 1)).toEqual(w);
});

test("Am Schirm: Filter und Karte", () => {
  expect(amSchirm("RGB", "RG", undefined)).toEqual({ an: "RG", hell: "RG" });
  expect(amSchirm("RGB", "RG", "GB")).toEqual({ an: "RG", hell: "G" });
  expect(amSchirm("RGB", undefined, "B")).toEqual({ an: "RGB", hell: "B" });
});

test("Alle Filter und Lichter haben einen Namen", () => {
  for (const l of [...LICHTER, ...FILTER, ...KOERPER]) expect(farbname(l)).not.toBe("?");
});
