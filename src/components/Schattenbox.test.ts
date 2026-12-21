import { expect, test } from "vite-plus/test";
import { v } from "./Licht.ts";
import {
  BALL,
  breiten,
  bereiche,
  fleckHoehe,
  blendenSzene,
  fortschritt,
  kuerze,
  lageBei,
  schattenSzene,
  siehtFleck,
  siehtMarke,
  flaecheSzene,
  nebelSzene,
  klasse,
} from "./Schatten.ts";
import type { BoxProps } from "./Schatten.ts";
import { zeichne, zugLaenge } from "./SchattenZeichnung.ts";

const blenden: BoxProps = {
  name: "t",
  art: "blenden",
  lampeX: 2,
  lampeY: 8,
  blendeX: 10,
  lochY: 5,
  schirmX: 26,
  zeigen: ["strahl"],
};

test("Echtzeit: ein Ablauf von 2 s dauert 2 s", () => {
  expect(fortschritt(0)).toBe(0);
  expect(fortschritt(1000)).toBe(0.5);
  expect(fortschritt(2000)).toBe(1);
  expect(fortschritt(5000)).toBe(1);
  expect(lageBei(4, 8, 2000)).toBe(8);
  expect(lageBei(4, 8, 500)).toBe(5);
});

test("kuerze schneidet einen Linienzug beim Bruchteil seiner Länge ab", () => {
  const zug = [v(0, 0), v(4, 0), v(4, 4)];
  expect(zugLaenge(kuerze(zug, 0.5))).toBeCloseTo(4, 9);
  expect(zugLaenge(kuerze(zug, 1))).toBeCloseTo(8, 9);
  expect(kuerze(zug, 0.75).at(-1)).toEqual(v(4, 2));
});

test("Lochblende: das Licht geht geradeaus durch das Loch, der Fleck liegt auf der anderen Seite", () => {
  // Lampe 8 cm hoch, Loch 5 cm hoch: je 8 cm Weg sinkt das Licht um 3 cm, bis zum Schirm sind es 16 cm hinter der Lampe
  const s = blendenSzene({ ...blenden, schirmX: 18 });
  expect(fleckHoehe(s)).toBe(8 - 3 * 2);
  // das Licht reicht nur an den Schirm, wenn es nicht an der Wand der Blende hängen bleibt
  expect(fleckHoehe(blendenSzene({ ...blenden, lochY: 5, lampeY: 8, schirmX: 26 }))).toBeUndefined();
});

test("Blenden: Licht geht nur durch alle Löcher, wenn sie auf einer Geraden liegen", () => {
  const p: BoxProps = {
    ...blenden,
    lampeX: 2,
    lampeY: 3,
    blendeX: 6,
    lochY: 5,
    blende2X: 10,
    loch2Y: 7,
    blende3X: 14,
    loch3Y: 9,
    schirmX: 18,
  };
  expect(fleckHoehe(blendenSzene(p))).toBe(3 + 16 / 2);
  expect(fleckHoehe(blendenSzene({ ...p, loch2Y: 6 }))).toBeUndefined();
});

test("Schatten: Kernschatten und Halbschatten am Schirm", () => {
  const s = schattenSzene({
    name: "t",
    art: "schatten",
    lampeX: 2,
    lampeY: 4,
    lampe2Y: 8,
    gegenstandX: 10,
    gegenstandVon: 5,
    gegenstandBis: 8,
    schirmX: 18,
  });
  const b = bereiche(s);
  expect(b.kern).not.toBeNull();
  expect(breiten(s).kern).toBeGreaterThan(0);
  expect(breiten(s).halb).toBeGreaterThan(0);
  // in der Mitte des Kernschattens sind beide Lampen verdeckt, weit oben erreichen beide den Schirm
  const mitte = ((b.kern?.[0] ?? 0) + (b.kern?.[1] ?? 0)) / 2;
  expect(klasse(s, mitte)).toBe("kernschatten");
  expect(klasse(s, 12.5)).toBe("hell");
});

test("Schatten: Lampen näher am Gegenstand machen den Halbschatten größer", () => {
  const p: BoxProps = {
    name: "t",
    art: "schatten",
    lampeX: 4,
    lampeY: 3,
    lampe2Y: 8,
    gegenstandX: 10,
    gegenstandVon: 5,
    gegenstandBis: 7,
    schirmX: 18,
  };
  const weit = breiten(schattenSzene(p));
  const nah = breiten(schattenSzene({ ...p, lampeX: 7 }));
  expect(nah.halb).toBeGreaterThan(weit.halb);
});

test("Sehen: Streuung an der glatten und an der rauen Fläche, Licht im Nebel", () => {
  const f: BoxProps = {
    name: "t",
    art: "streuung",
    bild: "flaeche",
    lampeX: 6,
    lampeY: 8,
    ballX: 14,
    punkteX: [22, 22],
    punkteY: [8, 2],
  };
  expect(siehtFleck(flaecheSzene(f), 0)).toBe(true);
  expect(siehtFleck(flaecheSzene(f), 1)).toBe(false);
  expect(siehtFleck(flaecheSzene({ ...f, rau: true }), 1)).toBe(true);
  const n: BoxProps = {
    name: "t",
    art: "streuung",
    bild: "nebel",
    lampeY: 5,
    schirmX: 26,
    pappeX: 14,
    punkteX: [8, 14, 20, 10],
    punkteY: [5, 5, 5, 9],
  };
  const klar = nebelSzene(n);
  expect([0, 1, 2, 3].map((i) => siehtMarke(klar, i))).toEqual([false, true, false, false]);
  const nebel = nebelSzene({ ...n, nebel: true });
  expect([0, 1, 2, 3].map((i) => siehtMarke(nebel, i))).toEqual([true, true, false, false]);
});

test("die Zeichnung ist für jede Art deterministisch und nicht leer", () => {
  const boxen: BoxProps[] = [
    blenden,
    { name: "t", art: "schatten", lampe2Y: 4, zeigen: ["grenzen", "bereiche", "namen"] },
    { name: "t", art: "sehen", bild: "einstieg" },
    { name: "t", art: "sehen", bild: "weg", weg: "QDA" },
    {
      name: "t",
      art: "sehen",
      bild: "augen",
      punkteX: [27],
      punkteY: [5],
      pappeX: 20,
      pappeVon: 2,
      pappeBis: 6,
      zeigen: ["strahl"],
    },
    { name: "t", art: "streuung", bild: "flaeche", rau: true, punkteX: [20], punkteY: [5] },
    { name: "t", art: "streuung", bild: "nebel", nebel: true, punkteX: [10], punkteY: [5] },
  ];
  for (const b of boxen) {
    const z = zeichne(b, 1);
    expect(z.teile.length).toBeGreaterThan(5);
    expect(zeichne(b, 1)).toEqual(z);
  }
  expect(BALL).toBeGreaterThan(0);
});

test("ein Strahl wächst mit der Zeit und endet am Schirm", () => {
  const a = zeichne(blenden, 0.3).teile.filter((t) => t.art === "linie" && t.stil === "strahl");
  const b = zeichne(blenden, 1).teile.filter((t) => t.art === "linie" && t.stil === "strahl");
  expect(b.length).toBeGreaterThanOrEqual(a.length);
});
