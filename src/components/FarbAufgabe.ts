// Die Logik von FarbAufgabe.vue: Aufgaben an der Farbbox (Kapitel 5). Rein und deterministisch: gleicher Seed, gleiche
// Aufgabe. Die Prüfung rechnet mit Farbe.ts, wie die Anzeige. Die Werte einer Aufgabe stehen in der Zeichnung (Streifen
// mit drei Feldern, Lage des Prismas), nicht im Aufgabentext.
import { mische, wahl, zufall } from "./Licht.ts";
import {
  ANTEILE,
  FILTER,
  KOERPER,
  LICHTER,
  WEISS,
  anteilAdj,
  anteileText,
  farbname,
  kette,
  malkastenGruen,
  norm,
  ohne,
  prismaSzene,
  schnitt,
  vereine,
} from "./Farbe.ts";
import type { Anteil, Spitze, Stelle } from "./Farbe.ts";

export type Art = "anteil" | "koerper" | "kette" | "prisma" | "spektrumfilter" | "spektrumkoerper";
export const ARTEN: readonly Art[] = ["anteil", "koerper", "kette", "prisma", "spektrumfilter", "spektrumkoerper"];

export interface Props {
  art: Art;
  /** Die Frage über der Zeichnung. */
  frage: string;
}

export type Answer = string;

/** Die Props der Farbbox, die zur Aufgabe gehören. */
export interface Szene {
  art: "kette" | "prisma";
  name: string;
  lampe: string;
  filter: string[];
  koerper?: string;
  koerperName?: string;
  koerperDurch?: string;
  sendet?: string;
  sicht: "auge" | "schirm" | "keins";
  spitze: Spitze;
}

export interface Task {
  art: Art;
  szene: Szene;
  /** Ein Satz unter der Frage, der etwas Gefragtes nennt („Gefragt ist der rote Anteil.“). */
  zusatz: string;
  optionen: { wert: string; text: string }[];
  richtig: Answer;
  /** Die Antwort, die ein Mensch nach einer Alltagsregel gibt, ohne die Seite. */
  naivWert: Answer;
  daten: Record<string, string | number>;
  fall: string;
  /** Nach „Prüfen“ zeigt die Zeichnung diese Lage des Prismas (die Aufgabe fragt nach der gedrehten Lage). */
  spitzeNach?: Spitze;
}

const gross = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const farbOptionen = (werte: string[]) => werte.map((w) => ({ wert: w, text: gross(w) }));

/** Vier Farbnamen: die richtige, die genannten Fehler und, wenn nötig, Auffüller; an wechselnden Plätzen. */
function farbwahl(next: () => number, richtig: string, fehler: string[]): { wert: string; text: string }[] {
  const liste = [...new Set([richtig, ...fehler])];
  for (const l of mische(next, ["", "R", "G", "B", "RG", "GB", "RB", "RGB"])) {
    if (liste.length >= 4) break;
    if (!liste.includes(farbname(l))) liste.push(farbname(l));
  }
  return farbOptionen(mische(next, liste.slice(0, 4)));
}

const gemischt = new Map<string, readonly unknown[]>();
/**
 * Die Aufgabe zu einer Nummer aus Fallklassen: `folge` nennt für jede Nummer die Klasse (im Kreis). Jede Klasse hat ihre
 * Fälle in fester Mischung und gibt sie der Reihe nach her, darum wiederholt sich keine Aufgabe, bevor alle Fälle der
 * Klasse dran waren, und die Antworten der ersten Nummern sind nicht alle gleich.
 */
function ziehe<T>(seed: number, folge: string, faelle: Record<string, readonly T[]>, salz: string): [string, T] {
  const i = Math.max(0, seed - 1);
  const pos = i % folge.length;
  const klasse = folge[pos] as string;
  const proRunde = folge.split("").filter((c) => c === klasse).length;
  const davor = folge
    .slice(0, pos)
    .split("")
    .filter((c) => c === klasse).length;
  const n = Math.floor(i / folge.length) * proRunde + davor;
  const key = `${salz}-${klasse}`;
  let liste = gemischt.get(key) as T[] | undefined;
  if (liste === undefined) {
    const start = key.split("").reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
    liste = mische(zufall(start), faelle[klasse] as readonly T[]);
    gemischt.set(key, liste);
  }
  return [klasse, liste[n % liste.length] as T];
}

const STELLEN: Stelle[] = ["oben", "Mitte", "unten"];
const stellenOptionen = () => STELLEN.map((s) => ({ wert: s, text: gross(s) }));
/** Die Regenbogenreihenfolge ohne Rücksicht auf das Prisma: Rot oben, Blau unten. */
const REGENBOGEN: Record<Stelle, Anteil> = { oben: "R", Mitte: "G", unten: "B" };

const szene = (teil: Partial<Szene> & Pick<Szene, "art" | "name">): Szene => ({
  lampe: WEISS,
  filter: [],
  sicht: "auge",
  spitze: "oben",
  ...teil,
});

// ---------------------------------------------------------------------------------------------------------------
// Körper im farbigen Licht

const PAARE_KOERPER = LICHTER.flatMap((l) => KOERPER.filter((k) => k !== "").map((k) => [l, k] as const));
/** Gelber Körper im blauen Licht: Im Malkasten ergibt Gelb mit Blau Grün, hier wird nichts zurückgeworfen. */
const MALKASTEN_PAAR = ["B", "RG"] as const;
const istMalkasten = (l: string, k: string): boolean => l === MALKASTEN_PAAR[0] && k === MALKASTEN_PAAR[1];
const KOERPER_FAELLE: Record<string, readonly (readonly [string, string])[]> = {
  // der Körper wird ganz beleuchtet: seine Farbe bleibt
  G: PAARE_KOERPER.filter(([l, k]) => schnitt(l, k) === norm(k)),
  // nichts kommt zurück
  D: PAARE_KOERPER.filter(([l, k]) => schnitt(l, k) === "" && !istMalkasten(l, k)),
  // ein Teil kommt zurück, die Farbe ändert sich
  T: PAARE_KOERPER.filter(([l, k]) => schnitt(l, k) !== "" && schnitt(l, k) !== norm(k)),
  M: [MALKASTEN_PAAR],
};
// T teils, D dunkel, G gleiche Farbe, M Malkasten-Falle; in 25 Aufgaben 16 T, 5 D, 4 G, 1 M
const KOERPER_FOLGE = "TDTGTMTDTTGTDTTGTDTTTDTTG";

function koerper(seed: number): Task {
  const next = zufall(seed);
  const [klasse, [l, k]] = ziehe(seed, KOERPER_FOLGE, KOERPER_FAELLE, "koerper");
  const richtig = farbname(schnitt(l, k));
  const naiv = farbname(k);
  const fehler =
    klasse === "M"
      ? ["grün", naiv, farbname(l), farbname(vereine(l, k))]
      : [naiv, farbname(l), next() < 0.5 ? "dunkel" : farbname(vereine(l, k)), farbname(vereine(l, k))];
  return {
    art: "koerper",
    szene: szene({
      art: "kette",
      name: "Eine Lampe beleuchtet einen Körper, das Auge sieht ihn an.",
      lampe: l,
      koerper: k,
    }),
    zusatz: "",
    optionen: farbwahl(next, richtig, fehler),
    richtig,
    naivWert: naiv,
    daten: { lampe: l, koerper: k },
    fall: klasse === "G" ? "gleich" : klasse === "T" ? "teil" : "dunkel",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Filterkette

type KettenFall = readonly [string, readonly string[]];
const ketten = (lampen: readonly string[], laengen: readonly number[]): KettenFall[] => {
  const folgen = (n: number): string[][] =>
    n === 0 ? [[]] : folgen(n - 1).flatMap((f) => FILTER.map((x) => [...f, x]));
  return lampen.flatMap((l) => laengen.flatMap((n) => folgen(n).map((f) => [l, f] as const)));
};
const ende = ([l, f]: KettenFall): string => kette({ lampe: l, filter: [...f], sicht: "schirm" }).ende;
const letzterFilter = ([, f]: KettenFall): string => norm(f[f.length - 1] as string);
/** Abwechselnd je ein Fall aus mehreren Listen, damit weißes Licht und zwei Filter überwiegen. */
const weben = <T>(listen: readonly (readonly T[])[], muster: readonly number[]): T[] => {
  const pos = listen.map(() => 0);
  const aus: T[] = [];
  const gesamt = listen.reduce((n, x) => n + x.length, 0);
  for (let i = 0; aus.length < gesamt; i++) {
    const w = muster[i % muster.length] as number;
    if (pos[w]! < (listen[w] as readonly T[]).length) aus.push((listen[w] as readonly T[])[pos[w]!++] as T);
    else if (pos.every((q, j) => q >= (listen[j] as readonly T[]).length)) break;
  }
  return aus;
};
const ALLE_KETTEN = weben([ketten([WEISS], [2]), ketten([WEISS], [3]), ketten(["RG", "GB", "RB"], [2])], [0, 0, 1, 2]);
const KETTEN_FAELLE: Record<string, readonly KettenFall[]> = {
  M: ALLE_KETTEN.filter((c) => malkastenGruen(c[1])),
  D: ALLE_KETTEN.filter((c) => ende(c) === "" && !malkastenGruen(c[1])),
  T: ALLE_KETTEN.filter((c) => ende(c) !== "" && ende(c) !== letzterFilter(c)),
  G: ALLE_KETTEN.filter((c) => ende(c) !== "" && ende(c) === letzterFilter(c)),
};
// 20 Aufgaben: 10 T, 5 D, 2 M (beide dunkel), 3 G
const KETTEN_FOLGE = "TDTMGTDTTGDTMTGDTTTD";

function filterkette(seed: number): Task {
  const next = zufall(seed);
  const [klasse, fall] = ziehe(seed, KETTEN_FOLGE, KETTEN_FAELLE, "kette");
  const [lampe, filter] = fall;
  const richtig = farbname(ende(fall));
  const letzter = farbname(letzterFilter(fall));
  const erster = farbname(filter[0] as string);
  const mischung = farbname(filter.reduce((a, f) => vereine(a, f), ""));
  const fehler =
    klasse === "M"
      ? ["grün", letzter, mischung, erster]
      : [letzter, mischung, next() < 0.6 ? "dunkel" : erster, erster];
  return {
    art: "kette",
    szene: szene({
      art: "kette",
      name: "Eine Lampe leuchtet durch mehrere Filter auf einen weißen Schirm.",
      lampe,
      filter: [...filter],
      sicht: "schirm",
    }),
    zusatz: "",
    optionen: farbwahl(next, richtig, fehler),
    richtig,
    naivWert: letzter,
    daten: { lampe, filter: filter.join("+") },
    fall: ende(fall) === "" ? "dunkel" : "licht",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Was geschieht mit einem Anteil: Transmission, Absorption, Emission oder Zurückwerfen

const VORGAENGE = ["Transmission", "Absorption", "Emission", "Zurückwerfen"] as const;
type Vorgang = (typeof VORGAENGE)[number];
// 20 Aufgaben im Wechsel: 7 verschluckt, 6 selbst gesendet, 4 durchgelassen, 3 zurückgeworfen
const ANTEIL_FOLGE = "TAEZAEATZEAEATEZAEAT";
const Z_OHNE_RGB = KOERPER.filter((k) => k !== "RGB");

function vorgangVon(a: Anteil, ein: string, durch: string, zurueck: string, sendet: string): Vorgang {
  if (ein.includes(a) && durch.includes(a)) return "Transmission";
  if (ein.includes(a) && zurueck.includes(a)) return "Zurückwerfen";
  if (ein.includes(a)) return "Absorption";
  if (sendet.includes(a)) return "Emission";
  return "Absorption";
}

function anteil(seed: number): Task {
  const next = zufall(seed);
  const art = ANTEIL_FOLGE[(seed - 1) % ANTEIL_FOLGE.length] as string;
  let lampe: string = WEISS;
  let durch = "";
  let zurueck = "";
  let sendet = "";
  let a: Anteil = "R";
  for (let i = 0; i < 100; i++) {
    lampe = wahl(next, ["RGB", "RG", "GB", "RB"]);
    durch = "";
    zurueck = "";
    sendet = "";
    const typ = wahl(next, ["filter", "koerper", "gemischt"]);
    if (typ === "filter") durch = wahl(next, FILTER);
    else if (typ === "koerper") zurueck = wahl(next, Z_OHNE_RGB);
    else {
      durch = wahl(next, ANTEILE);
      zurueck = wahl(next, ANTEILE);
      if (durch === zurueck) continue;
    }
    const ein = norm(lampe);
    const verschluckt = ohne(ohne(ein, durch), zurueck);
    if (art === "E") {
      lampe = next() < 0.5 ? "" : wahl(next, ["R", "G", "B", "RG"]);
      sendet = wahl(next, ["R", "G", "B", "GB", "RB"]);
      const frei = ohne(sendet, lampe);
      if (frei === "") continue;
      a = wahl(next, frei.split("") as Anteil[]);
      break;
    }
    const kandidaten =
      art === "A" ? verschluckt : art === "T" ? schnitt(ein, durch) : schnitt(ohne(ein, durch), zurueck);
    if (kandidaten === "") continue;
    a = wahl(next, kandidaten.split("") as Anteil[]);
    break;
  }
  const ein = norm(lampe);
  const richtig = vorgangVon(a, ein, norm(durch), norm(zurueck), norm(sendet));
  const naiv: Vorgang = durch !== "" ? "Transmission" : "Zurückwerfen";
  return {
    art: "anteil",
    szene: szene({
      art: "kette",
      name: "Eine Lampe beleuchtet einen Gegenstand. Der Gegenstand lässt Anteile durch, wirft sie zurück oder sendet selbst.",
      lampe,
      koerper: zurueck,
      koerperName: "Gegenstand",
      koerperDurch: durch,
      sendet,
      sicht: "keins",
    }),
    zusatz: `Gefragt ist der ${anteilAdj(a)} (${a}).`,
    optionen: mische(
      next,
      VORGAENGE.map((w) => ({ wert: w, text: w })),
    ),
    richtig,
    naivWert: naiv,
    daten: { lampe, durch, zurueck, sendet, anteil: a },
    fall: richtig,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Prisma: Reihenfolge der Farben am Schirm

/** L: die gezeigte Lage ist die gefragte; D: das Prisma wird gedreht, gefragt ist die Lage danach. 3 von 10 sind L. */
const PRISMA_FOLGE = "DLDDLDDLDD";
const andere = (s: Spitze): Spitze => (s === "oben" ? "unten" : "oben");
const dreh = (spitze: Spitze): string => `Das Prisma wird gedreht: Die Spitze zeigt dann nach ${spitze}. `;

/** Die gezeigte und die gefragte Lage des Prismas. Beim Drehen ist die gezeigte meist „oben“, die gefragte „unten“. */
function lagen(next: () => number, form: string, unten: number): { vorher: Spitze; nachher: Spitze } {
  if (form === "L") {
    const s: Spitze = next() < unten ? "unten" : "oben";
    return { vorher: s, nachher: s };
  }
  const vorher: Spitze = next() < unten ? "oben" : "unten";
  return { vorher, nachher: andere(vorher) };
}

function prisma(seed: number): Task {
  const next = zufall(seed);
  const form = PRISMA_FOLGE[(seed - 1) % PRISMA_FOLGE.length] as string;
  const { vorher, nachher } = lagen(next, form, 0.85);
  const sz = prismaSzene(nachher);
  const wo = next() < 0.5 ? "oben" : "unten";
  const nachFarbe = next() < 0.5;
  const vorspann = form === "D" ? dreh(nachher) : "";
  const basis = {
    art: "prisma" as const,
    szene: szene({
      art: "prisma",
      name: "Weißes Licht fällt waagerecht auf ein Prisma und danach auf einen Schirm.",
      spitze: vorher,
      sicht: "schirm",
    }),
    daten: { spitze: vorher, nachher, form },
    fall: nachher === "oben" ? "standard" : "gedreht",
    ...(form === "D" && { spitzeNach: nachher }),
  };
  if (nachFarbe) {
    return {
      ...basis,
      zusatz: `${vorspann}Welcher Anteil liegt am ${wo === "oben" ? "oberen" : "unteren"} Rand des Farbbands?`,
      optionen: farbOptionen(mische(next, ["rot", "grün", "blau"])),
      richtig: farbname(sz.anteilAn[wo]),
      naivWert: farbname(REGENBOGEN[wo]),
    };
  }
  const a: Anteil = next() < 0.5 ? "R" : "B";
  return {
    ...basis,
    zusatz: `${vorspann}Wo liegt der ${anteilAdj(a)} (${a}) auf dem Schirm?`,
    optionen: stellenOptionen(),
    richtig: sz.stelle[a],
    naivWert: a === "R" ? "oben" : "unten",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Filter vor dem Schirm im Spektrum

const FILTER_FOLGE = "DLDDLDDLDD";

function spektrumfilter(seed: number): Task {
  const next = zufall(seed);
  const form = FILTER_FOLGE[(seed - 1) % FILTER_FOLGE.length] as string;
  const { vorher, nachher } = lagen(next, form, 0.9);
  const sz = prismaSzene(nachher);
  const r = next();
  const filter = r < 0.45 ? "RG" : r < 0.9 ? "GB" : "RB";
  const fehlt = ohne(WEISS, filter) as Anteil;
  const stelle = sz.stelle[fehlt];
  const naiv = (Object.keys(REGENBOGEN) as Stelle[]).find((s) => REGENBOGEN[s] === fehlt) as Stelle;
  return {
    art: "spektrumfilter",
    szene: szene({
      art: "prisma",
      name: "Weißes Licht fällt auf ein Prisma, dann durch einen Filter auf einen Schirm.",
      filter: [filter],
      spitze: vorher,
      sicht: "schirm",
    }),
    zusatz: `${form === "D" ? dreh(nachher) : ""}An welcher Stelle des Schirms bleibt es dunkel?`,
    optionen: stellenOptionen(),
    richtig: stelle,
    naivWert: naiv,
    daten: { spitze: vorher, nachher, form, filter },
    fall: nachher === "oben" ? "standard" : "gedreht",
    ...(form === "D" && { spitzeNach: nachher }),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Körperfarbe aus dem Spektrum

const KARTEN_UNSYM = ["R", "B", "RG", "GB"];
const KARTEN_SYM = ["G", "RB"];

function spektrumkoerper(seed: number): Task {
  const next = zufall(seed);
  const spitze: Spitze = next() < 0.9 ? "unten" : "oben";
  const sz = prismaSzene(spitze);
  const k = wahl(next, next() < 0.85 ? KARTEN_UNSYM : KARTEN_SYM);
  const hell = (Object.keys(REGENBOGEN) as Stelle[]).filter((s) => k.includes(sz.anteilAn[s]));
  const naivMenge = norm(hell.map((s) => REGENBOGEN[s]).join(""));
  const richtig = farbname(k);
  const naiv = farbname(naivMenge);
  return {
    art: "spektrumkoerper",
    szene: szene({
      art: "prisma",
      name: "Das Farbband eines Prismas fällt auf eine Karte.",
      koerper: k,
      koerperName: "Karte",
      spitze,
      sicht: "schirm",
    }),
    zusatz: "",
    optionen: farbwahl(next, richtig, [naiv, farbname(ohne(WEISS, k)), farbname(WEISS)]),
    richtig,
    naivWert: naiv,
    daten: { spitze, karte: k },
    fall: spitze === "oben" ? "standard" : "gedreht",
  };
}

// ---------------------------------------------------------------------------------------------------------------

/** Die Aufgabe zu einer Nummer. */
export function generate(seed: number, props?: Props): Task {
  switch (props?.art ?? "koerper") {
    case "anteil":
      return anteil(seed);
    case "kette":
      return filterkette(seed);
    case "prisma":
      return prisma(seed);
    case "spektrumfilter":
      return spektrumfilter(seed);
    case "spektrumkoerper":
      return spektrumkoerper(seed);
    default:
      return koerper(seed);
  }
}

export const check = (task: Task, answer: Answer): boolean => answer === task.richtig;
export const solution = (task: Task): Answer => task.richtig;
export const wrong = (task: Task): Answer =>
  (task.optionen.find((o) => o.wert !== task.richtig) as { wert: string }).wert;

/** Die Antwort nach einer Alltagsregel ohne die Seite: die Farbe des Körpers, des letzten Filters, „Rot oben“, alles geht durch oder zurück. */
export const naiv = (task: Task): Answer => task.naivWert;

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const d = task.daten;
  const falsch = answer === task.naivWert;
  switch (task.art) {
    case "koerper":
      if (falsch)
        return "Das ist die Farbe des Körpers im weißen Licht. Hier ist das Licht nicht weiß. Der Körper kann nur zurückwerfen, was im Licht der Lampe steckt. Vergleiche die Felder von Lampe und Körper.";
      if (answer === "grün" && istMalkasten(String(d["lampe"]), String(d["koerper"])))
        return "Gelb und Blau ergeben Grün: So mischt man Malfarben. Hier geht es um Licht. Welche Anteile sendet die Lampe, und welche davon wirft der Körper zurück?";
      if (answer === farbname(String(d["lampe"])))
        return "Das ist die Farbe der Lampe. Der Körper wirft aber nur die Anteile zurück, die in seinem Streifen gefüllt sind. Vergleiche die Felder.";
      if (answer === farbname(vereine(String(d["lampe"]), String(d["koerper"]))))
        return "Du hast die Anteile von Lampe und Körper zusammengelegt. Zurück kommt nur, was in beiden Streifen vorkommt.";
      return "Prüfe Feld für Feld: Welche Anteile sendet die Lampe, und welche davon wirft der Körper zurück?";
    case "kette":
      if (answer === "grün" && malkastenGruen(String(d["filter"]).split("+")))
        return "Gelb und Blau ergeben Grün: So mischt man Malfarben. Ein Filter mischt nichts, er nimmt nur Anteile weg. Streiche der Reihe nach, was jeder Filter nicht durchlässt.";
      if (falsch)
        return "Das ist die Farbe des letzten Filters. Ein Filter färbt das Licht nicht: Er lässt nur durch, was bei ihm ankommt. Folge dem Licht von Filter zu Filter und streiche, was ein Filter nicht durchlässt.";
      if (
        answer ===
        farbname(
          String(d["filter"])
            .split("+")
            .reduce((a, f) => vereine(a, f), ""),
        )
      )
        return "Du hast die Anteile der Filter zusammengelegt. Filter mischen nicht: Jeder Filter nimmt Anteile weg, es bleibt, was durch alle kommt.";
      return "Folge dem Licht Filter für Filter. Was ein Filter nicht durchlässt, ist für die nächsten verloren.";
    case "anteil":
      if (answer === "Transmission")
        return "Transmission heißt: der Anteil geht durch den Gegenstand hindurch. Prüfe, ob sein Feld bei „lässt durch“ gefüllt ist und ob die Lampe ihn überhaupt sendet.";
      if (answer === "Zurückwerfen")
        return "Zurückwerfen heißt: der Anteil prallt auf den Gegenstand und kommt zurück. Prüfe, ob sein Feld bei „wirft zurück“ gefüllt ist und ob die Lampe ihn überhaupt sendet.";
      if (answer === "Emission")
        return "Emission heißt: der Gegenstand sendet den Anteil selbst aus. Prüfe, ob sein Feld bei „sendet selbst“ gefüllt ist und ob die Lampe diesen Anteil nicht ohnehin sendet.";
      return "Absorption heißt: der Anteil kommt an und wird weder durchgelassen noch zurückgeworfen. Prüfe zuerst, ob die Lampe ihn sendet, dann alle Zeilen des Gegenstands.";
    case "prisma":
      if (falsch)
        return d["form"] === "D"
          ? "Das gilt für das Prisma, wie es gezeichnet ist, nur wenn die Spitze oben bleibt. Nach dem Drehen liegt die Basis auf der anderen Seite. Zu ihr hin lenkt das Prisma das Licht ab, am wenigsten den roten Anteil."
          : "So liegen die Farben im Regenbogen. Beim Prisma zählt die Ablenkung: Verfolge die Strahlen vom Prisma zum Schirm und prüfe, welcher Strahl der gestrichelten Linie am nächsten bleibt.";
      return d["form"] === "D"
        ? "Das Prisma lenkt zur Basis hin ab. Wo liegt die Basis nach dem Drehen, und welcher Anteil bleibt der gestrichelten Linie am nächsten?"
        : "Vergleiche, wie weit jeder Strahl von der gestrichelten Linie abweicht. Rot weicht am wenigsten ab.";
    case "spektrumfilter":
      if (falsch)
        return d["form"] === "D"
          ? "Das gilt nur, wenn die Spitze oben steht. Nach dem Drehen liegt die Basis auf der anderen Seite. Ordne zuerst die Stellen den Anteilen zu und lies dann an den Feldern des Filters ab, welcher Anteil fehlt."
          : "Du hast die Reihenfolge wie im Regenbogen genommen. Ordne zuerst die Strahlen den Anteilen zu und lies dann an den Feldern des Filters ab, welcher Anteil fehlt.";
      return "Lies an den Feldern des Filters ab, welcher Anteil nicht durchgeht. An welcher Stelle liegt dieser Anteil, wenn das Prisma so steht?";
    default:
      if (falsch)
        return "Du hast die Flecken wie im Regenbogen den Anteilen zugeordnet. Hier zählt, wie das Prisma steht. Ordne zuerst jeden Fleck einem Anteil zu: Rot wird am wenigsten abgelenkt, Blau am meisten.";
      if (answer === farbname(ohne(WEISS, String(d["karte"]))))
        return "Das ist die Farbe der dunklen Flecken. Die Karte sieht so aus wie das, was sie zurückwirft, also wie die hellen Flecken.";
      return "Ordne jeden Fleck einem Anteil zu und nimm die Anteile der hellen Flecken. Die Karte wirft nur diese zurück.";
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Texte ohne JavaScript und für den Tutor

const mit = (l: string): string => (l === "" ? "kein Licht" : `${anteileText(l)} (${farbname(l)})`);
const nur = (l: string): string => (l === "" ? "nichts" : anteileText(l));

const angaben = (task: Task): string => {
  const d = task.daten;
  switch (task.art) {
    case "koerper":
      return `Die Lampe sendet ${mit(String(d["lampe"]))}. Der Körper wirft ${mit(String(d["koerper"]))} zurück.`;
    case "kette": {
      const fs = String(d["filter"]).split("+");
      return `Die Lampe sendet ${mit(String(d["lampe"]))}. Das Licht geht nacheinander durch ${fs.length} Filter. ${fs
        .map((f, i) => `Filter ${i + 1} lässt ${nur(f)} durch.`)
        .join(" ")} Danach trifft es einen weißen Schirm.`;
    }
    case "anteil":
      return `Die Lampe sendet ${nur(String(d["lampe"]))}. Der Gegenstand lässt ${nur(String(d["durch"]))} durch, wirft ${nur(String(d["zurueck"]))} zurück und sendet selbst ${nur(String(d["sendet"]))}. ${task.zusatz}`;
    case "prisma":
      return `Weißes Licht fällt waagerecht auf ein Prisma, dessen Spitze nach ${d["spitze"]} zeigt. Das Prisma lenkt die drei Anteile zur Basis hin ab, unterschiedlich stark. Auf dem Schirm liegen drei Flecken ${d["spitze"] === "oben" ? "unter" : "über"} der Linie, auf der das Licht ohne Prisma ankäme. ${task.zusatz}`;
    case "spektrumfilter":
      return `Weißes Licht fällt waagerecht auf ein Prisma, dessen Spitze nach ${d["spitze"]} zeigt. Zwischen Prisma und Schirm steht ein Filter, der ${mit(String(d["filter"]))} durchlässt. Der Schirm hat drei Stellen: oben, Mitte, unten. ${task.zusatz}`;
    default: {
      const sz = prismaSzene(d["spitze"] as Spitze);
      const wort: Record<Stelle, string> = { oben: "der obere", Mitte: "der mittlere", unten: "der untere" };
      const flecken = STELLEN.map(
        (st) => `${wort[st]} ${String(d["karte"]).includes(sz.anteilAn[st]) ? "hell" : "dunkel"}`,
      );
      return `Weißes Licht fällt waagerecht auf ein Prisma, dessen Spitze nach ${d["spitze"]} zeigt. Das Farbband fällt auf eine Karte. Von den drei Flecken sind ${flecken.join(", ")}.`;
    }
  }
};

export const show = (answer: Answer, _task?: Task, _props?: Props, _lang?: string): string => answer;

export function describe(task: Task, props: Props, _lang: string): { task: string; solution: string } {
  return { task: `${props.frage} ${angaben(task)}`, solution: show(task.richtig) };
}

export const template = (props: Props, _l: string): string => `${props.frage} {angaben}`;
export const params = (task: Task, _props: Props, _l: string): Record<string, string | number> => ({
  angaben: angaben(task),
});

/** Je Eintrag von about.mistakes die Antwort, die dieser Fehler gibt: nur der Eintrag der Art dieser Aufgabe. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  const gilt = task.naivWert !== task.richtig;
  return ARTEN.map((art) => (art === task.art && gilt ? task.naivWert : undefined));
}

const ABOUT: Record<Art, { task: string; mistake: string }> = {
  anteil: {
    task: "Streifen zeigen, was die Lampe sendet und was ein Gegenstand durchlässt, zurückwirft und selbst sendet. Das Kind ordnet einem Anteil den Vorgang zu (Transmission, Absorption, Emission, Zurückwerfen).",
    mistake:
      "„Licht geht durch oder wird zurückgeworfen, verschluckt wird nichts, Gegenstände senden nicht“: es wählt Transmission für alles Durchsichtige und Zurückwerfen für alles andere.",
  },
  koerper: {
    task: "Farbiges Licht beleuchtet einen Körper. Das Kind wählt die Farbe, die das Auge sieht.",
    mistake:
      "Der Körper hat seine Farbe immer: es wählt die Farbe des Körpers im weißen Licht. Oder es mischt wie im Malkasten (Gelb und Blau ergeben Grün).",
  },
  kette: {
    task: "Licht geht durch zwei oder drei Filter auf einen weißen Schirm. Das Kind wählt die Farbe auf dem Schirm.",
    mistake:
      "„Filter färben das Licht“: es wählt die Farbe des letzten Filters. Oder es mischt wie im Malkasten (Gelb und Blau ergeben Grün).",
  },
  prisma: {
    task: "Weißes Licht fällt auf ein Prisma; Strichmuster unterscheiden die Strahlen. Das Kind nennt die Stelle von Rot oder Blau oder die Farbe am Rand des Farbbands, meist für das gedrehte Prisma.",
    mistake: "Es nimmt die Reihenfolge des Regenbogens („Rot oben“) und beachtet nicht, wie das Prisma steht.",
  },
  spektrumfilter: {
    task: "Weißes Licht geht durch ein Prisma und einen Filter (Felder zeigen, was er durchlässt). Das Kind nennt die Stelle des Schirms, die dunkel bleibt, meist für das gedrehte Prisma.",
    mistake: "Es nimmt die Reihenfolge des Regenbogens („Rot oben“) und beachtet nicht, wie das Prisma steht.",
  },
  spektrumkoerper: {
    task: "Das Farbband eines Prismas fällt auf eine Karte, die nur an manchen Stellen hell bleibt. Das Kind wählt die Farbe der Karte im weißen Licht.",
    mistake: "Es ordnet die hellen Flecken wie im Regenbogen den Anteilen zu und beachtet nicht, wie das Prisma steht.",
  },
};

export const about = {
  task: Object.values(ABOUT)
    .map((a) => a.task)
    .join(" Oder: "),
  answer:
    "Eine Auswahl aus vier oder drei Antworten; danach „Prüfen“. Die Zeichnung zeigt nach „Prüfen“ den Weg des Lichts in Echtzeit.",
  correct:
    "Richtig ist, was die Rechnung aus Farbe.ts für die gezeigte Anordnung ergibt: Licht, Filter, Körper und Prisma werden Anteil für Anteil verfolgt.",
  mistakes: ARTEN.map((a) => ABOUT[a].mistake),
};
