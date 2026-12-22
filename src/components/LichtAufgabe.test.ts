import { expect, test } from "vite-plus/test";
import {
  about,
  bild,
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
} from "./LichtAufgabe.ts";
import type { Answer, Art, Task } from "./LichtAufgabe.ts";
import { besteKonstante, trifft, verschieden } from "./NaivPruefung.ts";
import { GRENZ } from "./LichtTotal.ts";

const ARTEN: Art[] = [
  "spiegel-drehen",
  "spiegel-dreht",
  "ausfall",
  "spiegelkette",
  "weg-waehlen",
  "glasblock",
  "total-strahlen",
  "lichtleiter",
  "stoffvergleich",
];
const seeds = Array.from({ length: 67 }, (_, i) => i + 1);
const props = (art: Art) => ({ art });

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
    // Alltagsregel ohne die Seite (siehe `naiv` der Art)
    const falsch = seeds.filter((seed) => {
      const task = generate(seed, props(art));
      return !check(task, naiv(task));
    }).length;
    expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
  });

  test(`${art}: Rückmeldung nennt die Lösung nicht, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      const grund = reason(task, wrong(task), props(art));
      expect(grund).toBeTruthy();
      for (const platz of template(props(art), "de").match(/\{(\w+)\}/g) ?? [])
        expect(params(task, props(art), "de")).toHaveProperty(platz.slice(1, -1));
      const m = mistakes(task, props(art));
      expect(m).toHaveLength(about.mistakes.length);
      for (const answer of m) if (answer !== undefined) expect(check(task, answer)).toBe(false);
      expect(describe(task, props(art), "de").task).toContain(task.frage);
      expect(show(solution(task), task)).not.toBe("");
    }
  });

  test(`${art}: die Zeichnung zeigt vor „Prüfen“ nur, was gegeben ist, und danach den Vorgang`, () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const task = generate(seed, props(art));
      const vorher = bild(task, undefined, undefined);
      expect(vorher.teile.length).toBeGreaterThan(5);
      // Standbild nach richtiger Antwort: mindestens so viele Teile wie vorher
      expect(bild(task, solution(task), Infinity).teile.length).toBeGreaterThanOrEqual(vorher.teile.length);
    }
  });
}

test("spiegel-drehen: der Strahl des Lernenden bestimmt die Prüfung, auch knapp daneben", () => {
  const task = generate(3, props("spiegel-drehen"));
  const d = solution(task) as number;
  expect(check(task, d)).toBe(true);
  expect([d - 1, d + 1].some((l) => check(task, l))).toBe(true);
  expect(check(task, d + 4)).toBe(false);
  expect(check(task, d - 4)).toBe(false);
  // der Strahl dreht sich doppelt so weit wie der Spiegel
  const vorher = 2 * Number(task.daten["lot0"]) - Number(task.daten["lampe"]);
  expect(Number(task.daten["ziel"]) - vorher).toBe(2 * d);
  expect(reason(task, naiv(task), props("spiegel-drehen"))).toContain("Merke");
});

test("spiegel-dreht: der Strahl dreht sich doppelt so weit wie der Spiegel", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("spiegel-dreht"));
    const [, , alt] = naivAlle(task) as number[];
    expect(Number(solution(task)) - (alt as number)).toBe((2 * Number(task.daten["drehung"])) / 10);
  }
});

test("ausfall: alle drei Fälle kommen vor, die Zahl im Bild ist nie die Lösung, die Frage nennt keine Begriffe", () => {
  const fälle = new Set(seeds.map((s) => generate(s, props("ausfall")).fall));
  expect(fälle).toEqual(new Set(["flaeche", "flaecheAus", "halb"]));
  for (const seed of seeds) {
    const task = generate(seed, props("ausfall"));
    expect(task.daten["gegeben"]).not.toBe(task.richtig);
    expect(task.frage).not.toContain("Lot");
    expect(check(task, Number(task.richtig) + 1)).toBe(true);
    expect(check(task, Number(task.richtig) + 2)).toBe(false);
  }
});

test("weg-waehlen: jede Art des Wegs (zum Lot / vom Lot an zwei Grenzen) ist etwa gleich oft richtig", () => {
  const zahl = new Map<string, number>();
  for (const s of seeds) {
    const f = generate(s, props("weg-waehlen")).fall;
    zahl.set(f, (zahl.get(f) ?? 0) + 1);
  }
  expect([...zahl.keys()].sort()).toEqual(["vom-vom", "vom-zum", "zum-vom", "zum-zum"]);
  for (const n of zahl.values()) expect(n / seeds.length).toBeLessThanOrEqual(0.3);
});

test("lichtleiter: ein Strahl bleibt, wenn 90° minus Winkel zur Achse größer als der Grenzwinkel ist", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("lichtleiter"));
    const g = GRENZ[task.daten["stoff"] as "glas" | "wasser"];
    const drin = [0, 1, 2, 3]
      .filter((i) => 90 - Number(task.daten[`w${i}`]) > g)
      .map((i) => "ABCD"[i])
      .join(",");
    expect(solution(task)).toBe(drin);
    expect(drin.length).toBeGreaterThan(0);
    expect(drin.split(",").length).toBeLessThan(4);
  }
});

test("stoffvergleich: mindestens vier Antworten, keine bei mehr als 30 % der Aufgaben", () => {
  const aufgaben = seeds.map((s) => generate(s, props("stoffvergleich")));
  const zahl = new Map<string, number>();
  for (const t of aufgaben) zahl.set(String(t.richtig), (zahl.get(String(t.richtig)) ?? 0) + 1);
  expect(zahl.size).toBeGreaterThanOrEqual(4);
  expect(Math.max(...zahl.values()) / aufgaben.length).toBeLessThanOrEqual(0.3);
});

test("spiegelkette: die Marke ist 6 plus die doppelte Drehung des zweiten Spiegels durch 10", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("spiegelkette"));
    expect(task.richtig).toBe(6 + (2 * Number(task.daten["drehung"])) / 10);
  }
});

// Runde 2: mehrere naive Löser, keine feste Antwort und nicht „die größte Zahl“, genug verschiedene Aufgaben
const groessteZahl = (t: Task): Answer | undefined => {
  if (t.eingabe === "wahl" || t.eingabe === "mehrfach") return t.optionen[t.optionen.length - 1]?.wert;
  // bei „ausfall“ steht im Bild nur die eingezeichnete Zahl; der Einfallswinkel `e` ist verdeckt
  if (t.art === "ausfall") return Number(t.daten["gegeben"]);
  const zahlen = Object.values(t.daten).filter((x): x is number => typeof x === "number");
  return Math.max(...zahlen);
};
for (const art of ARTEN) {
  const aufgaben = seeds.map((seed) => generate(seed, props(art)));
  test(`${art}: jeder naive Löser liegt bei mindestens 70 % falsch`, () => {
    const anzahl = naivAlle(aufgaben[0]!).length;
    expect(anzahl).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < anzahl; i++)
      expect(
        trifft(aufgaben, check, (t) => naivAlle(t)[i]),
        `Löser ${i}`,
      ).toBeLessThanOrEqual(0.3);
  });
  test(`${art}: keine feste Antwort und nicht die größte Zahl oder letzte Option trifft mehr als 30 %`, () => {
    expect(besteKonstante(aufgaben, check, solution)).toBeLessThanOrEqual(0.3);
    expect(trifft(aufgaben, check, groessteZahl)).toBeLessThanOrEqual(0.3);
  });
  test(`${art}: 67 verschiedene Aufgaben`, () => {
    expect(verschieden(aufgaben, (t) => t.daten)).toBe(67);
  });
}

test("zwei Aufgaben auf einer Seite: eigene Gruppe der Auswahl und eigene ids", async () => {
  const { createSSRApp, h } = await import("vue");
  const { renderToString } = await import("vue/server-renderer");
  const datei = "./LichtAufgabe" + ".vue";
  const { default: LichtAufgabe } = await import(/* @vite-ignore */ datei);
  const html = await renderToString(
    createSSRApp({
      render: () => [
        h(LichtAufgabe, { art: "weg-waehlen", seed: 1, checked: false }),
        h(LichtAufgabe, { art: "glasblock", seed: 1, checked: false }),
        h(LichtAufgabe, { art: "spiegel-dreht", seed: 1, checked: false }),
        h(LichtAufgabe, { art: "spiegelkette", seed: 1, checked: false }),
      ],
    }),
  );
  const namen = [...html.matchAll(/type="radio" name="([^"]+)"/g)].map((m) => m[1]);
  expect(namen.length).toBe(8);
  expect(new Set(namen).size).toBe(2);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size).toBe(ids.length);
  expect(html).toContain('class="nur-vorlesen"');
});
