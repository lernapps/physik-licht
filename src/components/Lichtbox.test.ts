import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";

// vp check kennt keine .vue-Dateien: die Komponente wird über einen berechneten Pfad geladen
const datei = "./Lichtbox" + ".vue";
const render = async (props: Record<string, unknown>) => {
  const { default: Lichtbox } = await import(/* @vite-ignore */ datei);
  return renderToString(createSSRApp(Lichtbox, props));
};

test("Spiegel: Regler, Lot mit Zahl und die Winkel des Strahls", async () => {
  const html = await render({ name: "Spiegel", art: "spiegel", lot: 0, lampe: -30, stellbar: ["spiegel"] });
  expect(html).toContain("Spiegel drehen");
  expect(html).toContain("Winkel zum Lot: 30° vor dem Spiegel, 30° nach dem Spiegel");
  expect(html).toContain("Lot gerade");
  expect(html).toContain("zeigt auf die Skala bei 30° rechts");
});

test("Glas: Stoff und Richtung stellbar, Brechungswinkel kleiner als der Einfallswinkel beim Eintritt", async () => {
  const html = await render({
    name: "Glas",
    art: "glas",
    stoff: "glas",
    einfall: 40,
    stellbar: ["einfall", "stoff", "richtung"],
  });
  expect(html).toContain("Einfallswinkel 40°, Brechungswinkel 25°");
  expect(html).toContain("zum Lot hin");
  expect(html).toContain("Der Strahl kommt aus");
});

test("Glas innen über dem Grenzwinkel: ganz zurückgeworfen, ohne das Wort Totalreflexion", async () => {
  const html = await render({ name: "Glas", art: "glas", stoff: "glas", einfall: 50, innen: true });
  expect(html).toContain("ganz zurückgeworfen");
  expect(html).not.toContain("Totalreflexion");
});

test("Glas bei 0°: kein Knick, nicht „vom Lot weg“", async () => {
  const html = await render({ name: "Glas", art: "glas", stoff: "glas", einfall: 0, stellbar: ["einfall"] });
  expect(html).toContain("knickt nicht ab");
  expect(html).not.toContain("vom Lot weg");
});

test("Glasblock und Lichtleiter nennen ihr Ergebnis im Text", async () => {
  const block = await render({
    name: "Block",
    art: "glas",
    block: true,
    stoff: "glas",
    einfall: 40,
    stellbar: ["einfall"],
  });
  expect(block).toContain("parallel");
  const leiter = await render({ name: "Faser", art: "lichtleiter", stoff: "glas", achse: 30, stellbar: ["einfall"] });
  expect(leiter).toContain("Winkel zum Lot an der Wand: 60°");
  expect(leiter).toContain("bleibt in der Faser");
  expect(leiter).toContain("Lot");
});
