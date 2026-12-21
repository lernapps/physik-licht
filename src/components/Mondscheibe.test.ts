import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";

// vp check kennt keine .vue-Dateien: die Komponente wird über einen berechneten Pfad geladen
const datei = "./Mondscheibe" + ".vue";
const render = async (props: Record<string, unknown>) => {
  const { default: Mondscheibe } = await import(/* @vite-ignore */ datei);
  return renderToString(createSSRApp(Mondscheibe, props));
};

test("die Scheibe beschreibt sich für Bildschirmleser und rendert ohne Farbe", async () => {
  const html = await render({ winkel: 90, groesse: 80 });
  expect(html).toContain("rechts hell");
  expect(html).toContain("50 Prozent");
  expect(html).not.toMatch(/#[0-9a-f]{3,6}/i);
});

test("Neumond ist ganz dunkel, Vollmond ganz hell, letztes Viertel links hell", async () => {
  expect(await render({ winkel: 0, groesse: 80 })).toContain("ganz dunkel");
  expect(await render({ winkel: 180, groesse: 80 })).toContain("ganz hell");
  expect(await render({ winkel: 270, groesse: 80 })).toContain("links hell");
});
