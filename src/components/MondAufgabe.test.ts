import { expect, test } from "vite-plus/test";
import {
  ARTEN,
  about,
  aufNachtseite,
  check,
  describe,
  generate,
  MOND_ERDE_R,
  mistakes,
  naiv,
  naivAlle,
  params,
  reason,
  richtungText,
  show,
  solution,
  template,
  wahlVon,
  wrong,
} from "./MondAufgabe.ts";
import type { Answer, Art, Task } from "./MondAufgabe.ts";
import { GRENZE, HALB_R, KERN_R, bahnPunkt } from "./Mond.ts";
import { SEEDS, besteKonstante, trifft, verschieden } from "./NaivPruefung.ts";

const seeds = SEEDS;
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

  test(`${art}: Rückmeldung nennt die Lösung nicht, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      for (const falsch of [wrong(task), ...naivAlle(task)]) {
        if (check(task, falsch)) continue;
        const grund = reason(task, falsch, props(art));
        expect(grund).toBeTruthy();
        expect(grund).not.toContain(show(solution(task), task));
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

  // Runde 2: mehrere naive Löser, keine konstante Antwort, nicht „die größte Zahl“, genug verschiedene Aufgaben
  const aufgaben = seeds.map((seed) => generate(seed, props(art)));
  test(`${art}: jeder naive Löser liegt bei mindestens 70 % falsch`, () => {
    expect(naiv(aufgaben[0]!)).toEqual(naivAlle(aufgaben[0]!)[0]);
    const anzahl = naivAlle(aufgaben[0]!).length;
    for (let i = 0; i < anzahl; i++)
      expect(
        trifft(aufgaben, check, (t) => naivAlle(t)[i]),
        `Löser ${i}`,
      ).toBeLessThanOrEqual(0.3);
  });
  test(`${art}: keine feste Antwort und nicht die größte Zahl oder letzte Option trifft mehr als 30 %`, () => {
    expect(besteKonstante(aufgaben, check, solution)).toBeLessThanOrEqual(0.3);
    const letzte = (t: Task): Answer =>
      t.eingabe === "marke"
        ? 8
        : t.eingabe === "zahl"
          ? 4
          : t.eingabe === "je"
            ? t.stellungen.map(() => "K").join("-")
            : t.eingabe === "mehrfach"
              ? "keine"
              : (t.optionen[t.optionen.length - 1]?.wert ?? "0");
    expect(trifft(aufgaben, check, letzte)).toBeLessThanOrEqual(0.3);
    // die größte Gradzahl in der Zeichnung (finsternis): wer die Stellung mit der größten Höhe als einzige Finsternis nimmt
    if (art === "finsternis") {
      const groesste = (t: Task): Answer => {
        const max = Math.max(...t.stellungen.map((s) => Math.abs(s.hoehe)));
        return t.stellungen.map((s) => (Math.abs(s.hoehe) === max ? (s.lage === "neu" ? "S" : "M") : "K")).join("-");
      };
      expect(trifft(aufgaben, check, groesste)).toBeLessThanOrEqual(0.3);
    }
  });
  test(`${art}: genug verschiedene Aufgaben`, () => {
    const n = verschieden(aufgaben, (t) => [t.winkel, t.sonne, t.stellungen, t.schatten, t.danach, t.punkte, t.daten]);
    // marke und scheibe: acht Phasen mal acht Richtungen der Sonne, mehr gibt es nicht
    expect(n).toBe(art === "marke" || art === "scheibe" ? 64 : 67);
  });
}

test("marke und scheibe: alle acht Antworten kommen vor, jede höchstens 13-mal; Marke 1 liegt immer links", () => {
  for (const art of ["marke", "scheibe"] as Art[]) {
    const lösungen = seeds.map((seed) => String(solution(generate(seed, props(art)))));
    expect(new Set(lösungen).size).toBe(8);
    for (const l of new Set(lösungen)) expect(lösungen.filter((x) => x === l).length).toBeLessThanOrEqual(13);
  }
  // Sonne links, Neumond: Marke 1; Sonne oben (270°), Neumond: Marke 7
  const sonneLinks = seeds.map((s) => generate(s, props("marke"))).find((t) => t.sonne === 0 && t.winkel === 0);
  expect(sonneLinks?.richtig).toBe(1);
  const sonneOben = seeds.map((s) => generate(s, props("marke"))).find((t) => t.sonne === 270 && t.winkel === 0);
  expect(sonneOben?.richtig).toBe(7);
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

test("finsternis: nah an der Grenze (Augenmaß reicht nicht), aber nie genau auf ihr; alle drei Antworten kommen vor", () => {
  const arten = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("finsternis"));
    expect(t.stellungen).toHaveLength(4);
    for (const st of t.stellungen) {
      expect(Math.abs(Math.abs(st.hoehe) - GRENZE)).toBeGreaterThanOrEqual(0.2 - 1e-9);
      expect(Math.abs(Math.abs(st.hoehe) - GRENZE)).toBeLessThanOrEqual(1.5);
      arten.add(wahlVon(st));
    }
  }
  expect(arten).toEqual(new Set(["S", "M", "K"]));
});

test("sonnenort: die Orte auf dem Weg liegen im Kernschatten-Streifen, die anderen weit genug daneben", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("sonnenort"));
    const l = Math.hypot(t.danach.x - t.schatten.x, t.danach.y - t.schatten.y);
    const e = { x: (t.danach.x - t.schatten.x) / l, y: (t.danach.y - t.schatten.y) / l };
    const loesung = String(solution(t)).split(",");
    for (const p of t.punkte) {
      const quer = Math.abs(-(p.x - t.schatten.x) * e.y + (p.y - t.schatten.y) * e.x);
      const laengs = (p.x - t.schatten.x) * e.x + (p.y - t.schatten.y) * e.y;
      if (loesung.includes(p.name)) expect(quer <= KERN_R && laengs >= 0).toBe(true);
      else expect(quer >= 12 || laengs < -KERN_R).toBe(true);
      // jetzt liegt kein Ort im Kernschatten
      expect(Math.hypot(p.x - t.schatten.x, p.y - t.schatten.y)).toBeGreaterThan(KERN_R);
    }
    // immer mindestens ein Ort, über den nur der Halbschatten zieht
    expect(naivAlle(t)[0]).not.toBe(solution(t));
    expect(HALB_R).toBeGreaterThan(12);
  }
});

test("mondort: die Lösung zählt die Orte auf der Nachtseite, weg von der Sonne", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("mondort"));
    expect(t.punkte.filter((p) => aufNachtseite(t, p)).length).toBe(solution(t));
  }
});

test("mondort: der Vorlesetext nennt dieselben Orte wie die Zeichnung (Winkel und Richtung der Sonne)", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("mondort"));
    const text = String(params(t, props("mondort"), "de")["angaben"]);
    expect(text).toContain(`Die Sonne steht ${richtungText(t.sonne)}`);
    const mondWinkel = t.sonne + 180;
    let nacht = 0;
    for (const p of t.punkte) {
      const m = text.match(new RegExp(`Ort ${p.name}: [^(]*\\((\\d+)°\\)`));
      expect(m, p.name).not.toBeNull();
      const a = Number(m?.[1]);
      // aus dem Winkel im Text den Punkt zurückrechnen: er liegt dort, wo die Zeichnung ihn zeigt
      const q = bahnPunkt(a, MOND_ERDE_R);
      expect(Math.hypot(q.x - p.x, q.y - p.y)).toBeLessThan(1.5);
      if (Math.cos(((a - mondWinkel) * Math.PI) / 180) > 0) nacht++;
    }
    // wer nur den Text liest, kommt auf dieselbe Lösung
    expect(nacht).toBe(solution(t));
  }
});

test("Einzahl und Mehrzahl in den Antworten", () => {
  const t = generate(1, props("mondort"));
  expect(show(1, t)).toBe("1 Ort");
  expect(show(2, t)).toBe("2 Orte");
  const s = generate(1, props("sonnenort"));
  expect(show("C", s)).toBe("Ort C");
  expect(show("A,C", s)).toBe("Orte A,C");
});

test("unvollständige Antworten: die Rückmeldung sagt, dass etwas fehlt", () => {
  for (const seed of seeds.slice(0, 20)) {
    const f = generate(seed, props("finsternis"));
    expect(reason(f, "S-?-K-?")).toContain("fehlt");
    const s = generate(seed, props("sonnenort"));
    const teile = String(solution(s)).split(",");
    if (teile.length === 2) expect(reason(s, teile[0] as string)).toContain("fehlt");
  }
});

test("mondort: die Orte liegen mindestens 30° auseinander, die Buchstaben stehen nicht übereinander", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("mondort"));
    for (const a of t.punkte)
      for (const b of t.punkte) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(22.7);
  }
});
