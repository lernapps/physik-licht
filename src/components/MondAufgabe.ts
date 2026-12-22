// Die Logik von MondAufgabe.vue: Aufgaben zur Mondbahn und zu Finsternissen. Rein und deterministisch: gleicher Seed,
// gleiche Aufgabe. Die Prüfung rechnet mit Mond.ts, wie die Anzeige (Mondbahn.vue, Mondschatten.vue). Die Zahlen einer
// Aufgabe stehen in der Zeichnung (Richtung der Sonne, Marken, Gradzahlen, Orte), nicht im Aufgabentext.
//
// Runde 2: Jede Aufgabe braucht einen Gedanken der Seite.
// - marke, scheibe, tage: Die Sonne scheint aus wechselnder Richtung, die Marken bleiben (Marke 1 links). Wer nur die Zeile
//   der Tabelle nimmt („Marke 1 ist Neumond“), liegt falsch; man braucht die Regel „Neumond: der Mond steht zwischen Erde
//   und Sonne“ und „zunehmend rechts hell“.
// - finsternis: vier Stellungen mit Gradzahlen; man braucht die Grenze von 1,5° und „Sonnenfinsternis nur bei Neumond“.
// - sonnenort: Wo wird es ab jetzt ganz dunkel? Man braucht „nur im Kernschatten, und der wandert als schmaler Streifen“.
// - mondort: Die Nachtseite ist nicht eingezeichnet; man braucht „von der ganzen Nachtseite aus, weg von der Sonne“.
import { mische, zahl, zufall } from "./Licht.ts";
import {
  GRENZE,
  HALB_R,
  KERN_R,
  MARKEN,
  SCHRITT,
  TAGE_PRO_MARKE,
  anteil,
  bahnPunkt,
  hellSeite,
  markenWinkel,
  norm,
} from "./Mond.ts";

export type Art = "marke" | "scheibe" | "tage" | "finsternis" | "sonnenort" | "mondort";
export const ARTEN: Art[] = ["marke", "scheibe", "tage", "finsternis", "sonnenort", "mondort"];

export interface Props {
  art: Art;
  /** Die Frage über der Zeichnung. */
  frage: string;
}

export type Answer = string | number;

export interface Punkt {
  name: string;
  x: number;
  y: number;
}
export interface Option {
  wert: string;
  text: string;
  /** Die Stellung des Monds, die die Scheibe zeigt (bei Aufgaben mit Scheiben). */
  winkel: number;
}
/** Eine Stellung der Finsternis-Aufgabe: Neumond oder Vollmond, Höhe über der Erdbahnebene in Grad. */
export interface Stellung {
  name: string;
  lage: "neu" | "voll";
  hoehe: number;
}

export interface Task {
  art: Art;
  fall: string;
  richtig: Answer;
  /** Wie die Lernenden antworten: Marke wählen, Scheibe wählen, je Stellung wählen, Orte ankreuzen, Zahl wählen. */
  eingabe: "marke" | "scheibe" | "je" | "mehrfach" | "zahl";
  optionen: Option[];
  /** Die Stellung des Monds in Grad, von der Sonne aus gezählt (bei „marke“ die Stellung, die die Lernenden suchen). */
  winkel: number;
  /** Aus welcher Richtung die Sonne scheint, in Grad gegen den Uhrzeigersinn von links. */
  sonne: number;
  /** Die Zeile unter der Draufsicht. */
  etikett: string;
  /** Die Stellungen der Finsternis-Aufgabe. */
  stellungen: Stellung[];
  /** Lage des Mondschattens auf der Erdscheibe jetzt und danach (sonnenort). */
  schatten: { x: number; y: number };
  danach: { x: number; y: number };
  /** Die Orte (sonnenort, mondort). */
  punkte: Punkt[];
  /** Die Zahlen der Aufgabe für den Tutor und die Rückmeldung. */
  daten: Record<string, number | string>;
}

const leer: Task = {
  art: "marke",
  fall: "",
  richtig: 0,
  eingabe: "marke",
  optionen: [],
  winkel: 0,
  sonne: 0,
  etikett: "",
  stellungen: [],
  schatten: { x: 0, y: 0 },
  danach: { x: 0, y: 0 },
  punkte: [],
  daten: {},
};
const aufgabe = (teil: Partial<Task>): Task => ({ ...leer, ...teil });

// ---------------------------------------------------------------------------------------------------------------
// Feste Reihenfolge statt Zufallstreffer (wie in SchattenAufgabe.ts)

/**
 * Eine feste Reihenfolge aller Aufgaben einer Liste: gemischt, dann reihum nach der Lösung. So bekommen die Seeds
 * 1 bis 67 verschiedene Aufgaben, und keine Lösung kommt viel öfter vor als die anderen.
 */
function reihum<T>(liste: readonly T[], loesung: (x: T) => string | number, salz: number): T[] {
  const gruppen = new Map<string, T[]>();
  for (const x of mische(zufall(salz), [...liste])) {
    const k = String(loesung(x));
    gruppen.set(k, [...(gruppen.get(k) ?? []), x]);
  }
  const reihen = mische(zufall(salz + 1), [...gruppen.values()]);
  const aus: T[] = [];
  for (let i = 0; aus.length < liste.length; i++) for (const r of reihen) if (i < r.length) aus.push(r[i] as T);
  // in Fenstern von zwei Runden mischen: die Lösungen bleiben gleich verteilt, folgen aber keinem Takt
  const fenster = 2 * reihen.length;
  const n = zufall(salz + 2);
  const gemischt: T[] = [];
  for (let i = 0; i < aus.length; i += fenster) gemischt.push(...mische(n, aus.slice(i, i + fenster)));
  return gemischt;
}
const nimm = <T>(liste: readonly T[], seed: number): T => liste[(seed - 1) % liste.length] as T;

/** Die Richtung der Sonne in Worten (0: links, gegen den Uhrzeigersinn). */
const RICHTUNG = ["links", "links unten", "unten", "rechts unten", "rechts", "rechts oben", "oben", "links oben"];
export const richtungText = (sonne: number): string => RICHTUNG[Math.round(norm(sonne) / SCHRITT) % 8] as string;

/** Die Scheibe in Worten, mit den Wörtern der Tabelle der Seite. */
export function scheibenText(w: number): string {
  const s = hellSeite(w);
  if (s === "neu") return "ganz dunkel";
  if (s === "voll") return "ganz hell";
  const teil = anteil(w) < 0.3 ? "schmal" : anteil(w) < 0.7 ? "halb" : "fast voll";
  return `${teil}, ${s === "rechts" ? "rechts" : "links"} hell`;
}

/** Die Nummer der Marke (1 bis 8) an der Stellung `w` bei Sonne aus `sonne`: Marke 1 liegt links. */
export const nummerBei = (sonne: number, w: number): number => (Math.round(norm(sonne + w) / SCHRITT) % MARKEN) + 1;
/** Die Stellung (von der Sonne aus) der Marke mit der Nummer `n`. */
export const winkelVonNummer = (sonne: number, n: number): number => norm(markenWinkel(n - 1) - sonne);

const gespiegelt = (w: number): number => norm(360 - w);
const gegenueber = (w: number): number => norm(w + 180);

// ---------------------------------------------------------------------------------------------------------------
// Scheiben als Antworten

/** Die Auswahl von vier verschiedenen Scheiben: die richtige, dazu die Fehler, dann Nachbarn; die richtige an Stelle (seed − 1) mod 4. */
function scheiben(seed: number, richtig: number, fehler: number[]): Option[] {
  const next = zufall(seed * 31 + 5);
  const nachbarn = [richtig + SCHRITT, richtig - SCHRITT, richtig + 2 * SCHRITT, richtig - 2 * SCHRITT];
  const winkel: number[] = [norm(richtig)];
  for (const w of [...fehler, ...nachbarn]) {
    const n = norm(w);
    if (winkel.length < 4 && !winkel.some((x) => Math.abs(x - n) < 1e-6)) winkel.push(n);
  }
  // die richtige reihum an jeder der vier Stellen, die falschen gemischt
  const andere = mische(next, winkel.slice(1));
  andere.splice((seed - 1) % 4, 0, winkel[0] as number);
  return andere.map((w) => ({ wert: String(Math.round(w)), text: scheibenText(w), winkel: w }));
}

// ---------------------------------------------------------------------------------------------------------------
// Mond auf die Bahn stellen und Scheibe vorhersagen: acht Phasen mal acht Richtungen der Sonne

const PHASE_SONNE: { k: number; s: number }[] = [];
for (let k = 0; k < MARKEN; k++) for (let s = 0; s < MARKEN; s++) PHASE_SONNE.push({ k, s });
const ORDNUNG_MARKE = reihum(PHASE_SONNE, (x) => (x.k + x.s) % MARKEN, 11);
const ORDNUNG_SCHEIBE = reihum(PHASE_SONNE, (x) => x.k, 23);

function marke(seed: number): Task {
  const { k, s } = nimm(ORDNUNG_MARKE, seed);
  const sonne = s * SCHRITT;
  const w = markenWinkel(k);
  return aufgabe({
    art: "marke",
    fall: `${k}/${s}`,
    richtig: nummerBei(sonne, w),
    eingabe: "marke",
    winkel: w,
    sonne,
    daten: { phase: k, sonne },
  });
}

function scheibe(seed: number): Task {
  const { k, s } = nimm(ORDNUNG_SCHEIBE, seed);
  const sonne = s * SCHRITT;
  const w = markenWinkel(k);
  // Fehler: Zeile der Tabelle (als stünde die Sonne links), Erdschatten, gespiegelt
  const tabelle = markenWinkel((k + s) % MARKEN);
  const optionen = scheiben(seed, w, [tabelle, gegenueber(w), gespiegelt(w)]);
  return aufgabe({
    art: "scheibe",
    fall: `${k}/${s}`,
    richtig: String(Math.round(w)),
    eingabe: "scheibe",
    optionen,
    winkel: w,
    sonne,
    daten: { marke: nummerBei(sonne, w), sonne, tabelle: String(Math.round(tabelle)) },
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Nach n Tagen: ganze Marken-Schritte, die Tage stehen in der Zeichnung

/** Die Tage zu den Schritten 2 bis 7 (gerundete Vielfache von 3,7 Tagen). Schritt 1 fehlt: Da ergäbe auch „eine Marke je Woche“ das Richtige. */
const SCHRITTE: readonly [number, number][] = [2, 3, 4, 5, 6, 7].map(
  (s) => [s, Math.round(s * TAGE_PRO_MARKE)] as [number, number],
);
/** Der naive Löser rechnet eine Marke je Woche. */
export const WOCHE = 7;
const TAGE_FAELLE: { k0: number; i: number; s: number }[] = [];
for (let k0 = 0; k0 < MARKEN; k0++)
  for (let i = 0; i < SCHRITTE.length; i++) for (let s = 0; s < MARKEN; s++) TAGE_FAELLE.push({ k0, i, s });
const ORDNUNG_TAGE = reihum(TAGE_FAELLE, (x) => (x.k0 + (SCHRITTE[x.i] as [number, number])[0]) % MARKEN, 29);
function tage(seed: number): Task {
  const { k0, i, s: si } = nimm(ORDNUNG_TAGE, seed);
  const [s, n] = SCHRITTE[i] as [number, number];
  const w0 = markenWinkel(k0);
  const ziel = norm(w0 + s * SCHRITT);
  const woche = norm(w0 + Math.round(n / WOCHE) * SCHRITT);
  const optionen = scheiben(seed, ziel, [woche, gespiegelt(ziel), gegenueber(ziel)]);
  return aufgabe({
    art: "tage",
    fall: `${k0}+${s}`,
    richtig: String(Math.round(ziel)),
    eingabe: "scheibe",
    optionen,
    winkel: w0,
    sonne: si * SCHRITT,
    etikett: `Gesucht: in ${n} Tagen`,
    daten: { start: k0, schritte: s, tage: n, woche: String(Math.round(woche)), sonne: si * SCHRITT },
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Finsternis oder nicht: vier Stellungen A bis D, je Neumond oder Vollmond, mit der Höhe über der Erdbahnebene

export const BUCHSTABEN = ["A", "B", "C", "D"];
/** Höhen in der Linie (unter 1,5°) und außerhalb, nah an der Grenze: Augenmaß reicht nicht, die Zahl in der Zeichnung entscheidet. */
const INNEN = [1, 1.2, 1.3];
/** Bei Vollmond liegen die Höhen in der Linie unter 1°: dann steht der Mond im Kernschatten der Erde. */
const INNEN_VOLL = [0.5, 0.8, 1];
const AUSSEN_NAH = [1.7, 1.8, 2];
const AUSSEN = [1.8, 2, 2.5, 3];
/** Wie viele Stellungen eine Finsternis ergeben, reihum über die Seeds. */
const ZAHL_IN_DER_LINIE = [2, 1, 3, 2, 0, 3, 2, 1, 3, 2];
export type FinsternisWahl = "S" | "M" | "K";
export const WAHL_TEXT: Record<FinsternisWahl, string> = {
  S: "Sonnenfinsternis",
  M: "Mondfinsternis",
  K: "keine Finsternis",
};
/** Was bei einer Stellung geschieht: Sonnenfinsternis, Mondfinsternis oder keine. */
export const wahlVon = (st: Stellung): FinsternisWahl =>
  Math.abs(st.hoehe) >= GRENZE ? "K" : st.lage === "neu" ? "S" : "M";

function finsternisAufgabe(seed: number): Task {
  const next = zufall(seed * 13 + 1);
  const k = ZAHL_IN_DER_LINIE[(seed - 1) % ZAHL_IN_DER_LINIE.length] as number;
  const wahl = <T>(l: readonly T[]): T => l[Math.floor(next() * l.length)] as T;
  for (let versuch = 0; ; versuch++) {
    const roh: Omit<Stellung, "name">[] = [];
    for (let i = 0; i < 4; i++) {
      const innen = i < k;
      const lage = next() < 0.5 ? "neu" : "voll";
      // eine Mondfinsternis im Kernschatten der Erde gibt es nur bis etwa 1°; darüber streift der Mond nur den Halbschatten
      const betrag = innen ? wahl(lage === "voll" ? INNEN_VOLL : INNEN) : i === k ? wahl(AUSSEN_NAH) : wahl(AUSSEN);
      roh.push({ lage, hoehe: (next() < 0.5 ? -1 : 1) * betrag });
    }
    // Liegen zwei oder mehr in der Linie, ist mindestens ein Neumond und ein Vollmond dabei.
    const lagen = new Set(roh.slice(0, k).map((r) => r.lage));
    if (k >= 2 && lagen.size < 2 && versuch < 50) continue;
    const stellungen = mische(next, roh).map((r, i) => ({ ...r, name: BUCHSTABEN[i] as string }));
    const richtig = stellungen.map(wahlVon).join("-");
    return aufgabe({
      art: "finsternis",
      fall: String(k),
      richtig,
      eingabe: "je",
      stellungen,
      daten: { inDerLinie: k },
    });
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Sonnenfinsternis: Wo wird es ab jetzt ganz dunkel? Der Kernschatten wandert geradeaus über „danach“ hinaus.

const ERDE_INNEN = 56;
const FAELLE_SONNE = [1, 2, 0, 1, 2];
function sonnenort(seed: number): Task {
  const next = zufall(seed * 101 + 7);
  const c = FAELLE_SONNE[(seed - 1) % FAELLE_SONNE.length] as number;
  for (let versuch = 0; ; versuch++) {
    const dS = 6 + next() * 18;
    const aS = next() * 2 * Math.PI;
    const S = { x: dS * Math.cos(aS), y: dS * Math.sin(aS) };
    // Richtung grob zur Mitte hin oder quer, damit der Weg über die Erde lang genug ist
    const aE = aS + Math.PI + (next() - 0.5) * Math.PI * 0.9;
    const e = { x: Math.cos(aE), y: Math.sin(aE) };
    const n = { x: -e.y, y: e.x };
    const D = { x: S.x + 30 * e.x, y: S.y + 30 * e.y };
    const b = S.x * e.x + S.y * e.y;
    const tMax = -b + Math.sqrt(b * b - (S.x ** 2 + S.y ** 2 - ERDE_INNEN ** 2));
    if (tMax < 60 && versuch < 400) continue;
    const auf = (t: number, q: number) => ({ x: S.x + t * e.x + q * n.x, y: S.y + t * e.y + q * n.y });
    const punkte: { x: number; y: number; art: "weg" | "nah" | "fern" }[] = [];
    const frei = (p: { x: number; y: number }) =>
      Math.hypot(p.x, p.y) <= ERDE_INNEN &&
      punkte.every((o) => Math.hypot(o.x - p.x, o.y - p.y) >= 24) &&
      Math.hypot(p.x - S.x, p.y - S.y) >= 14 &&
      Math.hypot(p.x - D.x, p.y - D.y) >= 16 &&
      // nicht unter den Namen „Halbschatten“, „Kernschatten“, „danach“
      !(Math.abs(p.x - S.x) < 48 && Math.abs(p.y - (S.y + (D.y >= S.y ? -HALB_R + 10 : HALB_R - 11))) < 12) &&
      !(Math.abs(p.y - S.y) < 11 && (D.x >= S.x ? p.x < S.x && p.x > S.x - 100 : p.x > S.x && p.x < S.x + 100)) &&
      !(Math.abs(p.x - D.x) < 40 && p.y > D.y + KERN_R - 4 && p.y < D.y + KERN_R + 26);
    const setze = (art: "weg" | "nah" | "fern", ziehe: () => { x: number; y: number }): boolean => {
      for (let i = 0; i < 300; i++) {
        const p = ziehe();
        if (frei(p)) {
          punkte.push({ ...p, art });
          return true;
        }
      }
      return false;
    };
    let ok = true;
    // auf dem Weg: einer hinter dem heutigen Halbschatten, wenn es einen gibt
    for (let i = 0; i < c && ok; i++)
      ok = setze("weg", () =>
        auf(i === 0 ? HALB_R + 4 + next() * (tMax - HALB_R - 4) : 12 + next() * (tMax - 12), (next() - 0.5) * 3),
      );
    // neben dem Weg, aber im Halbschatten, der vorbeizieht (oder jetzt schon da ist): immer einer
    ok =
      ok &&
      setze("nah", () => {
        const t = 4 + next() * (tMax - 4);
        return auf(t, (next() < 0.5 ? -1 : 1) * (13 + next() * 16));
      });
    while (ok && punkte.length < 4)
      ok = setze(next() < 0.5 ? "nah" : "fern", () => {
        if (next() < 0.5) return auf(4 + next() * tMax, (next() < 0.5 ? -1 : 1) * (13 + next() * 40));
        const r = Math.sqrt(next()) * ERDE_INNEN;
        const a = next() * 2 * Math.PI;
        return { x: r * Math.cos(a), y: r * Math.sin(a) };
      });
    if (!ok && versuch < 400) continue;
    // Abstand zum Weg prüfen: „weg“ höchstens 2 neben der Mitte, sonst mindestens 12
    const quer = (p: { x: number; y: number }) => Math.abs((p.x - S.x) * n.x + (p.y - S.y) * n.y);
    const laengs = (p: { x: number; y: number }) => (p.x - S.x) * e.x + (p.y - S.y) * e.y;
    const imWeg = (p: { x: number; y: number }) => quer(p) <= KERN_R && laengs(p) >= 0;
    if (punkte.some((p) => p.art !== "weg" && (quer(p) < 12 || (laengs(p) < 0 && quer(p) < KERN_R))) && versuch < 400)
      continue;
    const gemischt = mische(next, punkte).map((p, i) => ({ name: BUCHSTABEN[i] as string, x: p.x, y: p.y }));
    const treffer = gemischt.filter(imWeg).map((p) => p.name);
    return aufgabe({
      art: "sonnenort",
      fall: String(treffer.length),
      richtig: menge(treffer),
      eingabe: "mehrfach",
      optionen: gemischt.map((p) => ({ wert: p.name, text: `Ort ${p.name}`, winkel: 0 })),
      schatten: S,
      danach: D,
      punkte: gemischt,
      daten: { orte: treffer.length },
    });
  }
}
/** Die Antwort einer Mehrfachwahl, geordnet: „A,C“ oder „keine“. */
const menge = (buchstaben: string[]): string => (buchstaben.length === 0 ? "keine" : [...buchstaben].sort().join(","));
/** Ob ein Ort jetzt im Halbschatten oder Kernschatten liegt. */
const jetztImSchatten = (t: Task, p: Punkt): boolean => Math.hypot(p.x - t.schatten.x, p.y - t.schatten.y) <= HALB_R;
/** Ob der Halbschatten auf seinem Weg ab jetzt über den Ort zieht. */
const halbZiehtVorbei = (t: Task, p: Punkt): boolean => {
  const l = Math.hypot(t.danach.x - t.schatten.x, t.danach.y - t.schatten.y) || 1;
  const e = { x: (t.danach.x - t.schatten.x) / l, y: (t.danach.y - t.schatten.y) / l };
  const laengs = (p.x - t.schatten.x) * e.x + (p.y - t.schatten.y) * e.y;
  const quer = Math.abs(-(p.x - t.schatten.x) * e.y + (p.y - t.schatten.y) * e.x);
  return (laengs >= 0 && quer <= HALB_R) || jetztImSchatten(t, p);
};

// ---------------------------------------------------------------------------------------------------------------
// Mondfinsternis: Von wie vielen Orten sieht man sie? Die Nachtseite ist nicht eingezeichnet, die Sonne wechselt.

export const MOND_ERDE_R = 44;
const ZAHL_NACHT = [2, 0, 3, 1, 4, 3, 1, 2, 4, 0];
function mondort(seed: number): Task {
  const next = zufall(seed * 211 + 9);
  const nacht = ZAHL_NACHT[(seed - 1) % ZAHL_NACHT.length] as number;
  // die Sonne nie links wie im Beispiel der Seite: sonst reicht „die Nachtseite ist rechts“
  const sonne = (1 + ((seed - 1) % 7)) * SCHRITT;
  for (let versuch = 0; ; versuch++) {
    // Winkel vom Mond aus: Nachtseite |δ| ≤ 65°, Tagseite 115° ≤ |δ| ≤ 180°; um ±90° steht der Name „Erde“
    // gleichmäßig in Fächer verteilt, mit etwas Zufall: so bleiben immer mindestens 40° Abstand
    const deltas: number[] = [];
    const faecher = (n: number, von: number, bis: number): void => {
      const b = (bis - von) / n;
      for (let i = 0; i < n; i++) deltas.push(von + b * (i + 0.5) + (next() - 0.5) * Math.max(0, b - 40));
    };
    // Nachtseite: immer ein Ort mehr als 45° vom Mond weg (sonst reicht „nur die Orte direkt zum Mond hin“)
    const z = (a: number, b: number) => a + next() * (b - a);
    const seite = next() < 0.5 ? -1 : 1;
    const nachtOrte: number[][] = [
      [],
      [seite * z(48, 65)],
      [seite * z(48, 65), -seite * z(-10, 15)],
      [-z(50, 62), z(-5, 5), z(50, 62)],
      [-z(62, 68), -z(19, 25), z(19, 25), z(62, 68)],
    ];
    deltas.push(...(nachtOrte[nacht] as number[]));
    faecher(4 - nacht, 115, 245);
    const sortiert = [...deltas].sort((a, b) => a - b);
    // mindestens 30° auseinander, auch über ±180° hinweg: Die Buchstaben stehen sonst übereinander
    const abstand =
      sortiert.every((d, i) => i === 0 || d - (sortiert[i - 1] as number) >= 30) &&
      360 + (sortiert[0] as number) - (sortiert[sortiert.length - 1] as number) >= 30;
    if (!abstand && versuch < 2000) continue;
    const orte = mische(next, deltas).map((d, i) => {
      const p = bahnPunkt(sonne + 180 + d, MOND_ERDE_R);
      return { name: BUCHSTABEN[i] as string, x: p.x, y: p.y, d };
    });
    return aufgabe({
      art: "mondort",
      fall: String(nacht),
      richtig: nacht,
      eingabe: "zahl",
      sonne,
      punkte: orte.map((o) => ({ name: o.name, x: o.x, y: o.y })),
      daten: { nacht, sonne, deltas: orte.map((o) => Math.round(o.d)).join(",") },
    });
  }
}
/** Der Winkel eines Punkts in der Zeichnung in Grad, gegen den Uhrzeigersinn von links (wie bahnPunkt). */
export const winkelVon = (p: { x: number; y: number }): number => norm((Math.atan2(p.y, -p.x) * 180) / Math.PI);
/** Ob ein Ort der Mondfinsternis-Aufgabe auf der Nachtseite liegt (vom Mond aus gesehen höchstens 90° weg). */
export const aufNachtseite = (t: Task, p: Punkt): boolean => {
  const m = bahnPunkt(t.sonne + 180, 1);
  return p.x * m.x + p.y * m.y > 0;
};

export function generate(seed: number, props: Props): Task {
  switch (props.art) {
    case "marke":
      return marke(seed);
    case "scheibe":
      return scheibe(seed);
    case "tage":
      return tage(seed);
    case "finsternis":
      return finsternisAufgabe(seed);
    case "sonnenort":
      return sonnenort(seed);
    default:
      return mondort(seed);
  }
}

const ordne = (a: Answer): Answer =>
  typeof a === "string" && a.includes(",")
    ? a
        .split(",")
        .map((x) => x.trim())
        .sort()
        .join(",")
    : a;
/** Ob die Antwort richtig ist. */
export const check = (task: Task, answer: Answer): boolean => ordne(answer) === task.richtig;

export const solution = (task: Task): Answer => task.richtig;

export function wrong(task: Task): Answer {
  switch (task.art) {
    case "marke":
      return ((Number(task.richtig) + 3) % MARKEN) + 1;
    case "mondort":
      return (Number(task.richtig) + 1) % 5;
    case "finsternis":
      return task.stellungen.map((s) => (s.lage === "neu" ? "S" : "M")).join("-") === task.richtig
        ? task.stellungen.map(() => "K").join("-")
        : task.stellungen.map((s) => (s.lage === "neu" ? "S" : "M")).join("-");
    case "sonnenort":
      return task.richtig === "keine" ? "A" : "keine";
    default:
      return (task.optionen.map((o) => o.wert).find((w) => w !== task.richtig) ?? "0") as Answer;
  }
}

/**
 * Alle Antworten, die ein Mensch nach einer Alltagsregel gibt, ohne die Seite. Der erste Eintrag ist `naiv`.
 * marke/scheibe: Tabelle ohne Blick auf die Sonne („Marke 1 ist Neumond“), Erdschatten macht die Phase, Seiten
 * vertauscht. tage: eine Marke je Woche, Erdschatten. finsternis: jeder Neumond und Vollmond, nur genau auf der Linie,
 * Grenze nach Augenmaß (3°), Sonne und Mond vertauscht, alles in der Nähe heißt Sonnenfinsternis. sonnenort: wo der
 * Schatten irgendwann hinkommt, wo jetzt Schatten ist, der Ort am nächsten an der Mitte. mondort: ein schmaler Streifen
 * wie bei der Sonnenfinsternis, die Tagseite, alle, nur die Orte direkt zum Mond hin, die Nachtseite rechts wie im
 * Beispiel der Seite.
 */
export function naivAlle(task: Task): Answer[] {
  const w = task.winkel;
  const s = task.sonne;
  switch (task.art) {
    case "marke":
      return [Math.round(w / SCHRITT) + 1, nummerBei(s, gegenueber(w)), nummerBei(s, gespiegelt(w))];
    case "scheibe":
      return [String(task.daten["tabelle"]), String(Math.round(gegenueber(w))), String(Math.round(gespiegelt(w)))];
    case "tage":
      return [String(task.daten["woche"]), String(Math.round(gegenueber(Number(task.richtig))))];
    case "finsternis": {
      const je = (f: (st: Stellung) => FinsternisWahl) => task.stellungen.map(f).join("-");
      const art = (st: Stellung): FinsternisWahl => (st.lage === "neu" ? "S" : "M");
      return [
        je(art),
        je((st) => (st.hoehe === 0 ? art(st) : "K")),
        je((st) => (Math.abs(st.hoehe) <= 3 ? art(st) : "K")),
        je((st) => (wahlVon(st) === "S" ? "M" : wahlVon(st) === "M" ? "S" : "K")),
        je((st) => (Math.abs(st.hoehe) < GRENZE ? "S" : "K")),
        // nach Augenmaß: der Mond berührt die Erdbahnebene (Mondradius 5 bei 7,8 Bildpunkten je Grad)
        je((st) => (Math.abs(st.hoehe) * 7.8 <= 5 ? art(st) : "K")),
      ];
    }
    case "sonnenort": {
      const naechster = [...task.punkte].sort(
        (a, b) =>
          Math.hypot(a.x - task.schatten.x, a.y - task.schatten.y) -
          Math.hypot(b.x - task.schatten.x, b.y - task.schatten.y),
      )[0];
      return [
        menge(task.punkte.filter((p) => halbZiehtVorbei(task, p)).map((p) => p.name)),
        menge(task.punkte.filter((p) => jetztImSchatten(task, p)).map((p) => p.name)),
        naechster?.name ?? "A",
      ];
    }
    default: {
      const nacht = task.punkte.filter((p) => aufNachtseite(task, p)).length;
      const m = bahnPunkt(s + 180, 1);
      const nah = task.punkte.filter((p) => (p.x * m.x + p.y * m.y) / MOND_ERDE_R > Math.cos(Math.PI / 4)).length;
      return [1, 4 - nacht, 4, nah, task.punkte.filter((p) => p.x > 0).length];
    }
  }
}
export const naiv = (task: Task): Answer => naivAlle(task)[0] as Answer;

const SCHEIBE_ERDSCHATTEN =
  "Du hast den Mond dorthin gestellt, wo der Erdschatten die Phase machen würde. Die Phasen kommen aber nicht vom Erdschatten: Die Sonne beleuchtet immer die Hälfte des Monds, die zu ihr zeigt. Prüfe, wie viel von dieser hellen Hälfte die Erde sieht.";
const SPIEGEL =
  "Bei dieser Antwort ist die Scheibe auf der falschen Seite hell. Der Mond läuft gegen den Uhrzeigersinn um die Erde. Prüfe, welche Seite zuerst hell wird, wenn er von Neumond aus weiterläuft.";
const TABELLE =
  "Du hast gezählt, als stünde die Sonne links wie oben auf der Seite. Hier scheint sie aus einer anderen Richtung. Such zuerst die Stelle der Bahn zwischen Erde und Sonne: Dort ist Neumond. Zähle von dort aus gegen den Uhrzeigersinn.";

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const alle = naivAlle(task);
  switch (task.art) {
    case "marke":
      if (answer === alle[1]) return SCHEIBE_ERDSCHATTEN;
      if (answer === alle[0]) return TABELLE;
      if (answer === alle[2]) return SPIEGEL;
      return "Such zuerst die Stelle der Bahn zwischen Erde und Sonne: Dort ist Neumond. Stell dir dann vor, du stehst auf der Erde und schaust zum Mond an deiner Marke. Wie viel von seiner hellen Hälfte siehst du, und auf welcher Seite?";
    case "scheibe":
      if (answer === alle[1]) return SCHEIBE_ERDSCHATTEN;
      if (answer === alle[0]) return TABELLE;
      if (answer === alle[2]) return SPIEGEL;
      return "Such zuerst die Stelle der Bahn zwischen Erde und Sonne: Dort ist Neumond. Zähle, wie viele Marken der Mond von dort aus gegen den Uhrzeigersinn weiter steht, und lies in der Tabelle die Scheibe ab.";
    case "tage":
      if (answer === alle[0])
        return "Du hast eine Marke je Woche gezählt. So lange braucht der Mond nicht von einer Marke zur nächsten. Rechne aus, wie viele Tage eine Marke dauert: Wie lange braucht der Mond für die ganze Bahn, und wie viele Marken hat sie?";
      if (answer === alle[1]) return SCHEIBE_ERDSCHATTEN;
      return "Rechne zuerst, um wie viele Marken der Mond in dieser Zeit weiterläuft. Lies dann an der Scheibe von heute ab, wo er steht, und von dort aus, welche Scheibe dazugehört.";
    case "finsternis": {
      const a = String(answer).split("-");
      const r = String(task.richtig).split("-");
      if (a.length !== 4 || a.some((x) => x !== "S" && x !== "M" && x !== "K"))
        return "Es fehlt noch etwas: Wähle für jede der vier Stellungen A bis D eine Antwort.";
      const falscheArt = task.stellungen.some(
        (st, i) => (a[i] === "S" && st.lage === "voll") || (a[i] === "M" && st.lage === "neu"),
      );
      if (falscheArt)
        return "Bei mindestens einer Stellung passt die Art der Finsternis nicht. Schau, wer in der Mitte steht: Steht der Mond zwischen Sonne und Erde, ist Neumond. Steht die Erde zwischen Sonne und Mond, ist Vollmond. Lies im Kasten „Merke“, welche Finsternis wozu gehört.";
      const zuViel = a.some((x, i) => x !== "K" && r[i] === "K");
      if (zuViel)
        return "Bei mindestens einer Stellung liegt der Mond zu weit über oder unter der Erdbahnebene. Dann geht der Schatten vorbei. Vergleiche jede Gradzahl mit der Grenze im Kasten „Merke“.";
      return "Bei mindestens einer Stellung hast du eine Finsternis übersehen. Auch etwas über oder unter der Erdbahnebene trifft der Schatten noch. Vergleiche jede Gradzahl mit der Grenze im Kasten „Merke“.";
    }
    case "sonnenort": {
      if (answer === "keine")
        return "Der Kernschatten wandert weiter. Verlängere in Gedanken die Linie von jetzt über „danach“ bis zum Rand der Erde: Liegt ein Ort auf diesem schmalen Weg?";
      const gewaehlt = String(answer).split(",");
      const richtige = String(task.richtig).split(",");
      if (gewaehlt.every((g) => richtige.includes(g)))
        return "Ein Teil stimmt, aber es fehlt noch ein Ort. Prüfe jeden Ort: Liegt er genau auf dem Weg des Kernschattens, von jetzt über „danach“ geradeaus weiter bis zum Rand der Erde?";
      if (answer === alle[0] || answer === alle[1])
        return "Du hast auch Orte gewählt, über die nur der Halbschatten zieht. Dort verdeckt der Mond die Sonne nur zum Teil. Ganz dunkel wird es nur im Kernschatten, und der ist schmal.";
      const hinter = task.punkte.some((p) => gewaehlt.includes(p.name) && !halbZiehtVorbei(task, p));
      if (hinter)
        return "Mindestens einen deiner Orte erreicht der Schatten gar nicht. Prüfe, in welche Richtung der Kernschatten wandert.";
      return "Prüfe jeden Ort: Liegt er genau auf dem Weg des Kernschattens, von jetzt über „danach“ geradeaus weiter? Nur dort wird es ganz dunkel.";
    }
    default:
      if (answer === 1)
        return "Bei der Sonnenfinsternis sieht man die Finsternis nur in einem schmalen Streifen. Bei der Mondfinsternis ist das anders: Der Mond ist von jedem Ort aus zu sehen, an dem er über dem Horizont steht. Welche Orte sind das?";
      if (answer === alle[1])
        return "Du hast die Orte gezählt, die zur Sonne zeigen. Dort ist Tag, und der Mond steht hinter der Erde unter dem Horizont. Prüfe, welche Orte von der Sonne weg zeigen.";
      return "Der Mond steht hinter der Erde, von der Sonne aus gesehen. Prüfe für jeden Ort, ob er zur Sonne hin oder von ihr weg zeigt. Nur von der Seite weg von der Sonne steht der Mond über dem Horizont.";
  }
}

const ZAHL = (n: number) => zahl(n);
const hoeheText = (h: number): string =>
  h === 0 ? "in der Erdbahnebene" : `${zahl(Math.abs(h), 1)}° ${h > 0 ? "darüber" : "darunter"}`;
/** Was die Zeichnung zeigt, in Worten (der Text ohne JavaScript und für Bildschirmleser), ohne die Lösung. */
const beschreibung = (task: Task): string => {
  const sonne = `Die Sonne steht ${richtungText(task.sonne)}.`;
  const marken = "Marke 1 liegt links, die Nummern laufen gegen den Uhrzeigersinn bis 8.";
  switch (task.art) {
    case "marke":
      return `Leas Foto: Scheibe ${scheibenText(task.winkel)}. ${sonne} ${marken}`;
    case "scheibe":
      return `Der Mond steht an Marke ${String(task.daten["marke"])}. ${sonne} ${marken}`;
    case "tage":
      return `Heute: Scheibe ${scheibenText(task.winkel)}, der Mond an Marke ${nummerBei(task.sonne, task.winkel)}. ${sonne} ${marken} Gesucht: in ${ZAHL(Number(task.daten["tage"]))} Tagen.`;
    case "finsternis":
      return task.stellungen
        .map(
          (st) =>
            `Stellung ${st.name}: ${st.lage === "neu" ? "der Mond zwischen Sonne und Erde" : "der Mond hinter der Erde"}, ${hoeheText(st.hoehe)}.`,
        )
        .join(" ");
    case "sonnenort": {
      const lage = (p: { x: number; y: number }) => `${Math.round(p.x)} nach rechts, ${Math.round(-p.y)} nach oben`;
      const orte = task.punkte.map((p) => `Ort ${p.name}: ${lage(p)}`).join("; ");
      return `Erdscheibe mit Radius ${ERDE_INNEN + 14}, die Mitte bei 0. Mitte des Kernschattens jetzt: ${lage(task.schatten)}; danach: ${lage(task.danach)}. Radius Kernschatten ${KERN_R}, Halbschatten ${HALB_R}. ${orte}.`;
    }
    default: {
      const orte = task.punkte
        .map((p) => {
          const a = Math.round(winkelVon(p));
          return `Ort ${p.name}: ${richtungText(Math.round(a / SCHRITT) * SCHRITT)} am Rand (${a}°)`;
        })
        .join("; ");
      return `Die Erde von oben. Die Sonne steht ${richtungText(task.sonne)}, der Mond auf der anderen Seite im Schatten der Erde. ${orte}. Winkel gegen den Uhrzeigersinn, 0° ist links.`;
    }
  }
};

export const show = (answer: Answer, task?: Task, _props?: Props, _lang?: string): string => {
  if (task?.art === "mondort") return answer === 1 ? "1 Ort" : `${answer} Orte`;
  if (task?.art === "marke") return `Marke ${answer}`;
  if (task?.art === "finsternis")
    return String(answer)
      .split("-")
      .map((x, i) => `${BUCHSTABEN[i]}: ${WAHL_TEXT[x as FinsternisWahl] ?? x}`)
      .join(", ");
  if (task?.art === "sonnenort")
    return answer === "keine"
      ? "kein Ort"
      : String(answer).includes(",")
        ? `Orte ${String(answer)}`
        : `Ort ${String(answer)}`;
  const o = task?.optionen.find((x) => x.wert === answer);
  return o ? `Scheibe ${o.text}` : String(answer);
};

export function describe(task: Task, props: Props, _lang: string): { task: string; solution: string } {
  return { task: `${props.frage} ${beschreibung(task)}`, solution: show(task.richtig, task) };
}

export const template = (props: Props, _l: string): string => `${props.frage} {angaben}`;

export function params(task: Task, _props: Props, _l: string): Record<string, string | number> {
  return { angaben: beschreibung(task) };
}

/** Je Eintrag von about.mistakes die Antwort, die dieser Fehler gibt: nur der Eintrag der Art dieser Aufgabe. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  const n = naiv(task);
  const gilt = !check(task, n);
  return ARTEN.map((art) => (art === task.art && gilt ? n : undefined));
}

const ABOUT: Record<Art, { task: string; mistake: string }> = {
  marke: {
    task: "Scheibe auf Leas Foto, Sonne aus einer Richtung: auf welche Marke gehört der Mond?",
    mistake: "Zeile der Tabelle genommen, als stünde die Sonne links.",
  },
  scheibe: {
    task: "Mond an einer Marke, Sonne aus einer Richtung: welche Scheibe?",
    mistake: "Zeile der Tabelle genommen, als stünde die Sonne links.",
  },
  tage: { task: "Scheibe von heute und Tage: welche Scheibe später?", mistake: "Eine Marke je Woche statt 3,7 Tage." },
  finsternis: {
    task: "Vier Stellungen mit Höhe über der Erdbahnebene: je Sonnenfinsternis, Mondfinsternis oder keine?",
    mistake: "Jeder Neumond eine Sonnenfinsternis, jeder Vollmond eine Mondfinsternis.",
  },
  sonnenort: {
    task: "Kernschatten jetzt und danach: an welchen Orten wird es ab jetzt ganz dunkel?",
    mistake: "Alle Orte, über die der Schatten zieht, auch nur der Halbschatten.",
  },
  mondort: {
    task: "Erde mit vier Orten, Sonne aus einer Richtung: von wie vielen Orten sieht man die Mondfinsternis?",
    mistake: "Nur ein Ort, wie der schmale Streifen bei der Sonnenfinsternis.",
  },
};

export const about = {
  task: ARTEN.map((a) => ABOUT[a].task).join(" Oder: "),
  answer:
    "Eine Marke, eine Scheibe, je Stellung eine Finsternis, Orte ankreuzen oder eine Zahl wählen; danach „Prüfen“.",
  correct: "Richtig ist, was die Rechnung aus Mond.ts für die gezeigte Zeichnung ergibt.",
  mistakes: ARTEN.map((a) => ABOUT[a].mistake),
};
