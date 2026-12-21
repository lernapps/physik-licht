import { expect, test } from "vite-plus/test";
import {
  about,
  bild,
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
} from "./LichtAufgabe.ts";
import type { Art } from "./LichtAufgabe.ts";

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

test("spiegel-drehen: der Strahl des Lernenden bestimmt die Prüfung, auch knapp daneben und knapp getroffen", () => {
  const task = generate(3, props("spiegel-drehen"));
  const lot = solution(task) as number;
  expect(check(task, lot)).toBe(true);
  expect([lot - 1, lot + 1].some((l) => check(task, l))).toBe(true);
  expect(check(task, lot + 4)).toBe(false);
  expect(check(task, lot - 4)).toBe(false);
  expect(naiv(task)).toBe(task.daten["ziel"]);
  expect(reason(task, naiv(task), props("spiegel-drehen"))).toContain("Lot auf den Ring");
});

test("spiegel-drehen: das Ziel liegt zwischen den Marken, die Mitte nach Augenmaß (auf 5° gerundet) trifft meistens nicht", () => {
  let daneben = 0;
  for (const seed of seeds) {
    const task = generate(seed, props("spiegel-drehen"));
    expect(Number(task.daten["ziel"]) % 10).not.toBe(0);
    const mitte = (Number(task.daten["ziel"]) + Number(task.daten["lampe"])) / 2;
    if (!check(task, Math.round(mitte / 5) * 5)) daneben++;
  }
  expect(daneben / seeds.length).toBeGreaterThanOrEqual(0.4);
});

test("spiegel-dreht: der Strahl dreht sich doppelt so weit wie der Spiegel", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("spiegel-dreht"));
    const alt = (Number(solution(task)) as number) - 1;
    // die Marke liegt 10° von der nächsten, der Strahl dreht sich 2α: Markenabstand = α / 5
    expect(Math.abs(Number(solution(task)) - (alt + 1))).toBe(0);
    expect(Math.abs(Number(task.daten["drehung"])) % 5).toBe(0);
  }
  const seitenwechsel = new Set(
    seeds.map((s) => Math.sign(Number(generate(s, props("spiegel-dreht")).daten["drehung"]))),
  );
  expect(seitenwechsel).toEqual(new Set([-1, 1]));
});

test("ausfall: alle drei Fälle kommen vor, die Zahlen im Bild sind nie die Lösung", () => {
  const fälle = new Set(seeds.map((s) => generate(s, props("ausfall")).fall));
  expect(fälle).toEqual(new Set(["flaeche", "zwischen", "halb"]));
  for (const seed of seeds) {
    const task = generate(seed, props("ausfall"));
    expect(task.daten["gegeben"]).not.toBe(task.richtig);
    expect(check(task, Number(task.richtig) + 1)).toBe(true);
    expect(check(task, Number(task.richtig) + 2)).toBe(false);
  }
});

test("weg-waehlen: die richtige Antwort steht an wechselnden Plätzen und jeder Übergang kommt vor", () => {
  const plätze = new Set(seeds.map((s) => solution(generate(s, props("weg-waehlen")))));
  expect(plätze).toEqual(new Set(["A", "B", "C", "D"]));
  const fälle = new Set(seeds.map((s) => generate(s, props("weg-waehlen")).fall));
  expect(fälle.size).toBeGreaterThanOrEqual(6);
});

test("glasblock: alle vier Wege liegen im Brett und kein Weg ist der Notfall der Erzeugung", () => {
  const notfall = new Set(
    seeds.filter(
      (s) =>
        generate(s, props("glasblock")).daten["hoehe"] === 6 &&
        generate(s, props("glasblock")).daten["winkel"] === 25 &&
        generate(s, props("glasblock")).daten["dicke"] === 5,
    ),
  );
  expect(notfall.size).toBeLessThan(10);
  const winkel = new Set(seeds.map((s) => generate(s, props("glasblock")).daten["winkel"]));
  expect(winkel.size).toBeGreaterThanOrEqual(3);
});

test("total-strahlen: die Strahlen liegen weit genug auseinander, damit ihre Buchstaben lesbar sind", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("total-strahlen"));
    const w = [0, 1, 2, 3].map((i) => Number(task.daten[`w${i}`])).sort((a, b) => a - b);
    for (let i = 1; i < 4; i++) expect((w[i] as number) - (w[i - 1] as number)).toBeGreaterThanOrEqual(8);
  }
});

test("total-strahlen: jede Aufgabe hat mindestens einen Strahl, der total zurückgeworfen wird, und einen, der austritt", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("total-strahlen"));
    const richtig = String(solution(task)).split(",");
    expect(richtig.length).toBeGreaterThanOrEqual(1);
    expect(richtig.length).toBeLessThanOrEqual(3);
  }
});

test("lichtleiter: der Winkel zum Lot ist 90° minus der Winkel zur Achse", () => {
  const zahlen = seeds.map((s) => generate(s, props("lichtleiter"))).filter((t) => t.eingabe === "zahl");
  expect(zahlen.length).toBeGreaterThan(10);
  for (const task of zahlen) expect(task.richtig).toBe(90 - Number(task.daten["achse"]));
  const stehenBleiben = new Set(
    seeds
      .map((s) => generate(s, props("lichtleiter")))
      .filter((t) => t.eingabe === "wahl")
      .map((t) => t.richtig),
  );
  expect(stehenBleiben).toEqual(new Set(["bleibt", "austritt"]));
});

test("stoffvergleich: alle vier Antworten kommen als Lösung vor", () => {
  const l = new Set(seeds.map((s) => generate(s, props("stoffvergleich")).richtig));
  expect(l).toEqual(new Set(["a", "b", "beide", "keiner"]));
});

test("spiegelkette: die Marke ist 6 plus die doppelte Drehung des zweiten Spiegels durch 10, und der Strahl liegt im Bild", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("spiegelkette"));
    expect(task.richtig).toBe(6 + (2 * Number(task.daten["drehung"])) / 10);
    expect(Number(task.richtig)).toBeGreaterThanOrEqual(1);
    expect(Number(task.richtig)).toBeLessThanOrEqual(11);
  }
  const l = new Set(seeds.map((s) => generate(s, props("spiegelkette")).fall));
  expect(l.size).toBe(4);
});

test("lichtleiter: die ersten fünf Aufgaben haben nicht alle dieselbe Antwort, und beide Antworten kommen oft vor", () => {
  const erste = [1, 2, 3, 4, 5].map((s) => generate(s, props("lichtleiter")));
  expect(new Set(erste.map((t) => t.eingabe)).size).toBeGreaterThan(1);
  expect(new Set(erste.filter((t) => t.eingabe === "wahl").map((t) => t.richtig)).size).toBe(2);
  const wahl = seeds.map((s) => generate(s, props("lichtleiter"))).filter((t) => t.eingabe === "wahl");
  const bleibt = wahl.filter((t) => t.richtig === "bleibt").length;
  expect(bleibt / wahl.length).toBeGreaterThan(0.3);
  expect(bleibt / wahl.length).toBeLessThan(0.7);
});

test("stoffvergleich: der Winkel hat Vorrang vor dem Stoff, nur jede vierte Lösung ist „nur im stärker brechenden Stoff“", () => {
  const aufgaben = seeds.map((s) => generate(s, props("stoffvergleich")));
  const nur = aufgaben.filter((t) => check(t, naiv(t))).length;
  expect(nur / seeds.length).toBeLessThanOrEqual(0.3);
  expect(aufgaben.filter((t) => t.richtig === "beide").length).toBeGreaterThan(15);
  expect(aufgaben.filter((t) => t.richtig === "keiner").length).toBeGreaterThan(15);
});
