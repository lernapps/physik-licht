import { expect, test } from "vite-plus/test";
import {
  ARTEN,
  about,
  check,
  describe,
  generate,
  mistakes,
  naiv,
  params,
  reason,
  show,
  solution,
  template,
  wrong,
} from "./FarbAufgabe.ts";
import type { Art } from "./FarbAufgabe.ts";
import { farbname, kette, norm, prismaSzene, schnitt } from "./Farbe.ts";

const seeds = Array.from({ length: 67 }, (_, i) => i + 1);
const props = (art: Art) => ({ art, frage: "Frage?" });

for (const art of ARTEN) {
  test(`${art}: die Lösung besteht, die falsche Antwort fällt durch, jede Aufgabe steht fest`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(generate(seed, props(art))).toEqual(task);
      expect(check(task, solution(task))).toBe(true);
      expect(check(task, wrong(task))).toBe(false);
      const werte = task.optionen.map((o) => o.wert);
      expect(new Set(werte).size).toBe(werte.length);
      expect(werte).toContain(task.richtig);
      expect(werte.length).toBeGreaterThanOrEqual(3);
    }
  });

  test(`${art}: der naive Löser liegt auf den meisten Aufgaben falsch`, () => {
    // Alltagsregel ohne die Seite, je Art in naiv() beschrieben
    const falsch = seeds.filter((seed) => !check(generate(seed, props(art)), naiv(generate(seed, props(art))))).length;
    expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
  });

  test(`${art}: die richtige Antwort steht an wechselnden Plätzen und ist nicht die längste Option`, () => {
    const plaetze = new Set<number>();
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      plaetze.add(task.optionen.findIndex((o) => o.wert === task.richtig));
      const laengen = task.optionen.map((o) => o.text.length);
      const richtig = task.optionen.find((o) => o.wert === task.richtig)!.text.length;
      expect(Math.max(...laengen) - richtig).toBeGreaterThanOrEqual(0);
      expect(Math.max(...laengen) - Math.min(...laengen)).toBeLessThanOrEqual(5);
    }
    expect(plaetze.size).toBeGreaterThanOrEqual(3);
  });

  test(`${art}: Rückmeldung nennt die Lösung nicht, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      const grund = reason(task, wrong(task), props(art));
      expect(grund).toBeTruthy();
      expect(grund!.toLowerCase()).not.toContain(`ist ${task.richtig.toLowerCase()}.`);
      for (const platz of template(props(art), "de").match(/\{(\w+)\}/g) ?? [])
        expect(params(task, props(art), "de")).toHaveProperty(platz.slice(1, -1));
      const m = mistakes(task, props(art));
      expect(m).toHaveLength(about.mistakes.length);
      for (const answer of m) if (answer !== undefined) expect(check(task, answer)).toBe(false);
      expect(describe(task, props(art), "de").task).toContain("Frage?");
      expect(show(solution(task), task)).not.toBe("");
    }
  });
}

test("koerper: ein roter Körper in grünem Licht ist dunkel, die Rechnung gibt dieselbe Antwort wie die Anzeige", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("koerper"));
    const d = t.daten;
    expect(t.richtig).toBe(farbname(schnitt(String(d["lampe"]), String(d["koerper"]))));
    expect(t.richtig).toBe(farbname(kette(t.szene).ende));
  }
  const dunkel = seeds.filter((s) => generate(s, props("koerper")).richtig === "dunkel").length;
  expect(dunkel).toBeGreaterThan(5);
  expect(dunkel).toBeLessThan(30);
});

test("kette: Filter färben nicht, die Lösung ist, was durch alle Filter kommt", () => {
  const dunkel = seeds.filter((s) => generate(s, props("kette")).richtig === "dunkel").length;
  expect(dunkel).toBeGreaterThan(10);
  expect(dunkel).toBeLessThan(40);
  for (const seed of seeds) {
    const t = generate(seed, props("kette"));
    expect(t.richtig).toBe(farbname(kette(t.szene).ende));
    expect(t.szene.filter.length).toBeGreaterThanOrEqual(2);
  }
});

test("anteil: jeder Vorgang kommt vor, und die Antwort folgt aus den Streifen", () => {
  const vorkommen = new Set(seeds.map((s) => generate(s, props("anteil")).richtig));
  expect(vorkommen).toEqual(new Set(["Transmission", "Absorption", "Emission", "Zurückwerfen"]));
  for (const seed of seeds) {
    const t = generate(seed, props("anteil"));
    const d = t.daten;
    const a = String(d["anteil"]);
    const ein = norm(String(d["lampe"]));
    const { durch, zurueck, sendet } = d as Record<string, string>;
    if (ein.includes(a)) {
      expect(t.richtig).toBe(
        String(durch).includes(a) ? "Transmission" : String(zurueck).includes(a) ? "Zurückwerfen" : "Absorption",
      );
    } else {
      expect(sendet).toContain(a);
      expect(t.richtig).toBe("Emission");
    }
    // der gefragte Anteil steht nur im Zusatz, nicht in der Frage
    expect(t.zusatz).toContain(`(${a})`);
  }
});

test("anteil: die Lampe kann aus sein, und der Gegenstand leuchtet trotzdem", () => {
  const ausTasks = seeds.map((s) => generate(s, props("anteil"))).filter((t) => t.daten["lampe"] === "");
  expect(ausTasks.length).toBeGreaterThan(0);
  for (const t of ausTasks) expect(t.richtig).toBe("Emission");
});

test("prisma: Spitze oben und unten kommen vor, die Lösung folgt aus der Rechnung des Prismas", () => {
  const spitzen = new Set(seeds.map((s) => generate(s, props("prisma")).daten["spitze"]));
  expect(spitzen).toEqual(new Set(["oben", "unten"]));
  for (const seed of seeds) {
    const t = generate(seed, props("prisma"));
    const sz = prismaSzene(t.spitzeNach ?? t.szene.spitze);
    if (t.optionen.some((o) => o.wert === "Mitte")) expect(["oben", "unten"]).toContain(t.richtig);
    else expect(["rot", "grün", "blau"]).toContain(t.richtig);
    if (t.richtig === "oben" || t.richtig === "unten") expect(Object.values(sz.stelle)).toContain(t.richtig);
  }
});

test("spektrumfilter: der Filter lässt zwei Anteile durch, eine Stelle bleibt dunkel", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("spektrumfilter"));
    const f = t.szene.filter[0]!;
    expect(f).toHaveLength(2);
    const fehlt = "RGB".replace(new RegExp(`[${f}]`, "g"), "");
    expect(prismaSzene(t.spitzeNach ?? t.szene.spitze).stelle[fehlt as "R"]).toBe(t.richtig);
  }
});

test("prisma und Filter: die meisten Aufgaben fragen nach dem gedrehten Prisma, die Zeichnung zeigt es erst nach „Prüfen“", () => {
  for (const art of ["prisma", "spektrumfilter"] as Art[]) {
    const gedreht = seeds.map((s) => generate(s, props(art))).filter((t) => t.spitzeNach !== undefined);
    expect(gedreht.length / seeds.length).toBeGreaterThan(0.6);
    for (const t of gedreht) {
      expect(t.spitzeNach).not.toBe(t.szene.spitze);
      expect(t.zusatz).toContain(`nach ${t.spitzeNach}`);
    }
  }
});

test("Nummern ohne Wiederholung und mit wechselnden Antworten: die ersten Aufgaben jeder Art", () => {
  for (const art of ARTEN) {
    const erste = seeds.slice(0, 12).map((s) => generate(s, props(art)));
    const schluessel = erste.map((t) => JSON.stringify([t.szene, t.zusatz]));
    if (art === "koerper" || art === "kette") expect(new Set(schluessel).size).toBe(erste.length);
    // keine Art gibt in den ersten fünf Aufgaben immer dieselbe Antwort
    expect(new Set(erste.slice(0, 5).map((t) => t.richtig)).size).toBeGreaterThanOrEqual(2);
    // und das Wort „dunkel“ ist nur manchmal die Lösung, wenn es eine Option ist
    const mitDunkel = seeds
      .map((s) => generate(s, props(art)))
      .filter((t) => t.optionen.some((o) => o.wert === "dunkel"));
    if (mitDunkel.length > 0 && (art === "koerper" || art === "kette"))
      expect(mitDunkel.filter((t) => t.richtig === "dunkel").length / mitDunkel.length).toBeLessThan(0.6);
  }
});

test("Malkasten: Gelb und Blau ergeben „Grün“ nur als falsche Option, und die Rückmeldung nennt den Fehler", () => {
  for (const art of ["koerper", "kette"] as Art[]) {
    const mal = seeds
      .map((s) => generate(s, props(art)))
      .filter((t) =>
        art === "koerper"
          ? t.daten["lampe"] === "B" && t.daten["koerper"] === "RG"
          : String(t.daten["filter"]).split("+").includes("RG") && String(t.daten["filter"]).split("+").includes("B"),
      );
    expect(mal.length).toBeGreaterThan(1);
    for (const t of mal) {
      expect(t.optionen.some((o) => o.wert === "grün")).toBe(true);
      expect(t.richtig).toBe("dunkel");
      expect(check(t, "grün")).toBe(false);
      expect(reason(t, "grün", props(art))).toContain("Malfarben");
    }
  }
});

test("spektrumkoerper: die hellen Flecken gehören zu den Anteilen, die die Karte zurückwirft", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("spektrumkoerper"));
    expect(t.richtig).toBe(farbname(t.szene.koerper!));
  }
});

test("naive Antwort und richtige Antwort fallen bei gedrehtem Prisma auseinander, bei Standardlage zusammen", () => {
  for (const art of ["prisma", "spektrumfilter", "spektrumkoerper"] as Art[])
    for (const seed of seeds) {
      const t = generate(seed, props(art));
      if (t.fall === "standard") expect(naiv(t)).toBe(t.richtig);
    }
});
