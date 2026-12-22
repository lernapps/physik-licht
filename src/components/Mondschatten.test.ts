import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";
import { HALB_R, KERN_R, mondSchatten, siehtVollmond } from "./Mond.ts";

// vp check kennt keine .vue-Dateien: die Komponente wird über einen berechneten Pfad geladen
const datei = "./Mondschatten" + ".vue";
const render = async (props: Record<string, unknown>) => {
  const { default: Mondschatten } = await import(/* @vite-ignore */ datei);
  return renderToString(createSSRApp(Mondschatten, props));
};

test("Kern- und Halbschatten: von innen nach außen", () => {
  expect(mondSchatten(0, 0, 0, 0)).toBe("kern");
  expect(mondSchatten(KERN_R + 1, 0, 0, 0)).toBe("halb");
  expect(mondSchatten(HALB_R + 1, 0, 0, 0)).toBe("keiner");
  expect(mondSchatten(10, 10, 10, 10 - KERN_R)).toBe("kern");
});

test("die Mondfinsternis sieht man auf der ganzen Nachtseite, nicht nur in einem Streifen", () => {
  expect([0, 30, 60, 330].every(siehtVollmond)).toBe(true);
  expect([120, 180, 240].some(siehtVollmond)).toBe(false);
});

test("die Sonnenansicht nennt die markierten Orte und sagt für „Du“, was man sieht", async () => {
  const html = await render({
    name: "Erde",
    ansicht: "sonne",
    schattenX: 0,
    schattenY: 0,
    orte: [
      { name: "A", x: 0, y: 0 },
      { name: "B", x: 30, y: 0 },
    ],
    stellbar: true,
    duX: 0,
    duY: 0,
    ergebnis: true,
  });
  expect(html).toContain("Markierte Orte: A, B");
  expect(html).toContain("Kernschatten: Der Mond verdeckt die Sonne ganz");
  expect(html).toContain(">Kernschatten</text>");
  expect(html).toContain(">Halbschatten</text>");
});

test("danach: gepunkteter Kreis mit Namen, der Weg erst auf Wunsch", async () => {
  const ohne = await render({ name: "Erde", ansicht: "sonne", schattenX: 0, schattenY: 0, danachX: 20, danachY: 0 });
  expect(ohne).toContain(">danach</text>");
  expect(ohne.match(/<line/g)).toBeNull();
  const mit = await render({
    name: "Erde",
    ansicht: "sonne",
    schattenX: 0,
    schattenY: 0,
    danachX: 20,
    danachY: 0,
    weg: true,
  });
  expect(mit.match(/<line/g)?.length).toBe(2);
});

test("die Mondansicht sagt, ob der Mond über dem Horizont steht", async () => {
  const nacht = await render({ name: "Erde", ansicht: "mond", stellbar: true, duX: 0, ergebnis: true });
  expect(nacht).toContain("Du siehst die Mondfinsternis.");
  const tag = await render({ name: "Erde", ansicht: "mond", stellbar: true, duX: 180, ergebnis: true });
  expect(tag).toContain("nicht.");
  expect(nacht).toContain(">Sonne</text>");
  expect(nacht).toContain("Erdschatten");
  const verdeckt = await render({ name: "Erde", ansicht: "mond", ohneNacht: true });
  expect(verdeckt).not.toContain("Erdschatten");
});
