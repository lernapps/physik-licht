import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";

// vp check kennt keine .vue-Dateien: die Komponente wird über einen berechneten Pfad geladen
const datei = "./Mondbahn" + ".vue";
const render = async (props: Record<string, unknown>) => {
  const { default: Mondbahn } = await import(/* @vite-ignore */ datei);
  return renderToString(createSSRApp(Mondbahn, props));
};

test("die Draufsicht nennt Phase und Tage und zeigt die Scheibe und die Knöpfe", async () => {
  const html = await render({
    name: "Die Mondbahn",
    ansicht: "phasen",
    winkel: 135,
    stellbar: ["winkel"],
    zeigen: ["marken", "scheibe", "angaben"],
  });
  expect(html).toContain("zunehmender Dreiviertelmond");
  expect(html).toContain("11,1 Tage nach Neumond");
  expect(html).toContain("So sieht die Erde den Mond");
  expect(html).toContain("Eine Marke weiter");
  expect(html).toContain("Mond laufen lassen");
  // Prozent nutzt die Seite nicht; Sonne, Erde, Mond und die Nummern der Marken stehen in der Zeichnung
  expect(html).not.toContain("%");
  expect(html).toMatch(/>\s*Mond\s*</);
  expect(html).toMatch(/>\s*Sonne\s*</);
  expect(html).toMatch(/>\s*8\s*</);
});

test("die Sonne kann aus einer anderen Richtung scheinen, die Marken bleiben, wo sie sind", async () => {
  const links = await render({ name: "Bahn", ansicht: "phasen", winkel: 0, zeigen: ["marken"] });
  const oben = await render({ name: "Bahn", ansicht: "phasen", winkel: 0, sonne: 270, zeigen: ["marken"] });
  expect(links).not.toBe(oben);
  expect(oben).toContain("rotate(-270)");
});

test("ohneKnopf blendet den Knopf zum Laufenlassen aus, ohne stellbar gibt es keine Regler", async () => {
  const html = await render({ name: "Bahn", ansicht: "phasen", winkel: 0, ohneKnopf: true });
  expect(html).not.toContain("Mond laufen lassen");
  expect(html).not.toContain("<input");
});

test("ohneMond lässt den Mond weg in der Zeichnung", async () => {
  const mit = await render({ name: "Bahn", ansicht: "phasen", winkel: 90 });
  const ohne = await render({ name: "Bahn", ansicht: "phasen", winkel: 90, ohneMond: true });
  expect(mit.match(/<circle/g)?.length).toBeGreaterThan(ohne.match(/<circle/g)?.length ?? 0);
});

test("die Seitenansicht nennt, ob es eine Finsternis gibt, und rechnet mit Mond.ts", async () => {
  const sonne = await render({ name: "Finsternis", ansicht: "finsternis", winkel: 0, monate: 0, zeigen: ["ergebnis"] });
  expect(sonne).toContain("Es gibt eine Sonnenfinsternis.");
  const keine = await render({ name: "Finsternis", ansicht: "finsternis", winkel: 0, monate: 3, zeigen: ["ergebnis"] });
  expect(keine).toContain("Es gibt keine Finsternis.");
  expect(keine).toContain("unter der Erdbahnebene");
  // Legende: Erdbahnebene strichpunktiert und beschriftet, der Finsternis-Streifen mit Namen
  expect(keine).toContain('class="ebene"');
  expect(keine).toContain("Erdbahnebene</text>");
  expect(keine).toContain("Finsternis-Streifen</text>");
});
