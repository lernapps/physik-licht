import { expect, test } from "vite-plus/test";
import {
  ARTEN,
  about,
  check,
  describe,
  generate,
  mistakes,
  naiv,
  naivAlle,
  params,
  reason,
  show,
  solution,
  template,
  wrong,
} from "./FarbAufgabe.ts";
import type { Answer, Art, Task } from "./FarbAufgabe.ts";
import { farbname, kette, norm, prismaSzene, schnitt } from "./Farbe.ts";
import { SEEDS, besteKonstante, trifft, verschieden } from "./NaivPruefung.ts";

const seeds = SEEDS;
const props = (art: Art) => ({ art, frage: "Frage?" });
const alle = (art: Art): Task[] => seeds.map((seed) => generate(seed, props(art)));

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
      expect(werte).toHaveLength(4);
    }
  });

  test(`${art}: die richtige Antwort steht an wechselnden Plätzen, die Optionen sind ähnlich lang`, () => {
    const plaetze = new Set<number>();
    for (const task of alle(art)) {
      plaetze.add(task.optionen.findIndex((o) => o.wert === task.richtig));
      const laengen = task.optionen.map((o) => o.text.length);
      expect(Math.max(...laengen) - Math.min(...laengen)).toBeLessThanOrEqual(art === "anteil" ? 8 : 7);
    }
    expect(plaetze.size).toBe(4);
  });

  test(`${art}: Rückmeldung nennt die Lösung nicht, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const task of alle(art)) {
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      for (const o of task.optionen) {
        if (o.wert === task.richtig) continue;
        const grund = reason(task, o.wert, props(art))!;
        expect(grund).toBeTruthy();
        const loesung = show(task.richtig, task).toLowerCase();
        expect(grund.toLowerCase()).not.toContain(loesung);
        if (
          !["anteil", "prisma", "spektrumfilter"].includes(art) &&
          !(art === "spektrumkoerper" && task.daten["form"] === "V")
        )
          expect(grund.toLowerCase()).not.toMatch(new RegExp(`\\b${task.richtig.toLowerCase()}\\b`));
      }
      for (const platz of template(props(art), "de").match(/\{(\w+)\}/g) ?? [])
        expect(params(task, props(art), "de")).toHaveProperty(platz.slice(1, -1));
      const m = mistakes(task, props(art));
      expect(m).toHaveLength(about.mistakes.length);
      for (const answer of m) if (answer !== undefined) expect(check(task, answer)).toBe(false);
      expect(describe(task, props(art), "de").task).toContain("Frage?");
      expect(show(solution(task), task)).not.toBe("");
    }
  });

  // Runde 2: mehrere naive Löser, keine konstante Antwort, nicht „die letzte Option“, genug verschiedene Aufgaben
  test(`${art}: jeder naive Löser liegt bei mindestens 70 % falsch`, () => {
    const aufgaben = alle(art);
    const anzahl = Math.max(...aufgaben.map((t) => naivAlle(t).length));
    for (let i = 0; i < anzahl; i++)
      expect(
        trifft(aufgaben, check, (t) => naivAlle(t)[i]),
        `Löser ${i}`,
      ).toBeLessThanOrEqual(0.3);
  });

  test(`${art}: keine feste Antwort und nicht die letzte Option trifft mehr als 30 %`, () => {
    const aufgaben = alle(art);
    expect(besteKonstante(aufgaben, check, solution)).toBeLessThanOrEqual(0.3);
    expect(trifft(aufgaben, check, (t): Answer => t.optionen[t.optionen.length - 1]!.wert)).toBeLessThanOrEqual(0.3);
    // mindestens vier Antworten kommen als Lösung vor
    expect(new Set(aufgaben.map(solution)).size).toBeGreaterThanOrEqual(4);
  });
}

// Wie viele verschiedene Aufgaben (Zeichnung und gefragter Satz, ohne die Reihenfolge der Optionen) die Seeds 1–67
// ergeben. Wo das Modell weniger hergibt, steht die Zahl hier mit Grund.
const sicht = (t: Task) => [t.szene, t.spitzeNach, t.zusatz];
const POOL: Record<Art, number> = {
  // Fälle mit Farben, die man ohne die Tabelle falsch zerlegt (gelb), sind wenige; sonst trifft das Wortgefühl zu oft
  anteil: 26,
  // 13 Lichter mal 7 Körper; mehr Fälle lassen die Grenzen für die Alltagsantworten nicht zu (Körperfarbe, Lichtfarbe)
  koerper: 48,
  kette: 67,
  // vier Lampen mit mindestens zwei Anteilen mal vier Lagen des Prismas; die ungedrehte Lage „Spitze oben“ ist selten
  prisma: 8,
  // nur Fälle, die Regenbogen und gezeichnete Lage nicht lösen, und jede Stelle höchstens bei 28 %: das Modell hat drei
  // Stellen, davon ist die Mitte immer grün
  spektrumfilter: 20,
  spektrumkoerper: 34,
};
for (const art of ARTEN)
  test(`${art}: ${POOL[art]} verschiedene Aufgaben auf den Seeds 1–67`, () => {
    expect(verschieden(alle(art), sicht)).toBe(POOL[art]);
  });

test("vor „Prüfen“ nennt die Zeichnung nur Farben: jede Aufgabe außer der Karte rückwärts zeigt Namen", () => {
  for (const art of ARTEN)
    for (const t of alle(art)) expect(t.namen).toBe(!(art === "spektrumkoerper" && t.daten["form"] === "R"));
});

test("koerper: die Rechnung gibt dieselbe Antwort wie die Anzeige; Scheinwerfer mit Filter kommen vor", () => {
  const aufgaben = alle("koerper");
  for (const t of aufgaben) expect(t.richtig).toBe(farbname(kette(t.szene).ende));
  expect(aufgaben.some((t) => t.szene.filter.length === 1)).toBe(true);
  const dunkel = aufgaben.filter((t) => t.richtig === "dunkel").length;
  expect(dunkel).toBeGreaterThan(5);
});

test("kette: Filter färben nicht, die Lösung ist, was durch alle Filter kommt", () => {
  for (const t of alle("kette")) {
    expect(t.richtig).toBe(farbname(kette(t.szene).ende));
    expect(t.szene.filter.length).toBeGreaterThanOrEqual(2);
  }
});

test("anteil: alle vier Vorgänge kommen vor, und die Antwort folgt aus Lampe und Ding", () => {
  const vorkommen = new Set(alle("anteil").flatMap((t) => t.richtig.split("|")));
  expect(vorkommen).toEqual(new Set(["Transmission", "Absorption", "Emission", "Reflexion"]));
  for (const t of alle("anteil")) {
    const d = t.daten;
    const lampe = norm(String(d["lampe"]));
    const x = String(d["x"]);
    const teile = t.richtig.split("|");
    String(d["paar"])
      .split("")
      .forEach((a, i) => {
        const v = teile[i];
        if (v === "Emission") expect(x.includes(a) && !lampe.includes(a)).toBe(true);
        if (v === "Transmission") expect(d["ding"] === "F" && x.includes(a) && lampe.includes(a)).toBe(true);
        if (v === "Reflexion") expect(d["ding"] === "K" && x.includes(a) && lampe.includes(a)).toBe(true);
        if (v === "Absorption") expect(lampe.includes(a) && !x.includes(a)).toBe(true);
      });
  }
});

test("prisma: die Lösung folgt aus der Rechnung des Prismas in der Lage nach dem Drehen", () => {
  for (const t of alle("prisma")) {
    const sz = prismaSzene(t.spitzeNach ?? t.szene.spitze);
    const oben = t.richtig.split("-")[0];
    const lampe = t.szene.lampe;
    const erste = (["oben", "Mitte", "unten"] as const).map((s) => sz.anteilAn[s]).find((a) => lampe.includes(a));
    expect(oben).toBe(erste);
  }
});

test("prisma und Filter: die Zeichnung zeigt die Lage, nach der die Aufgabe fragt; meist liegt die Spitze unten", () => {
  for (const art of ["prisma", "spektrumfilter"] as Art[]) {
    const aufgaben = alle(art);
    for (const t of aufgaben) {
      expect(t.spitzeNach).toBeUndefined();
      expect(t.zusatz).not.toContain("gedreht");
    }
    expect(aufgaben.filter((t) => t.szene.spitze === "unten").length / seeds.length).toBeGreaterThan(0.6);
  }
});

test("spektrumfilter: Licht kommt an den Stellen an, deren Anteil Lampe und Filter haben", () => {
  for (const t of alle("spektrumfilter")) {
    const sz = prismaSzene(t.spitzeNach ?? t.szene.spitze);
    const an = schnitt(t.szene.lampe, t.szene.filter[0]!);
    const stellen = (["oben", "Mitte", "unten"] as const).filter((s) => an.includes(sz.anteilAn[s]));
    expect(t.richtig).toBe(stellen.join("+") || "keine");
  }
});

test("spektrumkoerper: rückwärts ist die Karte so gefärbt wie ihre hellen Flecken, vorwärts hell, was Lampe und Karte teilen", () => {
  const aufgaben = alle("spektrumkoerper");
  expect(new Set(aufgaben.map((t) => t.daten["form"]))).toEqual(new Set(["R", "V"]));
  for (const t of aufgaben) {
    if (t.daten["form"] === "R") expect(t.richtig).toBe(farbname(t.szene.koerper!));
    else {
      const sz = prismaSzene(t.szene.spitze);
      const an = schnitt(t.szene.lampe, t.szene.koerper!);
      expect(t.richtig).toBe(
        (["oben", "Mitte", "unten"] as const).filter((s) => an.includes(sz.anteilAn[s])).join("+") || "keine",
      );
    }
  }
});

test("Malkasten: Gelb und Blau ergeben „Grün“ nur als falsche Option, und die Rückmeldung nennt den Fehler", () => {
  const mal = alle("kette").filter((t) => ["RG+B", "B+RG"].includes(String(t.daten["filter"])));
  // Malkasten-Denken soll hier oft falsch liegen: Gelb und Blau kommt vor
  expect(mal.length).toBeGreaterThan(0);
  for (const t of mal) {
    expect(t.optionen.some((o) => o.wert === "grün")).toBe(true);
    expect(t.richtig).toBe("dunkel");
    expect(reason(t, "grün", props("kette"))).toContain("Malfarben");
  }
});

test("naive Antwort und richtige Antwort fallen bei gedrehtem Prisma auseinander", () => {
  for (const art of ["prisma", "spektrumfilter", "spektrumkoerper"] as Art[])
    for (const t of alle(art))
      if (t.fall === "gedreht" && !["keine", "Mitte", "oben+unten"].includes(t.richtig))
        expect(naiv(t)).not.toBe(t.richtig);
});
