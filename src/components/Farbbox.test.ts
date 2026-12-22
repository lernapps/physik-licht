// Farbbox.vue ist nur Anzeige: ihre Rechnung steht in Farbe.ts. Hier stehen die Prüfungen der Dinge, die die Anzeige braucht
// (Auswahlfelder, Zeilen, Echtzeit) und der Szenen, die die Seiten der Karte „Farben“ in der Box zeigen.
import { expect, test } from "vite-plus/test";
import {
  FILTER_OPTIONEN,
  KOERPER_OPTIONEN,
  LICHT_OPTIONEN,
  LAUFZEIT,
  farbname,
  fortschrittBei,
  kette,
  norm,
  prismaSzene,
  schnitt,
  zeilen,
  zeilenBruch,
} from "./Farbe.ts";

test("Auswahlfelder: jeder Wert ist eindeutig und führt zu einem Licht mit Namen", () => {
  for (const liste of [LICHT_OPTIONEN, FILTER_OPTIONEN, KOERPER_OPTIONEN]) {
    expect(new Set(liste.map((o) => o.wert)).size).toBe(liste.length);
    for (const o of liste) expect(o.text.length).toBeGreaterThan(3);
  }
  expect(LICHT_OPTIONEN).toHaveLength(8);
  expect(FILTER_OPTIONEN).toHaveLength(7);
  expect(KOERPER_OPTIONEN).toHaveLength(8);
  // kein „schwarzer“ Körper: das Ergebnis heißt überall „dunkel“
  for (const o of KOERPER_OPTIONEN) expect(o.text).not.toContain("schwarz");
  for (const o of LICHT_OPTIONEN) expect(farbname(norm(o.wert.replace("-", "")))).not.toBe("?");
});

test("Einstieg Seite 1: ein roter Körper unter weißem Licht ist rot, mit grünem Filter davor dunkel", () => {
  const ohneFilter = kette({ lampe: "RGB", koerper: "R", sicht: "auge" });
  expect(farbname(ohneFilter.ende)).toBe("rot");
  const mitFilter = kette({ lampe: "RGB", filter: ["G"], koerper: "R", sicht: "auge" });
  expect(farbname(mitFilter.ende)).toBe("dunkel");
  expect(mitFilter.schritte[1]?.verschluckt).toBe("G");
});

test("Einstieg Seite 2: Filter vor dem Schirm und Prisma drehen ändern die Stelle, nicht die Anteile", () => {
  expect(prismaSzene("oben").stelle.R).toBe("oben");
  expect(prismaSzene("unten").stelle.R).toBe("unten");
  expect(schnitt("RGB", "RG")).toBe("RG");
});

test("Zeilen: bei jeder Kette liegen die Zeilen lückenlos, und der Ablauf endet in LAUFZEIT ms", () => {
  for (const filter of [[], ["R"], ["RG", "GB"], ["R", "G", "B"]]) {
    const z = zeilen(kette({ lampe: "RGB", filter, sicht: "schirm" }), "schirm", false);
    for (let i = 1; i < z.zeilen.length; i++) expect(z.zeilen[i]!.y).toBe(z.zeilen[i - 1]!.y + z.zeilen[i - 1]!.h);
    const n = z.zeilen.filter((x) => x.anim >= 0).length;
    const letzte = z.zeilen.filter((x) => x.anim >= 0).at(-1)!;
    expect(zeilenBruch(fortschrittBei(LAUFZEIT), letzte.anim, n)).toBe(1);
    // nach der halben Zeit ist die erste Zeile des Ablaufs fertig, die letzte noch nicht (ab zwei Zeilen)
    if (n > 1) expect(zeilenBruch(fortschrittBei(LAUFZEIT / 2), letzte.anim, n)).toBeLessThan(1);
  }
});

test("Echtzeit: 2 s Uhrzeit sind zwei Drittel des Ablaufs", () => {
  expect(fortschrittBei(2000)).toBeCloseTo(2 / 3);
});
