import { expect, test } from "vite-plus/test";
import {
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
} from "./SchattenAufgabe.ts";
import type { Answer, Art } from "./SchattenAufgabe.ts";
import { besteKonstante, trifft, verschieden } from "./NaivPruefung.ts";
import { breiten, klasse, schattenSzene, siehtBall } from "./Schatten.ts";
import { RAND_OBEN, SCHRIFT, textRect, zeichne } from "./SchattenZeichnung.ts";

const ARTEN: Art[] = ["fleck", "lampe", "ausrichten", "weg", "augen", "punkte", "aenderung", "blickpunkte", "nebel"];
const seeds = Array.from({ length: 67 }, (_, i) => i + 1);
const props = (art: Art) => ({ art, frage: "Frage?" });

for (const art of ARTEN) {
  test(`${art}: die Lösung besteht, die falsche Antwort fällt durch, jede Aufgabe steht fest`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(generate(seed, props(art))).toEqual(task);
      expect(check(task, solution(task))).toBe(true);
      expect(check(task, wrong(task))).toBe(false);
      expect(task.boxen.length).toBeGreaterThan(0);
    }
  });

  test(`${art}: der naive Löser liegt auf den meisten Aufgaben falsch`, () => {
    // Alltagsregel ohne die Seite, siehe `naiv` in SchattenAufgabe.ts
    const falsch = seeds.filter((seed) => !check(generate(seed, props(art)), naiv(generate(seed, props(art))))).length;
    expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
  });

  test(`${art}: Rückmeldung nennt die Lösung nicht, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      expect(reason(task, wrong(task), props(art))).toBeTruthy();
      if (!check(task, naiv(task))) expect(reason(task, naiv(task), props(art))).toBeTruthy();
      for (const platz of template(props(art), "de").match(/\{(\w+)\}/g) ?? [])
        expect(params(task, props(art), "de")).toHaveProperty(platz.slice(1, -1));
      const m = mistakes(task, props(art));
      expect(m).toHaveLength(about.mistakes.length);
      for (const answer of m) if (answer !== undefined) expect(check(task, answer)).toBe(false);
      expect(describe(task, props(art), "de").task).toContain("Frage?");
      expect(show(solution(task), task)).not.toBe("");
    }
  });

  test(`${art}: kein Text deckt einen anderen Text oder einen Kreis zu, alles liegt in der Zeichnung`, () => {
    expect(SCHRIFT).toBeGreaterThanOrEqual(13.5); // 13,5 bei viewBox 352 sind 11,3 px bei 360 px Seitenbreite
    for (const seed of seeds) {
      for (const box of generate(seed, props(art)).boxen) {
        const z = zeichne(box, 1);
        const texte = z.teile.flatMap((t) => (t.art === "text" ? [{ t, r: textRect(t) }] : []));
        texte.forEach(({ t, r }, i) => {
          const wo = `${art} ${seed}: „${t.text}“`;
          expect(r.x0, wo).toBeGreaterThanOrEqual(-2.4);
          expect(r.x1, wo).toBeLessThanOrEqual(32.8);
          expect(r.y1, wo).toBeLessThanOrEqual(z.hoch + RAND_OBEN);
          expect(r.y0, wo).toBeGreaterThanOrEqual(-z.boden);
          for (const { t: u, r: q } of texte.slice(i + 1))
            expect(r.x0 < q.x1 && q.x0 < r.x1 && r.y0 < q.y1 && q.y0 < r.y1, `${wo} und „${u.text}“`).toBe(false);
          for (const k of z.teile)
            if (k.art === "ellipse")
              expect(
                r.x0 < k.c.x + k.rx && k.c.x - k.rx < r.x1 && r.y0 < k.c.y + k.ry && k.c.y - k.ry < r.y1,
                `${wo} und ein Kreis bei ${k.c.x}|${k.c.y}`,
              ).toBe(false);
        });
      }
    }
  });

  test(`${art}: der Text der Aufgabe enthält die Lösung nicht`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      const text = describe(task, props(art), "de").task;
      if (typeof task.richtig === "string" && task.richtig.length > 4) expect(text).not.toContain(task.richtig);
      const loesung = show(solution(task), task);
      if (loesung.length > 4) expect(reason(task, wrong(task), props(art)) ?? "").not.toContain(loesung);
    }
  });
}

test("fleck: fünf verschiedene Marken, die richtige steht an wechselnden Plätzen", () => {
  const plaetze = new Set<string>();
  for (const seed of seeds) {
    const task = generate(seed, props("fleck"));
    const marken = String(task.daten["marken"]).split(",").map(Number);
    expect(new Set(marken).size).toBe(5);
    plaetze.add(task.richtig as string);
  }
  expect(plaetze.size).toBeGreaterThanOrEqual(4);
});

test("fleck: die Anzeige zeigt den Strahl in die Höhe der richtigen Marke", () => {
  // der gezeichnete Weg stammt aus derselben Rechnung wie die Prüfung: Licht.ts verfolgt den Strahl
  for (const seed of seeds) {
    const task = generate(seed, props("fleck"));
    const marken = String(task.daten["marken"]).split(",").map(Number);
    expect(marken[(task.richtig as string).charCodeAt(0) - 65]).toBe(task.daten["ziel"]);
  }
});

test("ausrichten: die Mitte der beiden Löcher und die Höhe der Lampe sind falsch", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("ausrichten"));
    expect(check(task, Math.round((Number(task.daten["y1"]) + Number(task.daten["y3"])) / 2))).toBe(false);
    expect(check(task, Number(task.daten["lampe"]))).toBe(false);
  }
});

test("weg: jede Art kommt vor, richtig ist nie ein Pfeil vom Auge aus", () => {
  const faelle = new Set<string>();
  for (const seed of seeds) {
    const task = generate(seed, props("weg"));
    const codes = String(task.daten["codes"]).split(",");
    const code = codes[Number(task.richtig) - 1];
    expect(["QDA", "QA"]).toContain(code);
    faelle.add(String(code));
  }
  expect(faelle).toEqual(new Set(["QDA", "QA"]));
});

test("augen: es gibt Aufgaben mit einem verdeckten Auge und Aufgaben, in denen der Ball dunkel bleibt", () => {
  const lösungen = seeds.map((seed) => generate(seed, props("augen")).richtig);
  expect(lösungen).toContain("keine");
  expect(lösungen.some((l) => l !== "keine" && l !== "A,B,C,D")).toBe(true);
  for (const seed of seeds) {
    const task = generate(seed, props("augen"));
    if (task.richtig === "keine") expect(task.daten["dunkel"]).toBe(1);
  }
});

test("augen: ein Auge, dessen Sichtlinie die Pappe trifft, sieht den Ball nicht", () => {
  // Ball (14|4), Pappe bei x = 20 von 3 bis 7, Auge bei 27|4: die Sichtlinie geht durch die Pappe
  const s = {
    lampe: { x: 3, y: 6 },
    ball: { x: 14, y: 4 },
    pappen: [{ a: { x: 20, y: 3 }, b: { x: 20, y: 7 } }],
    augen: [
      { x: 27, y: 4 },
      { x: 27, y: 12 },
    ],
  };
  expect(siehtBall(s, 0)).toBe(false);
  expect(siehtBall(s, 1)).toBe(true);
});

test("punkte: die Aufgaben mit und ohne Kernschatten kommen vor, direkt hinter dem Gegenstand ist nicht immer Kernschatten", () => {
  const faelle = new Set(seeds.map((seed) => generate(seed, props("punkte")).fall));
  expect(faelle).toEqual(new Set(["mit-kern", "ohne-kern"]));
  let nichtKern = 0;
  for (const seed of seeds) {
    const task = generate(seed, props("punkte"));
    const s = schattenSzene(task.boxen[0]!);
    for (const y of String(task.daten["punkte"]).split(",").map(Number))
      if (y >= Number(task.daten["von"]) && y <= Number(task.daten["bis"]) && klasse(s, y) !== "kernschatten")
        nichtKern++;
  }
  expect(nichtKern).toBeGreaterThan(3);
});

test("punkte: die Lösung stimmt mit der Rechnung aus Licht.ts überein", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("punkte"));
    const s = schattenSzene(task.boxen[0]!);
    const soll = String(task.daten["punkte"])
      .split(",")
      .map((y) => klasse(s, Number(y)))
      .map((k) => (k === "halbschatten" ? "halb" : k === "kernschatten" ? "kern" : "hell"))
      .join("-");
    expect(task.richtig).toBe(soll);
  }
});

test("aenderung: alle sechs Änderungen kommen vor, die Lösung folgt aus den Breiten", () => {
  const faelle = new Set<string>();
  for (const seed of seeds) {
    const task = generate(seed, props("aenderung"));
    faelle.add(task.fall);
    const box = task.boxen[0]!;
    const vor = breiten(schattenSzene(box));
    const nach = breiten(
      schattenSzene({
        ...box,
        lampeX: task.danach.nachLampeX ?? box.lampeX ?? 2,
        lampe2Y: task.danach.nachLampe2Y ?? box.lampe2Y ?? 0,
        schirmX: task.danach.nachSchirmX ?? box.schirmX ?? 20,
      }),
    );
    const kern = Math.abs(nach.kern - vor.kern) < 1e-6 ? "n" : nach.kern < vor.kern ? "k" : "g";
    expect(task.richtig).toBe(`${kern}${nach.halb < vor.halb ? "k" : "g"}`);
  }
  expect(faelle.size).toBe(6);
});

test("blickpunkte: an der glatten Fläche sieht genau ein Beobachter den Fleck, an der rauen alle", () => {
  const lösungen = new Set<string>();
  for (const seed of seeds) {
    const task = generate(seed, props("blickpunkte"));
    if (task.fall === "rau") expect(task.richtig).toBe("A,B,C,D,E");
    else expect(String(task.richtig)).toMatch(/^[A-E]$/);
    lösungen.add(task.fall);
  }
  expect(lösungen).toEqual(new Set(["rau", "glatt"]));
});

test("nebel: in klarer Luft sieht man nur Marken auf einer Fläche, im Nebel auch die im Bündel, nie hinter der Pappe", () => {
  const fälle = new Set(seeds.map((seed) => generate(seed, props("nebel")).fall));
  expect(fälle.size).toBe(4);
  for (const seed of seeds) {
    const task = generate(seed, props("nebel"));
    const n = String(task.richtig) === "keine" ? 0 : String(task.richtig).split(",").length;
    if (task.fall.startsWith("klar")) expect(n).toBe(1);
    else expect(n).toBeGreaterThanOrEqual(2);
  }
});

test("fleck: die Marken liegen mindestens 2 cm auseinander", () => {
  for (const seed of seeds) {
    const marken = String(generate(seed, props("fleck")).daten["marken"])
      .split(",")
      .map(Number);
    for (let i = 1; i < marken.length; i++)
      expect((marken[i] as number) - (marken[i - 1] as number)).toBeGreaterThanOrEqual(2);
  }
});

test("weg: die Aufgabe sagt auf dem Bildschirm, was man sieht, und die Rückmeldung nennt die Quelle des Bildes", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("weg"));
    expect(task.lage).toMatch(/Du siehst|siehst/);
    const quelle = String(task.daten["quelle"]);
    const codes = String(task.daten["codes"]).split(",");
    const qa = codes.indexOf("QDA") + 1;
    if (task.richtig === String(qa)) continue;
    // wer bei „Quelle selbst gesehen“ das Bild mit dem Umweg über das Ding wählt, bekommt den Namen der Quelle zu lesen
    if (task.fall === "quelle" && codes[Number(task.richtig) - 1] === "QA" && String(qa) !== task.richtig)
      expect(reason(task, String(qa), props("weg"))).toContain(quelle);
  }
});

test("aenderung: der Satz über der Zeichnung sagt, was sich ändert, und die Rückmeldung streicht keine Option weg", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("aenderung"));
    expect(task.lage).toMatch(/Du (schiebst|hebst|senkst)/);
    expect(reason(task, wrong(task), props("aenderung"))).not.toMatch(/nicht beide|nicht zugleich/);
  }
});

test("nebel: keine Marke deckt eine andere zu", () => {
  for (const seed of seeds) {
    const box = generate(seed, props("nebel")).boxen[0]!;
    const xs = box.punkteX ?? [];
    const ys = box.punkteY ?? [];
    for (let i = 0; i < xs.length; i++)
      for (let j = i + 1; j < xs.length; j++)
        expect(
          Math.hypot((xs[i] as number) - (xs[j] as number), (ys[i] as number) - (ys[j] as number)),
        ).toBeGreaterThan(2);
  }
});

test("ausrichten: der Regler startet bei 6 cm, das ist nie die Lösung", () => {
  for (const seed of seeds) expect(generate(seed, props("ausrichten")).richtig).not.toBe(6);
});

// Runde 2: mehrere naive Löser, keine konstante Antwort, nicht „die größte Zahl“, genug verschiedene Aufgaben
const RUNDE2: Art[] = ["fleck", "lampe", "ausrichten", "weg", "aenderung"];
for (const art of RUNDE2) {
  const aufgaben = seeds.map((seed) => generate(seed, props(art)));
  test(`${art}: jeder naive Löser liegt bei mindestens 70 % falsch`, () => {
    const anzahl = naivAlle(aufgaben[0]!).length;
    for (let i = 0; i < anzahl; i++)
      expect(
        trifft(aufgaben, check, (t) => naivAlle(t)[i]),
        `Löser ${i}`,
      ).toBeLessThanOrEqual(0.3);
  });
  test(`${art}: keine feste Antwort und nicht die größte Zahl trifft mehr als 30 %`, () => {
    expect(besteKonstante(aufgaben, check, solution)).toBeLessThanOrEqual(0.3);
    const groesste = (t: (typeof aufgaben)[number]): Answer =>
      t.eingabe === "wahl"
        ? (t.optionen[t.optionen.length - 1]?.wert ?? "A")
        : Math.max(
            ...[
              t.boxen[0]?.lochY,
              t.boxen[0]?.loch3Y,
              t.boxen[0]?.zielY,
              art === "ausrichten" ? t.boxen[0]?.lampeY : 0,
            ].filter((x): x is number => x !== undefined),
          );
    expect(trifft(aufgaben, check, groesste)).toBeLessThanOrEqual(0.3);
  });
  test(`${art}: mindestens 67 verschiedene Aufgaben`, () => {
    expect(verschieden(aufgaben, (t) => [t.boxen, t.danach, t.lage])).toBe(67);
  });
}

test("lampe und ausrichten: der Regler startet nie auf der Lösung", () => {
  for (const art of ["lampe", "ausrichten"] as Art[])
    for (const seed of seeds) expect(generate(seed, props(art)).richtig).not.toBe(6);
});
