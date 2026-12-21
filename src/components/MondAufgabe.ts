// Die Logik von MondAufgabe.vue: Aufgaben zur Mondbahn. Rein und deterministisch: gleicher Seed, gleiche Aufgabe. Die
// Prüfung rechnet mit Mond.ts, wie die Anzeige (Mondbahn.vue). Die Zahlen einer Aufgabe stehen in der Zeichnung (Stellung,
// Marken, Seitenansicht), nicht im Aufgabentext.
import { mische, zahl, zufall } from "./Licht.ts";
import {
  GRENZE,
  HALB_R,
  MARKEN,
  SCHRITT,
  TAGE_PRO_MARKE,
  anteil,
  finsternis,
  hellSeite,
  hoeheGrad,
  markeVon,
  markenWinkel,
  mondSchatten,
  norm,
  siehtVollmond,
} from "./Mond.ts";
import type { Schatten } from "./Mond.ts";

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

export interface Task {
  art: Art;
  fall: string;
  richtig: Answer;
  /** Wie die Lernenden antworten: Marke wählen, Scheibe wählen, Text wählen, Zahl wählen. */
  eingabe: "marke" | "scheibe" | "wahl" | "zahl";
  optionen: Option[];
  /** Die Stellung des Monds in der Zeichnung in Grad (bei „marke“ die Stellung, die die Lernenden suchen). */
  winkel: number;
  /** Monate nach einer Finsternis am Knoten (Seitenansicht). */
  monate: number;
  /** Die Beschriftung der Marken. */
  markenNamen: string[];
  /** Die Zeile unter der Draufsicht. */
  etikett: string;
  /** Ob die Zeichnung die Mondscheibe der Stellung zeigt. */
  scheibe: boolean;
  /** Der zweite Satz der Frage. */
  zusatz: string;
  /** Lage des Mondschattens auf der Erdscheibe und die Orte (sonnenort, mondort). */
  schatten: { x: number; y: number };
  punkte: Punkt[];
  /** Die Zahlen der Aufgabe für den Tutor und die Rückmeldung. */
  daten: Record<string, number | string>;
}

const leer: Task = {
  art: "marke",
  fall: "",
  richtig: 0,
  eingabe: "wahl",
  optionen: [],
  winkel: 0,
  monate: 0,
  markenNamen: [],
  etikett: "",
  scheibe: false,
  zusatz: "",
  schatten: { x: 0, y: 0 },
  punkte: [],
  daten: {},
};
const aufgabe = (teil: Partial<Task>): Task => ({ ...leer, ...teil });

/** Die Scheibe in Worten, für die Antwort „Welche Scheibe?“ und den Text ohne JavaScript. */
export function scheibenText(w: number): string {
  const s = hellSeite(w);
  if (s === "neu") return "ganz dunkel";
  if (s === "voll") return "ganz hell";
  const teil = anteil(w) < 0.3 ? "Sichel" : anteil(w) < 0.7 ? "halb" : "fast voll";
  return `${teil}, ${s === "rechts" ? "rechts" : "links"} hell`;
}

/** Der Rhythmus der Aufgaben eines Seeds: gleichmäßig durch eine Liste, damit alle Fälle vorkommen. */
const reihum = <T>(seed: number, liste: readonly T[]): T => liste[(seed - 1) % liste.length] as T;

// ---------------------------------------------------------------------------------------------------------------
// Scheiben als Antworten

/** Die Auswahl von vier verschiedenen Scheiben: die richtige, dazu die Fehler, dann Nachbarn. */
function scheiben(seed: number, richtig: number, fehler: number[]): Option[] {
  const next = zufall(seed * 31 + 5);
  const nachbarn = [richtig + SCHRITT, richtig - SCHRITT, richtig + 2 * SCHRITT, richtig - 2 * SCHRITT];
  const winkel: number[] = [norm(richtig)];
  for (const w of [...fehler, ...nachbarn]) {
    const n = norm(w);
    if (winkel.length < 4 && !winkel.some((x) => Math.abs(x - n) < 1e-6)) winkel.push(n);
  }
  return mische(next, winkel).map((w) => ({ wert: String(Math.round(w)), text: scheibenText(w), winkel: w }));
}
const gespiegelt = (w: number): number => norm(360 - w);
const gegenueber = (w: number): number => norm(w + 180);

// ---------------------------------------------------------------------------------------------------------------
// Mond auf die Bahn stellen: die Scheibe ist gegeben, gesucht ist die Marke

function marke(seed: number): Task {
  const next = zufall(seed * 17 + 3);
  const k = reihum(seed, ORDNUNG_MARKE);
  const versatz = Math.floor(next() * MARKEN);
  const richtung = next() < 0.5 ? 1 : -1; // die Nummern laufen gegen oder mit dem Uhrzeigersinn
  const nummer = (i: number) => ((((richtung * i + versatz) % MARKEN) + MARKEN) % MARKEN) + 1;
  const beschriftung = Array.from({ length: MARKEN }, (_, i) => String(nummer(i)));
  return aufgabe({
    art: "marke",
    fall: String(k),
    richtig: nummer(k),
    eingabe: "marke",
    winkel: markenWinkel(k),
    markenNamen: beschriftung,
    daten: { marke: k, versatz, richtung },
  });
}
const ORDNUNG_MARKE = mische(zufall(11), [0, 1, 2, 3, 4, 5, 6, 7]);
/** Die Nummer der Marke, die zur Stellung `w` gehört, in der Aufgabe. */
export const nummerVon = (task: Task, w: number): number =>
  ((((Number(task.daten["richtung"]) * markeVon(w) + Number(task.daten["versatz"])) % MARKEN) + MARKEN) % MARKEN) + 1;
/** Die Marke (0 bis 7, von Neumond aus gegen den Uhrzeigersinn) zu einer Nummer der Aufgabe. */
export const markeVonNummer = (task: Task, n: number): number =>
  ((((n - 1 - Number(task.daten["versatz"])) * Number(task.daten["richtung"])) % MARKEN) + MARKEN) % MARKEN;

// ---------------------------------------------------------------------------------------------------------------
// Die Scheibe vorhersagen: der Mond steht an einer Marke

const ORDNUNG_SCHEIBE = mische(zufall(23), [0, 1, 2, 3, 4, 5, 6, 7]);
function scheibe(seed: number): Task {
  const k = reihum(seed, ORDNUNG_SCHEIBE);
  const w = markenWinkel(k);
  const optionen = scheiben(seed, w, [gespiegelt(w), gegenueber(w), gegenueber(gespiegelt(w))]);
  return aufgabe({
    art: "scheibe",
    fall: String(k),
    richtig: String(Math.round(w)),
    eingabe: "scheibe",
    optionen,
    winkel: w,
    daten: { marke: k },
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Nach n Tagen: ganze Marken-Schritte, die Tage stehen in der Zeichnung

/** Die Tage zu den Schritten 2 bis 7 (gerundete Vielfache von 3,7 Tagen). Schritt 1 fehlt: Da ergäbe auch „eine Marke je Woche“ das Richtige. */
const SCHRITTE: readonly [number, number][] = [2, 3, 4, 5, 6, 7].map(
  (s) => [s, Math.round(s * TAGE_PRO_MARKE)] as [number, number],
);
const ORDNUNG_TAGE = mische(
  zufall(29),
  Array.from({ length: 8 * SCHRITTE.length }, (_, i) => i),
);
/** Der naive Löser rechnet eine Marke je Woche. */
export const WOCHE = 7;
function tage(seed: number): Task {
  const i = reihum(seed, ORDNUNG_TAGE);
  const k0 = i % 8;
  const [s, n] = SCHRITTE[Math.floor(i / 8)] as [number, number];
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
    scheibe: true,
    etikett: `Gesucht: in ${n} Tagen`,
    daten: { start: k0, schritte: s, tage: n, woche: String(Math.round(woche)) },
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Finsternis oder nicht: Draufsicht und Seitenansicht

/** Alle Stellungen (Neumond oder Vollmond, Monate nach der Finsternis), die sich in der Zeichnung eindeutig lesen lassen. */
export const STELLUNGEN: { winkel: number; monate: number }[] = [];
for (let m = 0; m <= 12; m++)
  for (const w of [0, 180]) {
    // zu nah an der Grenze des Finsternis-Bereichs: in der Zeichnung nicht zu entscheiden
    if (Math.abs(Math.abs(hoeheGrad(w, m)) - GRENZE) >= 0.3) STELLUNGEN.push({ winkel: w, monate: m });
  }
const ORDNUNG_FINSTERNIS = mische(zufall(41), STELLUNGEN);
const FINSTERNIS_TEXT: Record<string, string> = {
  sonne: "Sonnenfinsternis: Mond liegt in der Linie",
  mond: "Mondfinsternis: Mond liegt in der Linie",
  hoch: "Keine Finsternis: Mond liegt zu weit oben",
  tief: "Keine Finsternis: Mond liegt zu weit unten",
};
/** Was in der Zeichnung wirklich geschieht. */
export function finsternisWert(winkel: number, monate: number): string {
  const f = finsternis(winkel, monate);
  if (f !== "keine") return f;
  return hoeheGrad(winkel, monate) > 0 ? "hoch" : "tief";
}
function finsternisAufgabe(seed: number): Task {
  const next = zufall(seed * 13 + 1);
  const s = reihum(seed, ORDNUNG_FINSTERNIS);
  const richtig = finsternisWert(s.winkel, s.monate);
  const optionen = mische(next, ["sonne", "mond", "hoch", "tief"]).map((wert) => ({
    wert,
    text: FINSTERNIS_TEXT[wert] as string,
    winkel: s.winkel,
  }));
  return aufgabe({
    art: "finsternis",
    fall: richtig,
    richtig,
    eingabe: "wahl",
    optionen,
    winkel: s.winkel,
    monate: s.monate,
    daten: { winkel: s.winkel, monate: s.monate },
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Wo auf der Erde: Orte im Mondschatten (Sonnenfinsternis) und Orte auf der Nachtseite (Mondfinsternis)

const BUCHSTABEN = ["A", "B", "C", "D"];
const FAELLE_SONNE = ["partiell", "keine", "total", "partiell", "keine"] as const;
type FallSonne = (typeof FAELLE_SONNE)[number];
const ZUSATZ_SONNE: Record<FallSonne, string> = {
  partiell: "Gesucht ist der Ort, an dem der Mond die Sonne nur zum Teil verdeckt.",
  total: "Gesucht ist der Ort, an dem der Mond die Sonne ganz verdeckt.",
  keine: "Gesucht ist der Ort, an dem man von der Finsternis nichts bemerkt.",
};
const GESUCHT: Record<FallSonne, Schatten> = { partiell: "halb", total: "kern", keine: "keiner" };

function sonnenort(seed: number): Task {
  const next = zufall(seed * 101 + 7);
  const fall = reihum(seed, FAELLE_SONNE);
  const dS = 6 + next() * 24;
  const aS = next() * 2 * Math.PI;
  const schatten = { x: dS * Math.cos(aS), y: dS * Math.sin(aS) };
  const klassen: Schatten[] =
    fall === "keine" ? ["kern", "halb", "halb", "keiner"] : ["kern", "halb", "keiner", "keiner"];
  const punkte: { x: number; y: number }[] = [];
  const passt = (k: Schatten, x: number, y: number): boolean => {
    const d = Math.hypot(x - schatten.x, y - schatten.y);
    if (k === "kern") return d <= 3;
    if (k === "halb") return d >= 24 && d <= HALB_R - 5;
    return d >= 44;
  };
  for (const k of klassen) {
    let p: { x: number; y: number } | undefined;
    for (let versuch = 0; versuch < 4000 && p === undefined; versuch++) {
      const a = next() * 2 * Math.PI;
      const r = k === "kern" ? next() * 3 : 8 + Math.sqrt(next()) * 50;
      const c =
        k === "kern"
          ? { x: schatten.x + r * Math.cos(a), y: schatten.y + r * Math.sin(a) }
          : { x: r * Math.cos(a), y: r * Math.sin(a) };
      if (Math.hypot(c.x, c.y) > 58 || !passt(k, c.x, c.y)) continue;
      if (punkte.some((q) => Math.hypot(q.x - c.x, q.y - c.y) < 24)) continue;
      p = c;
    }
    punkte.push(p ?? { x: 0, y: 0 });
  }
  const gemischt = mische(
    next,
    punkte.map((p, i) => ({ ...p, klasse: klassen[i] as Schatten })),
  );
  const orte: Punkt[] = gemischt.map((p, i) => ({ name: BUCHSTABEN[i] as string, x: p.x, y: p.y }));
  const gesucht = GESUCHT[fall];
  const richtig = gemischt.findIndex((p) => p.klasse === gesucht);
  return aufgabe({
    art: "sonnenort",
    fall,
    richtig: BUCHSTABEN[richtig] as string,
    eingabe: "wahl",
    optionen: orte.map((o) => ({ wert: o.name, text: `Ort ${o.name}`, winkel: 0 })),
    zusatz: ZUSATZ_SONNE[fall],
    schatten,
    punkte: orte,
    daten: { fall, schattenX: Math.round(schatten.x), schattenY: Math.round(schatten.y) },
  });
}
/** In welchem Schatten der Ort `name` liegt (für Rückmeldung und Tests). */
export const schattenVon = (task: Task, name: string): Schatten => {
  const p = task.punkte.find((o) => o.name === name);
  return p ? mondSchatten(p.x, p.y, task.schatten.x, task.schatten.y) : "keiner";
};

/** Die Orte der Mondfinsternis-Aufgabe: Das Lot unter dem Winkel (Grad, 0 = zur Seite des Monds), der Punkt am Rand. */
export const MOND_ERDE = { x: 120, y: 100, r: 44 };
const ORDNUNG_MOND = [3, 2, 4, 2, 3];
function mondort(seed: number): Task {
  const next = zufall(seed * 211 + 9);
  const nacht = reihum(seed, ORDNUNG_MOND);
  const winkel: number[] = [];
  // auf der Nachtseite (Lot nach rechts, −72° bis 72°) und auf der Tagseite (108° bis 252°): in gleichen Fächern, mit Abstand
  const faecher = (n: number, von: number, bis: number): void => {
    const b = (bis - von) / n;
    for (let i = 0; i < n; i++) winkel.push(von + b * (i + 0.5) + (next() - 0.5) * Math.max(0, b - 30));
  };
  faecher(nacht, -72, 72);
  faecher(4 - nacht, 108, 252);
  const orte = mische(next, winkel).map((a, i) => ({
    name: BUCHSTABEN[i] as string,
    x: MOND_ERDE.r * Math.cos((a * Math.PI) / 180),
    y: -MOND_ERDE.r * Math.sin((a * Math.PI) / 180),
    lot: a,
  }));
  return aufgabe({
    art: "mondort",
    fall: String(nacht),
    richtig: orte.filter((o) => siehtVollmond(o.lot)).length,
    eingabe: "zahl",
    zusatz: "Der Mond steht ganz im Schatten der Erde. An wie vielen der vier Orte steht er über dem Horizont?",
    punkte: orte.map((o) => ({ name: o.name, x: o.x, y: o.y })),
    daten: { nacht },
  });
}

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

/** Ob die Antwort richtig ist. */
export const check = (task: Task, answer: Answer): boolean => answer === task.richtig;

export const solution = (task: Task): Answer => task.richtig;

export function wrong(task: Task): Answer {
  if (typeof task.richtig === "number")
    return task.art === "mondort" ? (task.richtig + 1) % 5 : (task.richtig % MARKEN) + 1;
  return (task.optionen.map((o) => o.wert).find((w) => w !== task.richtig) ?? "A") as Answer;
}

/**
 * Die Antwort, die ein Mensch nach einer Alltagsregel gibt, ohne die Seite: Der Erdschatten macht die Phasen (die Marke
 * und die Scheibe liegen dann gegenüber), der Mond kommt eine Marke je Woche weiter, in einer Reihe heißt Finsternis,
 * der dunkelste Ort ist der Ort mit dem Schatten, und die Mondfinsternis sieht man nur in einem schmalen Streifen.
 */
export function naiv(task: Task): Answer {
  switch (task.art) {
    case "marke":
      return nummerVon(task, task.winkel + 180);
    case "scheibe":
      return String(Math.round(gegenueber(task.winkel)));
    case "tage":
      return String(task.daten["woche"]);
    case "finsternis":
      return task.winkel === 0 ? "sonne" : "mond";
    case "sonnenort": {
      // der Ort, der dem Zentrum des Mondschattens am nächsten liegt: der dunkelste
      const naechster = [...task.punkte].sort(
        (a, b) =>
          Math.hypot(a.x - task.schatten.x, a.y - task.schatten.y) -
          Math.hypot(b.x - task.schatten.x, b.y - task.schatten.y),
      )[0];
      return naechster?.name ?? "A";
    }
    default:
      return 1;
  }
}

const SCHEIBE_ERDSCHATTEN =
  "Du hast den Mond dorthin gestellt, wo der Erdschatten die Phase machen würde. Die Phasen kommen aber nicht vom Erdschatten: Die Sonne beleuchtet immer die Hälfte des Monds, die zu ihr zeigt. Prüfe, wie viel von dieser hellen Hälfte die Erde sieht.";
const SPIEGEL =
  "Bei dieser Antwort ist die Scheibe auf der falschen Seite hell. Der Mond läuft gegen den Uhrzeigersinn um die Erde. Prüfe, welche Seite zuerst hell wird, wenn er von Neumond aus weiterläuft.";

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  switch (task.art) {
    case "marke": {
      if (answer === naiv(task)) return SCHEIBE_ERDSCHATTEN;
      if (answer === nummerVon(task, gespiegelt(task.winkel))) return SPIEGEL;
      return "Stell dir vor, du stehst auf der Erde und schaust zum Mond an deiner Marke. Die Hälfte des Monds, die zur Sonne zeigt, ist hell. Wie viel davon siehst du, und auf welcher Seite?";
    }
    case "scheibe":
      if (answer === naiv(task)) return SCHEIBE_ERDSCHATTEN;
      if (answer === String(Math.round(gespiegelt(task.winkel)))) return SPIEGEL;
      return "Stell dir vor, du stehst auf der Erde und schaust zum Mond an seiner Stelle. Die Hälfte des Monds, die zur Sonne zeigt, ist hell. Wie viel davon siehst du, und auf welcher Seite?";
    case "tage":
      if (answer === naiv(task))
        return "Du hast eine Marke je Woche gezählt. So lange braucht der Mond nicht von einer Marke zur nächsten. Rechne aus, wie viele Tage eine Marke dauert: Wie lange braucht der Mond für die ganze Bahn, und wie viele Marken hat sie?";
      if (answer === String(Math.round(gegenueber(Number(task.richtig))))) return SCHEIBE_ERDSCHATTEN;
      return "Rechne zuerst, um wie viele Marken der Mond in dieser Zeit weiterläuft. Lies dann an der Scheibe von heute ab, wo er steht, und von dort aus, welche Scheibe dazugehört.";
    case "finsternis":
      if (answer === "sonne" || answer === "mond") {
        if (task.richtig === "sonne" || task.richtig === "mond")
          return "Prüfe die Reihenfolge: Bei einer Sonnenfinsternis steht der Mond zwischen Sonne und Erde, bei einer Mondfinsternis die Erde zwischen Sonne und Mond.";
        return "Von oben stehen die drei in einer Reihe. Schau in die Seitenansicht: Liegt der Mond auch in der Höhe in der Linie?";
      }
      if (task.richtig === "hoch" || task.richtig === "tief")
        return "Prüfe in der Seitenansicht, auf welcher Seite der Erdbahnebene der Mond liegt.";
      return "Vergleiche die Lage des Monds mit den gepunkteten Linien. Liegt der Mond zwischen ihnen oder außerhalb?";
    case "sonnenort": {
      const s = schattenVon(task, String(answer));
      if (answer === naiv(task) && task.fall !== "total")
        return "Du hast den dunkelsten Ort gewählt. Dort ist die Sonne aber ganz verdeckt. Es gibt zwei Schatten des Monds: Prüfe, in welchem der gesuchte Ort liegt.";
      if (s === "keiner")
        return "Dieser Ort liegt außerhalb des Mondschattens. Prüfe, welcher Schatten zur Frage passt.";
      if (task.fall === "total")
        return "Hier verdeckt der Mond die Sonne nur zum Teil. Prüfe, in welchem Schatten er sie ganz verdeckt.";
      return "An diesem Ort ist die Sonne vom Mond verdeckt. Prüfe, welcher Schatten zur Frage passt.";
    }
    default:
      if (answer === 1)
        return "Bei der Sonnenfinsternis läuft der Schatten über einen schmalen Streifen. Bei der Mondfinsternis ist das anders: Der Mond ist von jedem Ort aus zu sehen, an dem er über dem Horizont steht. Welche Orte sind das?";
      return "Der Mond ist von jedem Ort aus zu sehen, an dem er über dem Horizont steht. Prüfe für jeden Ort, ob er zum Mond hin oder von ihm weg zeigt.";
  }
}

const ZAHL = (n: number) => zahl(n);
/** Was die Zeichnung zeigt, in Worten (der Text ohne JavaScript). */
const beschreibung = (task: Task): string => {
  const lauf = Number(task.daten["richtung"]) > 0 ? "gegen" : "mit";
  switch (task.art) {
    case "marke":
      return `Scheibe: ${scheibenText(task.winkel)}. Marke ${nummerVon(task, 0)} bei der Sonne, Nummern ${lauf} dem Uhrzeigersinn.`;
    case "scheibe":
      return `Mond an Marke ${Number(task.daten["marke"]) + 1}, Marke 1 bei der Sonne, gegen den Uhrzeigersinn.`;
    case "tage":
      return `Heute: ${scheibenText(task.winkel)}. In ${ZAHL(Number(task.daten["tage"]))} Tagen?`;
    case "finsternis": {
      const h = hoeheGrad(task.winkel, task.monate);
      return `Von oben in einer Reihe. Seitenansicht: Mond ${Math.abs(h) < GRENZE ? "in der Linie" : h > 0 ? "oberhalb der Linie" : "unterhalb der Linie"}.`;
    }
    case "sonnenort":
      return `Erdscheibe mit Kern- und Halbschatten, Orte A bis D. ${task.zusatz}`;
    default:
      return `Erde mit Orten A bis D, Mond im Erdschatten. ${task.zusatz}`;
  }
};

export const show = (answer: Answer, task?: Task, _props?: Props, _lang?: string): string => {
  if (typeof answer === "number") return task?.art === "mondort" ? `${answer} Orte` : `Marke ${answer}`;
  const o = task?.optionen.find((x) => x.wert === answer);
  return o ? o.text : String(answer);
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
  marke: { task: "Scheibe gegeben: welche Marke?", mistake: "Erdschatten macht die Phase: Marke gegenüber." },
  scheibe: {
    task: "Mond an einer Marke: welche Scheibe?",
    mistake: "Erdschatten macht die Phase: hell und dunkel vertauscht.",
  },
  tage: { task: "Scheibe von heute und Tage: welche Scheibe später?", mistake: "Eine Marke je Woche statt 3,7 Tage." },
  finsternis: {
    task: "Seitenansicht der Bahn: Finsternis oder zu hoch oder zu tief?",
    mistake: "Von oben „in einer Reihe“ gleich Finsternis.",
  },
  sonnenort: {
    task: "Erdscheibe mit Schatten: welcher Ort?",
    mistake: "Dunkelsten Ort statt Halbschatten oder Ort ohne Schatten.",
  },
  mondort: {
    task: "Erde mit vier Orten: wie viele sehen den Mond?",
    mistake: "Nur einen Streifen gezählt wie bei der Sonnenfinsternis.",
  },
};

export const about = {
  task: ARTEN.map((a) => ABOUT[a].task).join(" Oder: "),
  answer: "Eine Marke, eine Scheibe, ein Satz oder ein Ort wählen oder eine Zahl; danach „Prüfen“.",
  correct: "Richtig ist, was die Rechnung aus Mond.ts für die gezeigte Zeichnung ergibt.",
  mistakes: ARTEN.map((a) => ABOUT[a].mistake),
};
