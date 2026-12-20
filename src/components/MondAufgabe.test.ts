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
  schattenVon,
  show,
  solution,
  template,
  wrong,
} from "./MondAufgabe.ts";
import type { Art } from "./MondAufgabe.ts";
import { GRENZE, hoeheGrad } from "./Mond.ts";

const seeds = Array.from({ length: 67 }, (_, i) => i + 1);
const props = (art: Art) => ({ art, frage: "Frage?" });

for (const art of ARTEN) {
  test(`${art}: die Lösung besteht, die falsche Antwort fällt durch, jede Aufgabe steht fest`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(generate(seed, props(art))).toEqual(task);
      expect(check(task, solution(task))).toBe(true);
      expect(check(task, wrong(task))).toBe(false);
    }
  });

  test(`${art}: der naive Löser liegt auf den meisten Aufgaben falsch`, () => {
    // Alltagsregel ohne die Seite (siehe naiv in MondAufgabe.ts)
    const falsch = seeds.filter((seed) => !check(generate(seed, props(art)), naiv(generate(seed, props(art))))).length;
    expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
  });

  test(`${art}: Rückmeldung nennt die Lösung nicht, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      const grund = reason(task, wrong(task), props(art));
      expect(grund).toBeTruthy();
      // die Rückmeldung nennt weder die Marke noch den Text der richtigen Antwort
      expect(grund).not.toContain(show(solution(task), task));
      for (const platz of template(props(art), "de").match(/\{(\w+)\}/g) ?? [])
        expect(params(task, props(art), "de")).toHaveProperty(platz.slice(1, -1));
      const m = mistakes(task, props(art));
      expect(m).toHaveLength(about.mistakes.length);
      for (const answer of m) if (answer !== undefined) expect(check(task, answer)).toBe(false);
      expect(describe(task, props(art), "de").task).toContain("Frage?");
      expect(show(solution(task), task)).not.toBe("");
    }
  });

  test(`${art}: die Lösung wechselt, sie steht nicht immer an derselben Stelle`, () => {
    const lösungen = new Set(seeds.map((seed) => String(solution(generate(seed, props(art))))));
    expect(lösungen.size).toBeGreaterThan(1);
  });
}

test("marke: alle acht Marken kommen vor, und die Nummern der Marken sind verschoben", () => {
  const lösungen = new Set(seeds.map((seed) => solution(generate(seed, props("marke")))));
  expect(lösungen).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8]));
  const nummern = new Set(seeds.map((seed) => generate(seed, props("marke")).markenNamen[0]));
  expect(nummern.size).toBeGreaterThan(3);
});

test("scheibe und tage: vier verschiedene Scheiben, die richtige ist dabei", () => {
  for (const art of ["scheibe", "tage"] as Art[])
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(task.optionen).toHaveLength(4);
      expect(new Set(task.optionen.map((o) => o.wert)).size).toBe(4);
      expect(task.optionen.some((o) => o.wert === task.richtig)).toBe(true);
    }
});

test("tage: der Wochenfehler und die Lösung sind immer verschiedene Scheiben, beide stehen zur Wahl", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("tage"));
    expect(String(task.daten["woche"])).not.toBe(task.richtig);
    expect(task.optionen.some((o) => o.wert === String(task.daten["woche"]))).toBe(true);
  }
});

test("finsternis: Sonnenfinsternis, Mondfinsternis, zu hoch und zu tief kommen vor; die Optionen sind gleich lang", () => {
  const lösungen = new Set(seeds.map((seed) => solution(generate(seed, props("finsternis")))));
  expect(lösungen).toEqual(new Set(["sonne", "mond", "hoch", "tief"]));
  for (const seed of seeds) {
    const t = generate(seed, props("finsternis"));
    const längen = t.optionen.map((o) => o.text.length);
    expect(Math.max(...längen) - Math.min(...längen)).toBeLessThanOrEqual(4);
    // nie so nah an der Grenze, dass die Zeichnung es nicht entscheidet
    expect(Math.abs(Math.abs(hoeheGrad(t.winkel, t.monate)) - GRENZE)).toBeGreaterThanOrEqual(0.3);
  }
});

test("sonnenort: genau ein Ort liegt in dem gesuchten Schatten, die Orte haben Abstand", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("sonnenort"));
    const gesucht = { partiell: "halb", total: "kern", keine: "keiner" }[t.fall] as string;
    const treffer = t.punkte.filter((p) => schattenVon(t, p.name) === gesucht);
    expect(treffer.map((p) => p.name)).toEqual([solution(t)]);
    for (const p of t.punkte) expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(58.001);
    for (const a of t.punkte)
      for (const b of t.punkte) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(24);
  }
});

test("mondort: die Zahl der Orte auf der Nachtseite stimmt mit der Zeichnung überein, und es sind mindestens zwei", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("mondort"));
    const rechts = t.punkte.filter((p) => p.x > 1).length;
    expect(rechts).toBe(solution(t));
    expect(rechts).toBeGreaterThanOrEqual(2);
  }
});
