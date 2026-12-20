// Die Logik von LinsenAufgabe.vue: Aufgaben an der Linsenbox (Sammellinse und Auge). Rein und deterministisch: gleicher
// Seed, gleiche Aufgabe. Die Prüfung rechnet mit Linsen.ts und Licht.ts, wie die Anzeige. Die Zahlen einer Aufgabe stehen in
// der Zeichnung (Skala in Kästchen), nicht im Aufgabentext. Vor „Prüfen“ zeigt die Zeichnung weder Strahlen noch Bild.
import { mische, wahl, zahl, zufall } from "./Licht.ts";
import { abbildung, augenBild, brillenBrennweite, scharfeBrennweite, schirmBild } from "./Linsen.ts";
import type { Deck, Stell, Zeige } from "./Linsen.ts";

export type Art = "schirm" | "bild" | "strahl" | "abdecken" | "naeher" | "bildpunkt" | "brille" | "nah";
export const ARTEN: Art[] = ["schirm", "bild", "strahl", "abdecken", "naeher", "bildpunkt", "brille", "nah"];

export interface Props {
  art: Art;
  /** Die Frage über der Zeichnung. */
  frage: string;
}

export type Answer = string | number;

/** Was die Linsenbox zeigt: die Props von Linsenbox.vue. */
export interface Anzeige {
  art: "linse" | "auge";
  g: number;
  f: number;
  schirm?: number;
  schirmAlt?: number;
  geist?: number;
  deckLinse?: Deck;
  deckGegenstand?: Deck;
  L?: number;
  brille?: number;
  quelleY?: number;
  zeigen: Zeige[];
  hilfe?: ("parallel" | "mitte")[];
  stellbar?: Stell[];
  einfall?: "parallel" | "mitte" | "brenn";
  erst?: boolean;
}

export interface Task {
  art: Art;
  eingabe: "wahl" | "regler";
  optionen: { wert: string; text: string }[];
  richtig: Answer;
  vorher: Anzeige;
  /** Für die Anzeige nach „Prüfen“, ohne die Antwort der Lernenden (die Anzeige setzt sie ein). */
  nachher: Anzeige;
  einheit: string;
  daten: Record<string, number | string>;
  fall: string;
}

/** Nach „Prüfen“ gibt es keine Hilfen zum Stellen mehr. */
const ohneHilfe = ({ hilfe: _hilfe, ...rest }: Anzeige): Anzeige => rest;

// ---------------------------------------------------------------------------------------------------------------
// Zahlenbereiche: Bildweiten sind Vielfache von 0,5, damit man sie an der Skala setzen kann

/** Alle [f, g] mit g > 1,45 f (der Brennpunktstrahl trifft die Linse), g ≠ 2f, Bildweite zwischen 2 und 9 und weit von g und f. */
const LINSEN: readonly (readonly [number, number])[] = (() => {
  const liste: [number, number][] = [];
  for (const f of [2, 2.5, 3, 3.5, 4])
    for (let g = 3; g <= 12; g += 0.5) {
      const b = (g * f) / (g - f);
      if (g > 1.45 * f && g !== 2 * f && b >= 2 && b <= 9 && Math.abs(b - g) >= 1 && Math.abs(b - f) >= 1)
        liste.push([f, g]);
    }
  return liste;
})();
/** g = 2f: Bild so groß wie der Gegenstand. */
const ZWEIF: readonly (readonly [number, number])[] = [
  [2, 4],
  [3, 6],
  [4, 8],
];
const GROSS: readonly (readonly [number, number])[] = [
  [2, 3],
  [3, 4.5],
  [3, 5],
  [1.5, 2],
  [1.5, 2.5],
];
const KLEIN: readonly (readonly [number, number])[] = [
  [2, 5],
  [2, 7],
  [2, 9],
  [3, 7.5],
  [3, 9],
  [3, 12],
  [4, 12],
];
const VOR: readonly (readonly [number, number])[] = [
  [3, 2],
  [4, 3],
  [4, 2],
  [2, 1],
  [3, 1.5],
];

/** Der Zufall einer Aufgabe: aus dem Seed gemischt, damit benachbarte Nummern verschiedene Aufgaben geben. */
const rng = (seed: number) => zufall(Math.imul(seed, 2654435761) ^ 0x9e3779b9);

const bildweiteVon = (f: number, g: number): number => abbildung(g, f).b;

// ---------------------------------------------------------------------------------------------------------------
// Sammellinse

function schirm(seed: number): Task {
  const next = rng(seed);
  const [f, g] = seed % 10 === 0 ? wahl(next, ZWEIF) : wahl(next, LINSEN);
  const b = bildweiteVon(f, g);
  const a: Anzeige = {
    art: "linse",
    g,
    f,
    schirm: 1,
    zeigen: ["zweif", "bild"],
    hilfe: ["parallel", "mitte"],
    stellbar: ["schirm"],
    erst: true,
  };
  return {
    art: "schirm",
    eingabe: "regler",
    optionen: [],
    richtig: b,
    vorher: a,
    nachher: { ...ohneHilfe(a), zeigen: ["zweif", "bild", "strahlen", "rand"] },
    einheit: "Kästchen",
    daten: { g, f, b },
    fall: g === 2 * f ? "zweif" : "regel",
  };
}

const GROESSE = { gr: "größer als er", kl: "kleiner als er", gl: "genauso groß" } as const;
const LAGE = { kopf: "verkehrt herum", auf: "richtig herum" } as const;
const BILD_OPTIONEN: { wert: string; text: string }[] = [
  ...(Object.keys(GROESSE) as (keyof typeof GROESSE)[]).flatMap((gr) =>
    (Object.keys(LAGE) as (keyof typeof LAGE)[]).map((la) => ({
      wert: `${gr}-${la}`,
      text: `${GROESSE[gr]}, ${LAGE[la]}`,
    })),
  ),
  { wert: "kein", text: "gar kein Bild auf dem Schirm" },
];
const BILD_FAELLE = ["klein", "gross", "vor", "klein", "gross", "klein", "gross", "vor", "klein", "gleich"] as const;

function bild(seed: number): Task {
  const next = rng(seed);
  const fall = BILD_FAELLE[(seed - 1) % BILD_FAELLE.length] as (typeof BILD_FAELLE)[number];
  const liste = { klein: KLEIN, gross: GROSS, vor: VOR, gleich: ZWEIF }[fall];
  const [f, g] = wahl(next, liste);
  const richtig = { klein: "kl-kopf", gross: "gr-kopf", vor: "kein", gleich: "gl-kopf" }[fall];
  const falsche = BILD_OPTIONEN.filter((o) => o.wert !== richtig);
  // mindestens eine Option „richtig herum“ (Fehlvorstellung: das Bild steht aufrecht)
  const aufrecht = wahl(
    next,
    falsche.filter((o) => o.wert.endsWith("-auf")),
  );
  const rest = mische(
    next,
    falsche.filter((o) => o !== aufrecht),
  ).slice(0, 2);
  const optionen = mische(next, [BILD_OPTIONEN.find((o) => o.wert === richtig)!, aufrecht, ...rest]);
  const b = bildweiteVon(f, g);
  const a: Anzeige = { art: "linse", g, f, zeigen: ["zweif"], erst: true };
  return {
    art: "bild",
    eingabe: "wahl",
    optionen,
    richtig,
    vorher: a,
    nachher: { ...a, schirm: g > f ? b : 5, zeigen: ["zweif", "bild", "strahlen"] },
    einheit: "",
    daten: { g, f, fall },
    fall,
  };
}

const EINFALL = ["parallel", "brenn", "parallel", "brenn", "mitte", "parallel", "brenn", "mitte"] as const;
const STRAHL_OPTIONEN = [
  { wert: "parallel", text: "parallel zur Achse weiter" },
  { wert: "brennpunkt", text: "weiter durch den rechten F" },
  { wert: "gerade", text: "gerade weiter, ohne Knick" },
  { wert: "zweif", text: "weiter durch den rechten 2F" },
];
const STRAHL_RICHTIG = { parallel: "brennpunkt", brenn: "parallel", mitte: "gerade" } as const;

function strahl(seed: number): Task {
  const next = rng(seed);
  const einfall = EINFALL[(seed - 1) % EINFALL.length] as (typeof EINFALL)[number];
  const [f, g] = wahl(next, LINSEN);
  const a: Anzeige = { art: "linse", g, f, zeigen: ["zweif"], einfall, erst: true };
  return {
    art: "strahl",
    eingabe: "wahl",
    optionen: mische(next, STRAHL_OPTIONEN),
    richtig: STRAHL_RICHTIG[einfall],
    vorher: a,
    nachher: a,
    einheit: "",
    daten: { g, f, einfall },
    fall: einfall,
  };
}

const DECK_OPTIONEN = [
  { wert: "dunkel", text: "ganz, aber nur dunkler" },
  { wert: "hell", text: "ganz, und gleich hell" },
  { wert: "spitze", text: "Spitze weg, gleich hell" },
  { wert: "fuss", text: "Fuß weg, gleich hell" },
];

function abdecken(seed: number): Task {
  const next = rng(seed);
  const [f, g] = wahl(next, LINSEN);
  const oben = next() < 0.5;
  const amGegenstand = seed % 5 === 0;
  const deckLinse: Deck = amGegenstand ? "keine" : oben ? "oben" : "unten";
  // Gegenstand oben abdecken: die Spitze fehlt im Bild; unten abdecken: der Fuß
  const deckGegenstand: Deck = amGegenstand ? (oben ? "oben" : "unten") : "keine";
  const richtig = amGegenstand ? (oben ? "spitze" : "fuss") : "dunkel";
  const b = bildweiteVon(f, g);
  const a: Anzeige = {
    art: "linse",
    g,
    f,
    schirm: b,
    deckLinse,
    deckGegenstand,
    zeigen: ["zweif", "bild"],
    erst: true,
  };
  return {
    art: "abdecken",
    eingabe: "wahl",
    optionen: mische(next, DECK_OPTIONEN),
    richtig,
    vorher: a,
    nachher: { ...a, zeigen: ["zweif", "bild", "strahlen"] },
    einheit: "",
    daten: { g, f, deckLinse, deckGegenstand },
    fall: amGegenstand ? "gegenstand" : "linse",
  };
}

/** [f, g fern, g nah]: beide Bildweiten aus LINSEN, die Gegenstandsweiten mindestens 1,5 Kästchen auseinander. */
const NAEHER_PAARE: readonly (readonly [number, number, number])[] = LINSEN.flatMap(([f, g1]) =>
  LINSEN.filter(([f2, g2]) => f2 === f && g1 - g2 >= 1.5 && Math.abs(abbildung(g2, f).b - abbildung(g1, f).b) >= 1).map(
    ([, g2]) => [f, g1, g2] as const,
  ),
);
const NAEHER_OPTIONEN = [
  { wert: "weg-gross", text: "Schirm rückt von der Linse weg, Bild größer" },
  { wert: "hin-gross", text: "Schirm rückt zur Linse hin, Bild größer" },
  { wert: "weg-klein", text: "Schirm rückt von der Linse weg, Bild kleiner" },
  { wert: "hin-klein", text: "Schirm rückt zur Linse hin, Bild kleiner" },
];

function naeher(seed: number): Task {
  const next = rng(seed);
  const [f, ferner, naeherG] = wahl(next, NAEHER_PAARE);
  const rueckt = seed % 3 === 0 ? "weg" : "ran";
  const g1 = rueckt === "ran" ? ferner : naeherG;
  const g2 = rueckt === "ran" ? naeherG : ferner;
  const b1 = bildweiteVon(f, g1);
  const b2 = bildweiteVon(f, g2);
  const a: Anzeige = { art: "linse", g: g1, f, schirm: b1, geist: g2, zeigen: ["zweif", "bild"] };
  return {
    art: "naeher",
    eingabe: "wahl",
    optionen: mische(next, NAEHER_OPTIONEN),
    // näher heran: Bild größer, Schirm weg; weiter weg: Bild kleiner, Schirm hin
    richtig: rueckt === "ran" ? "weg-gross" : "hin-klein",
    vorher: a,
    nachher: { ...a, g: g2, schirm: b2, geist: g1, schirmAlt: b1, zeigen: ["zweif", "bild", "strahlen"], erst: true },
    einheit: "",
    daten: { g1, g2, f, b1, b2, rueckt },
    fall: rueckt,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Auge: Fälle mit der Lage des Bildpunkts, nach der Rechnung der Anzeige eingeordnet

interface AugenFall {
  L: number;
  fe: number;
  /** 0: sehr weit weg. */
  g: number;
  lage: "vor" | "auf" | "hinter";
}
const AUGEN_FAELLE: AugenFall[] = [];
for (const L of [5, 6, 7])
  for (const fe of [3, 4, 5, 6, 7, 8, 9])
    for (const g of [0, 6, 9, 12]) {
      if (g > 0 && g <= fe) continue;
      const b = g === 0 ? fe : bildweiteVon(fe, g);
      if (g > 0 && (b > 14 || (Math.abs(b - L) >= 0.01 && Math.abs(b - L) < 2))) continue;
      if (g === 0 && Math.abs(fe - L) >= 0.01 && Math.abs(fe - L) < 2) continue;
      AUGEN_FAELLE.push({ L, fe, g, lage: Math.abs(b - L) < 0.01 ? "auf" : b < L ? "vor" : "hinter" });
    }

const AUGEN_LAGEN = ["vor", "hinter", "vor", "hinter", "auf"] as const;
const augenFall = (seed: number, nurFern: boolean): AugenFall => {
  const next = rng(seed);
  const lage = AUGEN_LAGEN[(seed - 1) % AUGEN_LAGEN.length] as AugenFall["lage"];
  const liste = AUGEN_FAELLE.filter((c) => c.lage === lage && (!nurFern || c.g === 0));
  return wahl(next, liste);
};
/** Das Auge als Anzeige: nahe Gegenstände sind ein Pfeil, ferne ein Lichtbündel. */
const augenAnzeige = (c: AugenFall, extra: Partial<Anzeige> = {}): Anzeige => ({
  art: "auge",
  g: c.g,
  f: c.fe,
  L: c.L,
  quelleY: c.g > 0 ? 1.2 : 0,
  zeigen: ["f"],
  erst: true,
  ...extra,
});

function bildpunkt(seed: number): Task {
  const c = augenFall(seed, false);
  const a = augenAnzeige(c);
  return {
    art: "bildpunkt",
    eingabe: "wahl",
    optionen: [
      { wert: "vor", text: "vor der Netzhaut" },
      { wert: "auf", text: "auf der Netzhaut" },
      { wert: "hinter", text: "hinter der Netzhaut" },
    ],
    richtig: c.lage,
    vorher: a,
    nachher: { ...a, zeigen: ["f", "strahlen", "bildpunkt"] },
    einheit: "",
    daten: { L: c.L, fe: c.fe, g: c.g },
    fall: c.g === 0 ? "fern" : "nah",
  };
}

const BRILLE_OPTIONEN = [
  { wert: "sammel", text: "eine Sammellinse" },
  { wert: "zerstreu", text: "eine Zerstreuungslinse" },
  { wert: "keine", text: "keine Brille" },
];
const BRILLE_RICHTIG = { vor: "zerstreu", hinter: "sammel", auf: "keine" } as const;

/** Die Brennweite der Brille, die zur Antwort gehört: dieselbe Stärke, mit dem Vorzeichen der Antwort. */
export function brilleZu(task: Task, answer: Answer | undefined): number {
  if (answer !== "sammel" && answer !== "zerstreu") return 0;
  const f0 = Math.abs(Number(task.daten["fb"]) || 12);
  return answer === "sammel" ? f0 : -f0;
}

function brille(seed: number): Task {
  const c = augenFall(seed, true);
  const a = augenAnzeige(c);
  return {
    art: "brille",
    eingabe: "wahl",
    optionen: mische(rng(seed), BRILLE_OPTIONEN),
    richtig: BRILLE_RICHTIG[c.lage],
    vorher: a,
    nachher: { ...a, zeigen: ["f", "strahlen", "bildpunkt"] },
    einheit: "",
    daten: { L: c.L, fe: c.fe, g: 0, lage: c.lage, fb: brillenBrennweite(c.fe, c.L) },
    fall: c.lage,
  };
}

const NAH: readonly (readonly [number, number])[] = [
  [6, 3],
  [6, 6],
  [6, 12],
  [4, 4],
  [4, 12],
  [5, 5],
  [7, 7],
  [8, 8],
  [3, 6],
];

function nah(seed: number): Task {
  const [L, g] = wahl(rng(seed), NAH);
  const fe = scharfeBrennweite(g, L);
  const a: Anzeige = {
    art: "auge",
    g,
    f: L,
    L,
    quelleY: 1.2,
    zeigen: ["f"],
    hilfe: ["parallel", "mitte"],
    stellbar: ["fe"],
    erst: true,
  };
  return {
    art: "nah",
    eingabe: "regler",
    optionen: [],
    richtig: fe,
    vorher: a,
    nachher: { ...ohneHilfe(a), zeigen: ["f", "strahlen", "bildpunkt"] },
    einheit: "Kästchen",
    daten: { L, g, fe },
    fall: "nah",
  };
}

export function generate(seed: number, props: Pick<Props, "art">): Task {
  switch (props.art) {
    case "bild":
      return bild(seed);
    case "strahl":
      return strahl(seed);
    case "abdecken":
      return abdecken(seed);
    case "naeher":
      return naeher(seed);
    case "bildpunkt":
      return bildpunkt(seed);
    case "brille":
      return brille(seed);
    case "nah":
      return nah(seed);
    default:
      return schirm(seed);
  }
}

/** Die Anzeige vor „Prüfen“: ein gestellter Regler bleibt dort stehen, wo ihn die Lernenden gelassen haben. */
export function anzeigeVor(task: Task, answer: Answer | undefined): Anzeige {
  const a = task.vorher;
  if (task.art === "schirm" && typeof answer === "number") return { ...a, schirm: answer };
  if (task.art === "nah" && typeof answer === "number") return { ...a, f: answer };
  return a;
}

/** Die Anzeige nach „Prüfen“ mit der Antwort der Lernenden: was sie gestellt oder gewählt haben, bleibt stehen. */
export function anzeigeNach(task: Task, answer: Answer | undefined): Anzeige {
  const n = task.nachher;
  if (task.art === "schirm" && typeof answer === "number") return { ...n, schirm: answer };
  if (task.art === "nah" && typeof answer === "number") return { ...n, f: answer };
  if (task.art === "brille") return { ...n, brille: brilleZu(task, answer) };
  return n;
}

/** Ob die Antwort richtig ist. Zahlen: nach der Schärfe des Bildes. */
export function check(task: Task, answer: Answer): boolean {
  if (typeof task.richtig === "string") return answer === task.richtig;
  if (typeof answer !== "number" || !Number.isFinite(answer)) return false;
  // dieselbe Rechnung wie die Anzeige: richtig ist, was auf dem Schirm oder der Netzhaut scharf wird
  const d = task.daten;
  if (task.art === "schirm")
    return (
      schirmBild({ g: Number(d["g"]), f: Number(d["f"]), s: answer, deckLinse: "keine", deckGegenstand: "keine" })
        ?.scharf === true
    );
  return augenBild({ L: Number(d["L"]), fe: answer, g: Number(d["g"]), brille: 0, quelleY: 1.2 }).scharf;
}

export const solution = (task: Task): Answer => task.richtig;

export function wrong(task: Task): Answer {
  if (typeof task.richtig === "number") return task.richtig > 5 ? task.richtig - 2 : task.richtig + 2;
  return (task.optionen.map((o) => o.wert).find((w) => w !== task.richtig) ?? "x") as Answer;
}

/**
 * Die Antwort, die ein Mensch nach einer Alltagsregel gibt, ohne die Seite: das Bild liegt so weit hinter der Linse, wie
 * der Gegenstand davor steht; das Bild steht richtig herum; die Linse lenkt einen Strahl nicht ab; die Hälfte der Linse
 * abdecken deckt die Hälfte des Bildes ab; der Schirm folgt dem Gegenstand; das Auge sieht scharf; Brillenwahl vertauscht;
 * die Augenlinse bleibt, wie sie ist.
 */
export function naiv(task: Task): Answer {
  const d = task.daten;
  switch (task.art) {
    case "schirm":
      return Number(d["g"]);
    case "bild":
      return "gr-auf";
    case "strahl":
      return "gerade";
    case "abdecken":
      return task.fall === "linse"
        ? task.daten["deckLinse"] === "oben"
          ? "spitze"
          : "fuss"
        : (task.richtig as string);
    case "naeher":
      return d["rueckt"] === "ran" ? "hin-gross" : "weg-klein";
    case "bildpunkt":
      return "auf";
    case "brille":
      return d["lage"] === "hinter" ? "zerstreu" : "sammel";
    default:
      return Number(d["L"]);
  }
}

/** Die Lage des Bildpunkts nach der Rechnung der Anzeige (für Tests: dieselbe Rechnung wie die Anzeige). */
export const lageDerAnzeige = (a: Anzeige, brille = 0): "vor" | "auf" | "hinter" =>
  augenBild({
    L: a.L ?? 6,
    fe: a.f,
    g: a.g <= 0 ? Infinity : a.g,
    brille,
    quelleY: a.quelleY ?? 0,
  }).lage;

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const d = task.daten;
  const falsch = answer === naiv(task);
  switch (task.art) {
    case "schirm":
      if (falsch)
        return "Du hast den Schirm so weit hinter die Linse gestellt, wie der Gegenstand davor steht. Das stimmt nur bei einem besonderen Abstand. Setze den Parallelstrahl hinter der Linse durch den rechten Brennpunkt fort und suche, wo er den Mittelpunktstrahl kreuzt.";
      if (typeof answer === "number" && Math.abs(answer - Number(d["f"])) <= 0.25)
        return "In den Brennpunkt laufen nur Strahlen, die parallel zur Achse kommen. Dieser Gegenstand ist nicht weit weg. Suche, wo sich Parallel- und Mittelpunktstrahl hinter der Linse kreuzen.";
      return "Dort kreuzen sich die beiden Strahlen nicht. Setze den Parallelstrahl hinter der Linse durch den rechten Brennpunkt fort und suche den Kreuzungspunkt mit dem Mittelpunktstrahl.";
    case "bild":
      if (typeof answer === "string" && answer.endsWith("-auf"))
        return "Eine Sammellinse stellt das Bild eines Gegenstands auf den Kopf: Der Parallelstrahl von der Spitze geht hinter der Linse nach unten, der Mittelpunktstrahl auch.";
      if (answer === "kein")
        return "Prüfe, wo der Gegenstand im Vergleich zum Brennpunkt F steht. Nur wenn die Strahlen hinter der Linse zusammenlaufen, entsteht ein Bild auf dem Schirm.";
      return "Prüfe, wo der Gegenstand im Vergleich zu F und zu 2F steht. Der Abstand zu diesen Punkten entscheidet über Größe und Lage.";
    case "strahl":
      if (answer === "gerade")
        return "Nur der Strahl durch die Mitte der Linse geht ohne Knick weiter. Ein Strahl, der anderswo auf die Linse trifft, wird zur Achse hin geknickt.";
      if (answer === "zweif")
        return "Die Hilfsstrahlen laufen durch die Brennpunkte F, nicht durch 2F. Überlege, welcher Brennpunkt zu diesem Strahl gehört.";
      return "Prüfe, wie der einfallende Strahl liegt: parallel zur Achse, durch die Mitte oder durch den linken Brennpunkt. Jede Art hat ihren festen Weg hinter der Linse.";
    case "abdecken":
      if (falsch)
        return task.fall === "linse"
          ? "Du hast gedacht, die abgedeckte Hälfte der Linse nimmt die Hälfte des Bildes weg. Von jedem Punkt des Gegenstands gehen viele Strahlen zur Linse. Überlege, was passiert, wenn ein Teil davon fehlt."
          : "Du hast die falsche Seite gewählt. Die Linse dreht das Bild um: Die Spitze des Gegenstands ist die Spitze des Bildes, aber sie liegt unten.";
      if (answer === "hell")
        return "Wenn ein Teil der Linse zugedeckt ist, kommt weniger Licht am Schirm an. Das Bild bleibt nicht gleich hell.";
      return "Frage dich, ob der abgedeckte Teil zur Linse oder zum Gegenstand gehört, und welche Strahlen dann fehlen.";
    case "naeher":
      return "Der Schirm bleibt nicht, wo er war. Prüfe, wie sich der Kreuzungspunkt von Parallel- und Mittelpunktstrahl ändert, wenn die Spitze des Gegenstands näher oder weiter weg liegt.";
    case "bildpunkt":
      if (answer === "auf")
        return "Das Auge ist nicht immer scharf eingestellt. Prüfe, wo sich die Strahlen hinter der Augenlinse treffen, und vergleiche das mit der Netzhaut.";
      return "Prüfe, wo sich die Strahlen hinter der Augenlinse treffen. Bei fernen Gegenständen ist das der Brennpunkt F, bei nahen weiter hinten.";
    case "brille":
      if (falsch)
        return "Du hast die Brille vertauscht. Eine Sammellinse bringt die Strahlen früher zusammen, eine Zerstreuungslinse später. Prüfe, ob der Bildpunkt vor oder hinter der Netzhaut liegt.";
      return "Prüfe zuerst, wo der Bildpunkt liegt. Dann überlege, ob die Brille die Strahlen früher oder später zusammenführen muss.";
    default:
      if (falsch)
        return "Du hast die Augenlinse so gelassen, wie sie für ferne Gegenstände ist. Ein naher Gegenstand schickt die Strahlen weiter auseinander; die Linse muss sie stärker bündeln.";
      return "Das Bild der Spitze muss auf der Netzhaut liegen. Der Mittelpunktstrahl zeigt, wo. Der Parallelstrahl muss dort hin, und sein Weg hinter der Linse schneidet die Achse im Brennpunkt.";
  }
}

const lang = (task: Task): string => {
  const d = task.daten;
  const gf = `g = ${zahl(Number(d["g"]))}, f = ${zahl(Number(d["f"]))} Kästchen`;
  switch (task.art) {
    case "schirm":
    case "bild":
      return `${gf}.`;
    case "strahl":
      return `${gf}; der Strahl kommt als ${{ parallel: "Parallelstrahl", brenn: "Brennpunktstrahl", mitte: "Mittelpunktstrahl" }[String(d["einfall"]) as "parallel"]}.`;
    case "abdecken":
      return `${gf}; abgedeckt: ${d["deckLinse"] !== "keine" ? `Linse ${String(d["deckLinse"])}` : `Gegenstand ${String(d["deckGegenstand"])}`}.`;
    case "naeher":
      return `g von ${zahl(Number(d["g1"]))} auf ${zahl(Number(d["g2"]))}, f = ${zahl(Number(d["f"]))} Kästchen.`;
    case "bildpunkt":
    case "brille":
      return `Augenlänge ${zahl(Number(d["L"]))}, f = ${zahl(Number(d["fe"]))}, ${Number(d["g"]) > 0 ? `g = ${zahl(Number(d["g"]))}` : "Gegenstand fern"}.`;
    default:
      return `Augenlänge ${zahl(Number(d["L"]))}, g = ${zahl(Number(d["g"]))} Kästchen.`;
  }
};

export const show = (answer: Answer, task?: Task, _props?: Props, _lang?: string): string => {
  if (typeof answer === "number") return `${zahl(answer, 2)} ${task?.einheit ?? ""}`.trim();
  return task?.optionen.find((o) => o.wert === answer)?.text ?? answer;
};

export function describe(task: Task, props: Props, _lang: string): { task: string; solution: string } {
  return { task: `${props.frage} ${lang(task)}`, solution: show(task.richtig, task) };
}

export const template = (props: Props, _l: string): string => `${props.frage} {angaben}`;

export function params(task: Task, _props: Props, _l: string): Record<string, string | number> {
  return { angaben: lang(task) };
}

/** Je Eintrag von about.mistakes die Antwort, die dieser Fehler gibt: nur der Eintrag der Art dieser Aufgabe. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  const n = naiv(task);
  const gilt = !check(task, n);
  return ARTEN.map((art) => (art === task.art && gilt ? n : undefined));
}

const ABOUT: Record<Art, { task: string; mistake: string }> = {
  schirm: {
    task: "Das Kind setzt den Schirm so, dass das Bild scharf wird (Skala in Kästchen).",
    mistake: "Den Schirm so weit hinter die Linse gestellt, wie der Gegenstand davor steht.",
  },
  bild: {
    task: "Das Kind wählt Größe und Lage des Bildes oder „kein Bild“.",
    mistake: "Das Bild steht aufrecht (Lupe oder Spiegel als Vorbild).",
  },
  strahl: {
    task: "Das Kind wählt den Weg eines Strahls hinter der Linse.",
    mistake: "Die Linse lenkt einen Strahl nicht ab: gerade weiter.",
  },
  abdecken: {
    task: "Das Kind wählt das Bild bei halb abgedeckter Linse oder halb abgedecktem Gegenstand.",
    mistake: "Halbe Linse gibt halbes Bild: der abgedeckte Teil fehlt im Bild.",
  },
  naeher: {
    task: "Das Kind wählt, wohin der Schirm rückt und wie sich die Bildgröße ändert.",
    mistake: "Der Schirm rückt in dieselbe Richtung wie der Gegenstand.",
  },
  bildpunkt: {
    task: "Das Kind wählt, ob der Bildpunkt vor, auf oder hinter der Netzhaut liegt.",
    mistake: "Das Auge sieht immer scharf: der Bildpunkt liegt auf der Netzhaut.",
  },
  brille: {
    task: "Das Kind wählt die Brille: Sammellinse, Zerstreuungslinse oder keine.",
    mistake: "Sammel- und Zerstreuungslinse vertauscht.",
  },
  nah: {
    task: "Das Kind stellt die Brennweite der Augenlinse so, dass das Bild auf der Netzhaut liegt.",
    mistake: "Die Augenlinse nicht angepasst: Brennweite so wie für ferne Gegenstände.",
  },
};

export const about = {
  task: Object.values(ABOUT)
    .map((a) => a.task)
    .join(" Oder: "),
  answer: "Eine Auswahl oder ein Regler mit Knöpfen; danach „Prüfen“. Erst danach läuft das Licht in Echtzeit.",
  correct: "Richtig ist, was die Rechnung für die gezeigte Anordnung ergibt; beim Regler zählt, was scharf wird.",
  mistakes: ARTEN.map((art) => ABOUT[art].mistake),
};
