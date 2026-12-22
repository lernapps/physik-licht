import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";

// vp check kennt keine .vue-Dateien: die Komponente wird über einen berechneten Pfad geladen
const datei = "./Mondscheibe" + ".vue";
const render = async (props: Record<string, unknown>) => {
  const { default: Mondscheibe } = await import(/* @vite-ignore */ datei);
  return renderToString(createSSRApp(Mondscheibe, props));
};

test("die Scheibe beschreibt sich mit den Wörtern der Tabelle, ohne Prozent und ohne eigene Farbe", async () => {
  const html = await render({ winkel: 90, groesse: 80 });
  expect(html).toContain("halb, rechts hell");
  expect(html).not.toContain("Prozent");
  expect(html).not.toMatch(/#[0-9a-f]{3,6}/i);
  expect(await render({ winkel: 45, groesse: 80 })).toContain("schmal, rechts hell");
  expect(await render({ winkel: 225, groesse: 80 })).toContain("fast voll, links hell");
});

test("die dunkle Hälfte ist dunkel gefüllt, nicht schraffiert", async () => {
  const html = await render({ winkel: 90, groesse: 80 });
  expect(html).toContain('class="dunkel"');
  expect(html).not.toContain("pattern");
});

test("Neumond ist ganz dunkel, Vollmond ganz hell, letztes Viertel links hell", async () => {
  expect(await render({ winkel: 0, groesse: 80 })).toContain("ganz dunkel");
  expect(await render({ winkel: 180, groesse: 80 })).toContain("ganz hell");
  expect(await render({ winkel: 270, groesse: 80 })).toContain("links hell");
});
