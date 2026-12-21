import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";
import { STOFF, brechungswinkel, v } from "./Licht.ts";
import {
  BL,
  TEMPO,
  blockRechnung,
  blockWege,
  dauerVon,
  grenzeRechnung,
  kuerze,
  laengeBei,
  lageBei,
  leiterRechnung,
  markenNummer,
  spiegelBild,
  spiegelRechnung,
  trifftZiel,
  wegLaenge,
  wegeRechnung,
} from "./LichtZeichnung.ts";

// vp check kennt keine .vue-Dateien: die Komponente wird über einen berechneten Pfad geladen
const datei = "./LichtZeichnung" + ".vue";
const render = async (props: Record<string, unknown>) => {
  const { default: LichtZeichnung } = await import(/* @vite-ignore */ datei);
  return renderToString(createSSRApp(LichtZeichnung, props));
};

test("Echtzeit: nach 2000 ms ist der Strahl genau so weit, wie er in 2 s läuft", () => {
  const weg = [v(0, 0), v(30, 0)];
  expect(TEMPO).toBe(8);
  expect(laengeBei(2000)).toBeCloseTo(16, 9);
  const teil = lageBei(weg, 2000);
  expect(wegLaenge(teil)).toBeCloseTo(16, 9);
  expect(lageBei(weg, 0)).toHaveLength(1);
  expect(wegLaenge(lageBei(weg, 99999))).toBeCloseTo(30, 9);
  expect(dauerVon([v(0, 0), v(8, 0), v(8, 8)])).toBeCloseTo(2000, 6);
  expect(kuerze([v(0, 0), v(3, 0), v(3, 4)], 5).at(-1)).toEqual(v(3, 2));
});

test("Spiegel: Einfalls- gleich Ausfallswinkel, der Strahl dreht sich um das Doppelte der Spiegeldrehung", () => {
  const a = spiegelRechnung(0, -30);
  const b = spiegelRechnung(10, -30);
  expect(a.aus).toBeCloseTo(30, 6);
  expect(a.einfall).toBe(30);
  expect(b.aus - a.aus).toBeCloseTo(20, 6);
  expect(b.einfall).toBe(40);
  // der Winkel des Ziels liegt auf einer Marke
  expect(markenNummer(-80)).toBe(1);
  expect(markenNummer(spiegelRechnung(0, -40).aus)).toBe(13);
  // Ziel bei 30° rechts, Lampe 40° links: das Lot muss bei 5° links stehen
  expect(trifftZiel(-5, -40, 30)).toBe(true);
  expect(trifftZiel(30, -40, 30)).toBe(false);
});

test("Grenzfläche: zum Lot hin in den Stoff, vom Lot weg aus dem Stoff, Totalreflexion über dem Grenzwinkel", () => {
  const ein = grenzeRechnung("luft", "glas", "oben", 40);
  expect(ein.brech).toBeCloseTo(brechungswinkel(40, 1, STOFF.glas) as number, 6);
  expect(ein.brech as number).toBeLessThan(40);
  const aus = grenzeRechnung("luft", "glas", "unten", 30);
  expect(aus.brech as number).toBeGreaterThan(30);
  expect(grenzeRechnung("luft", "glas", "unten", 44).total).toBe(true);
  expect(grenzeRechnung("luft", "glas", "unten", 40).total).toBe(false);
  expect(grenzeRechnung("luft", "diamant", "unten", 26).total).toBe(true);
  expect(grenzeRechnung("luft", "wasser", "unten", 48).total).toBe(false);
});

test("Wege an der Grenze: der richtige Weg ist einer der vier gezeichneten", () => {
  const wege = wegeRechnung("luft", "glas", "oben", 40);
  const r = grenzeRechnung("luft", "glas", "oben", 40);
  const ende = r.punkte[2] as { x: number; y: number };
  const richtig = wege["zum-lot"][1] as { x: number; y: number };
  expect(richtig.x).toBeCloseTo(ende.x, 6);
  expect(richtig.y).toBeCloseTo(ende.y, 6);
  expect(wege["vom-lot"][1]).not.toEqual(richtig);
});

test("Glasblock: der Strahl kommt parallel verschoben heraus, und der gezeichnete Weg ist der berechnete", () => {
  const p = { stoff: "glas" as const, dicke: 5, winkel: 30, vorzeichen: -1 as const, hoehe: 7 };
  const r = blockRechnung(p);
  expect(r.punkte).toHaveLength(4);
  const ein = r.punkte[1] as { x: number; y: number };
  const aus = r.punkte[2] as { x: number; y: number };
  const ende = r.punkte[3] as { x: number; y: number };
  // Austrittsrichtung = Eintrittsrichtung
  const steigung = (ende.y - aus.y) / (ende.x - aus.x);
  expect(steigung).toBeCloseTo(-Math.tan((30 * Math.PI) / 180), 6);
  const w = blockWege(p);
  expect(w.richtig[1]?.y).toBeCloseTo(aus.y, 6);
  expect(w.richtig[2]?.y).toBeCloseTo(ende.y, 6);
  expect(ein.x).toBe(BL.links);
  expect(Math.abs(w.richtig[2]!.y - w.ohne[1]!.y)).toBeGreaterThan(0.5);
});

test("Lichtleiter: Winkel zum Lot an der Wand ist 90° minus Winkel zur Achse, Totalreflexion über dem Grenzwinkel", () => {
  const bleibt = leiterRechnung({ stoff: "glas", achse: 40 });
  expect(bleibt.einfall).toBe(50);
  expect(bleibt.bleibt).toBe(true);
  expect(bleibt.reflexionen).toBeGreaterThan(3);
  expect(leiterRechnung({ stoff: "glas", achse: 56 }).bleibt).toBe(false);
  expect(leiterRechnung({ stoff: "wasser", achse: 38 }).bleibt).toBe(true);
  expect(leiterRechnung({ stoff: "wasser", achse: 54 }).bleibt).toBe(false);
});

test("die Zeichnung rendert auf dem Server mit Strahl, Lot und Beschriftung", async () => {
  const html = await render({
    zeichnung: spiegelBild({ lot: 10, lampe: -30, winkel: true, lotZahl: true, skala: "grad" }),
    beschreibung: "Ein Spiegel",
  });
  expect(html).toContain("<svg");
  expect(html).toContain("Lot 10° rechts");
  expect(html).toContain('aria-label="Ein Spiegel"');
  expect(html).toContain("strahl");
});
