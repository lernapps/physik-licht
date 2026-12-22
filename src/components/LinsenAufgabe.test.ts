import { expect, test } from "vite-plus/test";
import {
  ARTEN,
  about,
  anzeigen,
  brilleZu,
  check,
  describe,
  generate,
  lageDerAnzeige,
  mistakes,
  naiv,
  naivAlle,
  params,
  reason,
  show,
  solution,
  template,
  wrong,
} from "./LinsenAufgabe.ts";
import type { Answer, Art, Task } from "./LinsenAufgabe.ts";
import { abbildung, augenBild, schirmBild } from "./Linsen.ts";
import type { LinsenAnordnung } from "./Linsen.ts";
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
      // außer „naeher“ zeigt die Zeichnung vor „Prüfen“ weder Strahlen noch Bild
      for (const a of task.vorher) expect(a.erst ?? false).toBe(art !== "naeher");
      for (const a of task.nachher) expect(a.erst).toBe(true);
      expect(task.vorher.length).toBe(task.nachher.length);
    }
  });

  test(`${art}: Rückmeldung nennt die Lösung nicht, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      const grund = reason(task, wrong(task), props(art));
      expect(grund).toBeTruthy();
      if (typeof task.richtig === "number")
        expect(grund).not.toMatch(new RegExp(`\\b${String(task.richtig).replace(".", ",")}\\b`));
      // die Rückmeldung nennt keinen Text der richtigen Option
      for (const t of String(show(solution(task), task)).split("; "))
        expect(grund).not.toContain(t.replace(/^[^:]*: /, ""));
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

// Runde 2: mehrere naive Löser, keine feste Antwort, nicht „die größte Zahl“ oder „die letzte Option“, genug Aufgaben
const groesste = (t: Task): Answer => {
  if (t.eingabe === "wahl") return t.optionen[t.optionen.length - 1]?.wert ?? "";
  if (t.eingabe === "teile") return t.teile.map((x) => x.optionen[x.optionen.length - 1]?.wert ?? "").join(",");
  const a = t.vorher[0]!;
  return Math.max(a.g, a.f, a.L ?? 0);
};
/** Wie viele verschiedene Aufgaben ein Generator höchstens hergibt (Kästchengitter, siehe Bericht). */
const MINDEST: Partial<Record<Art, number>> = {};
for (const art of ARTEN) {
  const aufgaben = alle(art);
  test(`${art}: jeder naive Löser liegt bei mindestens 70 % falsch`, () => {
    const anzahl = naivAlle(aufgaben[0]!).length;
    for (let i = 0; i < anzahl; i++)
      expect(
        trifft(aufgaben, check, (t) => naivAlle(t)[i]),
        `Löser ${i}`,
      ).toBeLessThanOrEqual(0.3);
    expect(trifft(aufgaben, check, naiv)).toBeLessThanOrEqual(0.3);
  });
  test(`${art}: keine feste Antwort und nicht die größte Zahl oder letzte Option trifft mehr als 30 %`, () => {
    expect(besteKonstante(aufgaben, check, solution)).toBeLessThanOrEqual(0.3);
    expect(trifft(aufgaben, check, groesste)).toBeLessThanOrEqual(0.3);
  });
  test(`${art}: mindestens 67 verschiedene Aufgaben`, () => {
    expect(verschieden(aufgaben, (t) => [t.vorher, t.optionen])).toBeGreaterThanOrEqual(MINDEST[art] ?? 67);
  });
}

test("Auswahl: mindestens vier Antworten kommen etwa gleich oft vor, die richtige an wechselnden Plätzen", () => {
  for (const art of ["bild", "abdecken", "naeher", "bildhoehe", "strahl", "bildpunkt", "brille"] as Art[]) {
    const zaehle = new Map<string, number>();
    const plaetze = new Map<number, number>();
    for (const t of alle(art)) {
      zaehle.set(String(t.richtig), (zaehle.get(String(t.richtig)) ?? 0) + 1);
      if (t.eingabe === "wahl") {
        const p = t.optionen.findIndex((o) => o.wert === t.richtig);
        plaetze.set(p, (plaetze.get(p) ?? 0) + 1);
        const laengen = t.optionen.map((o) => o.text.length);
        expect(Math.max(...laengen) - Math.min(...laengen)).toBeLessThanOrEqual(6);
        expect(t.optionen).toHaveLength(4);
      }
    }
    expect(zaehle.size, art).toBeGreaterThanOrEqual(4);
    for (const n of zaehle.values()) expect(n / seeds.length, art).toBeLessThanOrEqual(0.3);
    if (plaetze.size) {
      expect(plaetze.size, art).toBe(4);
      for (const n of plaetze.values()) expect(n / seeds.length, art).toBeGreaterThanOrEqual(0.15);
    }
  }
});

test("schirm: der Schirm bei b ist scharf, an jeder anderen Stelle des Reglers unscharf", () => {
  for (const t of alle("schirm")) {
    const a = t.vorher[0]!;
    const anord = (s: number): LinsenAnordnung => ({
      g: a.g,
      f: a.f,
      G: a.G ?? 1.5,
      s,
      deckLinse: "keine",
      deckGegenstand: "keine",
    });
    expect(Math.abs(abbildung(a.g, a.f).b - (t.richtig as number))).toBeLessThan(0.25);
    let richtige = 0;
    for (let s = 1; s <= 9; s += 0.5) {
      expect(schirmBild(anord(s))!.scharf).toBe(check(t, s));
      if (check(t, s)) richtige++;
    }
    expect(richtige).toBe(1);
    expect(check(t, a.f)).toBe(false);
    expect(check(t, a.g)).toBe(false);
    expect(a.schirm).toBe(1);
    expect(a.zeigen).not.toContain("strahlen");
    expect(anzeigen(t, 4, true)[0]!.schirm).toBe(4);
    // nach falscher Antwort keine Strahlen: der zweite Versuch bleibt eine Aufgabe
    expect(anzeigen(t, a.f, true)[0]!.zeigen).not.toContain("strahlen");
  }
});

test("bild: die Lösung folgt aus g gegen f und 2f; „richtig herum“ ist immer dabei", () => {
  for (const t of alle("bild")) {
    const { g, f } = t.daten as { g: number; f: number };
    if (g < f) expect(t.richtig).toBe("kein");
    else if (g === 2 * f) expect(t.richtig).toBe("gl-kopf");
    else expect(t.richtig).toBe(g > 2 * f ? "kl-kopf" : "gr-kopf");
    expect(t.optionen.some((o) => o.wert.endsWith("-auf"))).toBe(true);
  }
});

test("strahl: zwei Strahlen, der Brennpunktstrahl kommt in den meisten Aufgaben vor", () => {
  const e = alle("strahl").map((t) => String(t.daten["einfall"]));
  expect(e.filter((x) => x.includes("brenn")).length / seeds.length).toBeGreaterThanOrEqual(0.7);
  for (const t of alle("strahl")) expect(t.vorher[0]!.einfall).toHaveLength(2);
});

test("abdecken: halbe Linse heißt ganz und dunkler; der abgedeckte Teil des Gegenstands fehlt im Bild auf der anderen Seite", () => {
  const seen = new Set<string>();
  for (const t of alle("abdecken")) {
    seen.add(t.richtig as string);
    const a = t.vorher[0]!;
    const s = schirmBild({
      g: a.g,
      f: a.f,
      G: a.G ?? 1.5,
      s: a.schirm!,
      deckLinse: a.deckLinse ?? "keine",
      deckGegenstand: a.deckGegenstand ?? "keine",
    })!;
    expect(s.scharf).toBe(true);
    expect(s.hell).toBe(a.deckLinse === "keine" ? 1 : 0.5);
    expect(String(t.richtig).endsWith("dunkel")).toBe(a.deckLinse !== "keine");
    // das Bild steht auf dem Kopf: die Spitze (oben am Gegenstand) liegt im Bild unten
    if (a.deckGegenstand === "oben") expect(String(t.richtig)).toMatch(/^unten/);
    if (a.deckGegenstand === "unten") expect(String(t.richtig)).toMatch(/^oben/);
  }
  expect(seen).toEqual(new Set(["dunkel", "oben", "unten", "oben-dunkel", "unten-dunkel"]));
});

test("naeher: der Schirm steht nach der Tabelle; vor F gibt es kein Bild; heran und weg kommen beide vor", () => {
  const seen = new Set<string>();
  for (const t of alle("naeher")) {
    const { g2, f } = t.daten as Record<string, number>;
    const soll = g2! < f! ? "nirgends" : g2 === 2 * f! ? "zweif" : g2! > 2 * f! ? "zw" : "hinter";
    expect(t.richtig).toBe(soll);
    seen.add(`${t.richtig}-${t.daten["rueckt"]}`);
    if (soll !== "nirgends") expect(abbildung(g2!, f!).b > 2 * f!).toBe(soll === "hinter");
  }
  for (const r of ["zw", "zweif", "hinter"]) {
    expect(seen.has(`${r}-ran`)).toBe(true);
    expect(seen.has(`${r}-weg`)).toBe(true);
  }
});

test("bildpunkt: die Antwort je Auge ist die Lage nach der Rechnung der Anzeige", () => {
  const seen = new Set<string>();
  for (const t of alle("bildpunkt")) {
    expect(t.vorher.map((a) => lageDerAnzeige(a)).join(",")).toBe(t.richtig);
    seen.add(t.richtig as string);
  }
  expect(seen.size).toBe(9);
});

test("brille: die richtige Brille macht jedes Auge scharf, die falsche nicht", () => {
  for (const t of alle("brille")) {
    const bild = (antwort: string) =>
      t.vorher.map((a, i) =>
        augenBild({
          L: a.L!,
          fe: a.f,
          g: Infinity,
          brille: brilleZu(Number(t.daten[`fb${i + 1}`]), antwort.split(",")[i]),
          quelleY: 0,
        }),
      );
    expect(bild(t.richtig as string).every((b) => b.scharf)).toBe(true);
    // die Anzeige nach richtiger Antwort zeigt diese Brillen
    expect(anzeigen(t, t.richtig, true).map((a) => a.brille ?? 0)).toEqual(
      t.vorher.map((_, i) => brilleZu(Number(t.daten[`fb${i + 1}`]), String(t.richtig).split(",")[i])),
    );
    const r = String(t.richtig).split(",");
    for (const w of ["sammel", "zerstreu", "keine"])
      if (w !== r[0]) expect(bild([w, r[1]].join(","))[0]!.scharf).toBe(false);
  }
});

test("nah: die Brennweite der Lösung macht das Bild der Spitze scharf, die der Ruhe nicht", () => {
  for (const t of alle("nah")) {
    const { L, g } = t.daten as Record<string, number>;
    const bild = (f: number) => augenBild({ L: L!, fe: f, g: g!, brille: 0, quelleY: 1.2 });
    expect(bild(t.richtig as number).scharf).toBe(true);
    expect(bild(L!).scharf).toBe(false);
    expect(bild((t.richtig as number) + 0.5).scharf).toBe(false);
    expect(bild((t.richtig as number) - 0.5).scharf).toBe(false);
    expect(check(t, t.vorher[0]!.f)).toBe(false);
  }
});

test("bildhoehe: B : G = b : g; die drei Fehler der Seite stehen zur Wahl; Bild erst nach richtiger Antwort", () => {
  for (const t of alle("bildhoehe")) {
    const { g, f, G, B } = t.daten as Record<string, number>;
    expect(B).toBeCloseTo((G! * abbildung(g!, f!).b) / g!, 9);
    const werte = t.optionen.map((o) => Number(o.wert));
    expect([...werte].sort((a, b) => a - b)).toEqual(werte);
    const b = abbildung(g!, f!).b;
    const auf05 = (x: number) => Math.round(x * 2) / 2;
    // so groß wie der Gegenstand, Bild im Brennpunkt, Weiten vertauscht: mindestens zwei davon stehen zur Wahl
    const benannt = [G!, auf05((G! * f!) / g!), auf05((G! * g!) / b)];
    expect(benannt.filter((w) => werte.includes(w)).length).toBeGreaterThanOrEqual(2);
    // die Zeichnung hat keinen Schirm; nach falscher Antwort bleiben die Hilfen, nach richtiger kommt die Konstruktion
    expect(t.vorher[0]!.schirm).toBeUndefined();
    expect(anzeigen(t, wrong(t), true)[0]!.hilfe).toEqual(["parallel", "mitte"]);
    expect(anzeigen(t, solution(t), true)[0]!.zeigen).toContain("konstruktion");
    expect(describe(t, props("bildhoehe"), "de").task).not.toMatch(new RegExp(`hoch ist das Bild`));
  }
});

test("Bildschirmleser: die Angaben nennen die Zahlen der Zeichnung, nicht die Lösung", () => {
  for (const art of ARTEN)
    for (const t of alle(art)) {
      const angaben = String(params(t, props(art), "de")["angaben"]);
      expect(angaben.length).toBeGreaterThan(20);
      if (art === "bildhoehe") expect(angaben).not.toContain(`${String(t.richtig).replace(".", ",")} Kästchen hoch,`);
    }
});
