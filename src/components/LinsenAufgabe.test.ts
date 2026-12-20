import { expect, test } from "vite-plus/test";
import {
  ARTEN,
  about,
  anzeigeNach,
  check,
  describe,
  generate,
  lageDerAnzeige,
  mistakes,
  naiv,
  params,
  reason,
  show,
  solution,
  template,
  wrong,
} from "./LinsenAufgabe.ts";
import type { Art } from "./LinsenAufgabe.ts";
import { abbildung, augenBild, schirmBild } from "./Linsen.ts";
import type { LinsenAnordnung } from "./Linsen.ts";

const seeds = Array.from({ length: 67 }, (_, i) => i + 1);
const props = (art: Art) => ({ art, frage: "Frage?" });

for (const art of ARTEN) {
  test(`${art}: die Lösung besteht, die falsche Antwort fällt durch, jede Aufgabe steht fest`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(generate(seed, props(art))).toEqual(task);
      expect(check(task, solution(task))).toBe(true);
      expect(check(task, wrong(task))).toBe(false);
      // außer „naeher“ zeigt die Zeichnung vor „Prüfen“ weder Strahlen noch Bild
      expect(task.vorher.erst ?? false).toBe(art !== "naeher");
      expect(task.nachher.erst).toBe(true);
    }
  });

  test(`${art}: der naive Löser liegt auf den meisten Aufgaben falsch`, () => {
    const falsch = seeds.filter((seed) => !check(generate(seed, props(art)), naiv(generate(seed, props(art))))).length;
    expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
  });

  test(`${art}: Rückmeldung nennt die Lösung nicht, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      const grund = reason(task, wrong(task), props(art));
      expect(grund).toBeTruthy();
      // keine Lösung in der Rückmeldung: weder die Zahl noch die Wahl
      if (typeof task.richtig === "number")
        expect(grund).not.toMatch(new RegExp(`\\b${String(task.richtig).replace(".", ",")}\\b`));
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

test("Optionen: je Aufgabe ähnlich lang, die richtige nie deutlich die längste, wechselnde Plätze", () => {
  for (const art of ["bild", "strahl", "abdecken", "naeher", "bildpunkt"] as const) {
    const plaetze = new Set<number>();
    for (const seed of seeds) {
      const t = generate(seed, props(art));
      const laengen = t.optionen.map((o) => o.text.length);
      expect(Math.max(...laengen) - Math.min(...laengen)).toBeLessThanOrEqual(5);
      const r = t.optionen.find((o) => o.wert === t.richtig)!;
      expect(r.text.length).toBeLessThanOrEqual(Math.max(...laengen) - 0 + 0);
      expect(r.text.length - Math.min(...laengen)).toBeLessThanOrEqual(4);
      plaetze.add(t.optionen.indexOf(r));
    }
    expect(plaetze.size).toBeGreaterThanOrEqual(art === "bildpunkt" ? 2 : 3);
  }
});

test("schirm: der Schirm bei b ist scharf, an jeder anderen Stelle des Reglers unscharf, g steht nie im Text", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("schirm"));
    const a = t.vorher;
    const anord = (s: number): LinsenAnordnung => ({
      g: a.g,
      f: a.f,
      s,
      deckLinse: "keine",
      deckGegenstand: "keine",
    });
    const b = abbildung(a.g, a.f).b;
    expect(b).toBeCloseTo(t.richtig as number, 9);
    expect(schirmBild(anord(b))!.scharf).toBe(true);
    let richtige = 0;
    for (let s = 1; s <= 9; s += 0.5) {
      expect(schirmBild(anord(s))!.scharf).toBe(check(t, s));
      if (check(t, s)) richtige++;
    }
    // am Regler passen höchstens zwei Stellungen, und der Schirm im Brennpunkt oder bei g gehört nicht dazu
    expect(richtige).toBeLessThanOrEqual(2);
    expect(check(t, a.f)).toBe(false);
    expect(t.vorher.schirm).toBe(1);
    expect(t.vorher.zeigen).not.toContain("strahlen");
  }
});

test("schirm: Prüfen und Anzeige stimmen: die Antwort bleibt in der Anzeige stehen", () => {
  const t = generate(1, props("schirm"));
  expect(anzeigeNach(t, 4).schirm).toBe(4);
  expect(anzeigeNach(t, 4).g).toBe(t.vorher.g);
});

test("bild: jeder Fall kommt vor; die Lösung folgt aus g gegen f und 2f", () => {
  const lösungen = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("bild"));
    const { g, f } = t.daten as { g: number; f: number };
    lösungen.add(t.richtig as string);
    if (g < f) expect(t.richtig).toBe("kein");
    else if (g === 2 * f) expect(t.richtig).toBe("gl-kopf");
    else expect(t.richtig).toBe(g > 2 * f ? "kl-kopf" : "gr-kopf");
    expect(abbildung(g, f).real).toBe(g > f);
    expect(t.optionen.some((o) => o.wert.endsWith("-auf"))).toBe(true);
  }
  expect(lösungen).toEqual(new Set(["kl-kopf", "gr-kopf", "gl-kopf", "kein"]));
});

test("abdecken: Linse halb abgedeckt heißt ganz und dunkler, Gegenstand abgedeckt heißt Teil fehlt", () => {
  const seen = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("abdecken"));
    seen.add(t.richtig as string);
    const s = schirmBild({
      g: t.vorher.g,
      f: t.vorher.f,
      s: t.vorher.schirm!,
      deckLinse: t.vorher.deckLinse ?? "keine",
      deckGegenstand: t.vorher.deckGegenstand ?? "keine",
    })!;
    expect(s.scharf).toBe(true);
    if (t.richtig === "dunkel") expect(s.hell).toBe(0.5);
    else expect(s.hell).toBe(1);
  }
  expect(seen).toEqual(new Set(["dunkel", "spitze", "fuss"]));
});

test("naeher: näher heran heißt Schirm weg und Bild größer, wie die Bildweite rechnet", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("naeher"));
    const { g1, g2, f, b1, b2 } = t.daten as Record<string, number>;
    expect(abbildung(g1!, f!).b).toBeCloseTo(b1!, 9);
    expect(abbildung(g2!, f!).b).toBeCloseTo(b2!, 9);
    expect(Math.abs(b1! - b2!)).toBeGreaterThanOrEqual(1);
    const naeherDran = g2! < g1!;
    expect(t.richtig).toBe(naeherDran ? "weg-gross" : "hin-klein");
    expect(b2! > b1!).toBe(naeherDran);
    expect(t.nachher.schirmAlt).toBe(b1);
  }
});

test("bildpunkt: die Antwort ist die Lage nach der Rechnung der Anzeige, alle drei kommen vor", () => {
  const seen = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("bildpunkt"));
    expect(lageDerAnzeige(t.vorher)).toBe(t.richtig);
    seen.add(t.richtig as string);
  }
  expect(seen).toEqual(new Set(["vor", "auf", "hinter"]));
});

test("brille: die richtige Brille macht das Bild scharf, die falsche nicht", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("brille"));
    const bild = (antwort: string) => {
      const a = anzeigeNach(t, antwort);
      return augenBild({ L: a.L!, fe: a.f, g: Infinity, brille: a.brille ?? 0, quelleY: 0 });
    };
    expect(bild(t.richtig as string).scharf).toBe(true);
    for (const o of t.optionen) if (o.wert !== t.richtig) expect(bild(o.wert).scharf).toBe(false);
  }
});

test("nah: die Brennweite der Lösung macht das Bild der Spitze scharf auf der Netzhaut, die der Ruhe nicht", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("nah"));
    const { L, g } = t.daten as Record<string, number>;
    const bild = (f: number) => augenBild({ L: L!, fe: f, g: g!, brille: 0, quelleY: 1.2 });
    expect(bild(t.richtig as number).scharf).toBe(true);
    expect(bild(t.richtig as number).yNetzhaut).toBeCloseTo((-1.2 * L!) / g!, 6);
    expect(bild(L!).scharf).toBe(false);
    expect(bild((t.richtig as number) + 0.5).scharf).toBe(false);
    expect(bild((t.richtig as number) - 0.5).scharf).toBe(false);
    expect(Number.isInteger((t.richtig as number) * 2)).toBe(true);
  }
});
