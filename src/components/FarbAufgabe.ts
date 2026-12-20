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

const PAARE_KOERPER = LICHTER.flatMap((l) => KOERPER.map((k) => [l, k] as const));

function koerper(seed: number): Task {
  const next = zufall(seed);
  const gleich = next() < 0.12;
  const sieht = (l: string, k: string) => schnitt(l, k);
  let pool = PAARE_KOERPER.filter(([l, k]) => k !== "" && (norm(k) === sieht(l, k)) === gleich);
  if (!gleich) {
    const dunkel = next() < 0.25;
    pool = pool.filter(([l, k]) => (sieht(l, k) === "") === dunkel);
  }
  const [l, k] = wahl(next, pool);
  const richtig = farbname(sieht(l, k));
  const naiv = farbname(k);
  return {
    art: "koerper",
    szene: szene({
      art: "kette",
      name: "Eine Lampe beleuchtet einen Körper, das Auge sieht ihn an.",
      lampe: l,
      koerper: k,
    }),
    zusatz: "",
    optionen: farbwahl(next, richtig, [naiv, farbname(l), farbname(vereine(l, k))]),
    richtig,
    naivWert: naiv,
    daten: { lampe: l, koerper: k },
    fall: gleich ? "gleich" : sieht(l, k) === "" ? "dunkel" : "teil",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Filterkette

function filterkette(seed: number): Task {
  const next = zufall(seed);
  const wunsch = next() < 0.55 ? "licht" : "dunkel";
  const gleich = next() < 0.1;
  let wahlFilter: string[] = [];
  let lampe: string = WEISS;
  let ergebnis = "";
  for (let i = 0; i < 80; i++) {
    lampe = next() < 0.7 ? WEISS : wahl(next, ["RG", "GB", "RB"]);
    const n = next() < 0.75 ? 2 : 3;
    wahlFilter = Array.from({ length: n }, () => wahl(next, FILTER));
    ergebnis = kette({ lampe, filter: wahlFilter, sicht: "schirm" }).ende;
    const letzter = norm(wahlFilter[n - 1] as string);
    if ((ergebnis === "") !== (wunsch === "dunkel")) continue;
    if ((ergebnis === letzter) !== gleich) continue;
    break;
  }
  const richtig = farbname(ergebnis);
  const letzter = farbname(wahlFilter[wahlFilter.length - 1] as string);
  const erster = farbname(wahlFilter[0] as string);
  const mischung = farbname(wahlFilter.reduce((a, f) => vereine(a, f), ""));
  return {
    art: "kette",
    szene: szene({
      art: "kette",
      name: "Eine Lampe leuchtet durch mehrere Filter auf einen weißen Schirm.",
      lampe,
      filter: wahlFilter,
      sicht: "schirm",
    }),
    zusatz: "",
    optionen: farbwahl(next, richtig, [letzter, mischung, erster]),
    richtig,
    naivWert: letzter,
    daten: { lampe, filter: wahlFilter.join("+") },
    fall: ergebnis === "" ? "dunkel" : "licht",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Was geschieht mit einem Anteil: Transmission, Absorption, Emission oder Zurückwerfen

const VORGAENGE = ["Transmission", "Absorption", "Emission", "Zurückwerfen"] as const;
type Vorgang = (typeof VORGAENGE)[number];
// 20 Aufgaben im Wechsel: 9 verschluckt, 6 selbst gesendet, 3 durchgelassen, 2 zurückgeworfen
const ANTEIL_FOLGE = "AEATAEAZAEATAEAZAEAT";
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

function prisma(seed: number): Task {
  const next = zufall(seed);
  const spitze: Spitze = next() < 0.8 ? "unten" : "oben";
  const sz = prismaSzene(spitze);
  const wo = next() < 0.5 ? "oben" : "unten";
  const nachFarbe = seed % 2 === 0;
  const basis = {
    art: "prisma" as const,
    szene: szene({
      art: "prisma",
      name: "Weißes Licht fällt waagerecht auf ein Prisma und danach auf einen Schirm.",
      spitze,
      sicht: "schirm",
    }),
    daten: { spitze },
    fall: spitze === "oben" ? "standard" : "gedreht",
  };
  if (nachFarbe) {
    return {
      ...basis,
      zusatz: `Gefragt ist der ${wo === "oben" ? "obere" : "untere"} Rand des Farbbands.`,
      optionen: farbOptionen(mische(next, ["rot", "grün", "blau"])),
      richtig: farbname(sz.anteilAn[wo]),
      naivWert: farbname(REGENBOGEN[wo]),
    };
  }
  const a: Anteil = next() < 0.5 ? "R" : "B";
  return {
    ...basis,
    zusatz: `Gefragt ist der ${anteilAdj(a)} (${a}).`,
    optionen: stellenOptionen(),
    richtig: sz.stelle[a],
    naivWert: a === "R" ? "oben" : "unten",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Filter vor dem Schirm im Spektrum

function spektrumfilter(seed: number): Task {
  const next = zufall(seed);
  const spitze: Spitze = next() < 0.85 ? "unten" : "oben";
  const sz = prismaSzene(spitze);
  const r = next();
  const filter = r < 0.4 ? "RG" : r < 0.85 ? "GB" : "RB";
  const fehlt = ohne(WEISS, filter) as Anteil;
  const stelle = sz.stelle[fehlt];
  const naiv = (Object.keys(REGENBOGEN) as Stelle[]).find((s) => REGENBOGEN[s] === fehlt) as Stelle;
  return {
    art: "spektrumfilter",
    szene: szene({
      art: "prisma",
      name: "Weißes Licht fällt auf ein Prisma, dann durch einen Filter auf einen Schirm.",
      filter: [filter],
      spitze,
      sicht: "schirm",
    }),
    zusatz: "",
    optionen: stellenOptionen(),
    richtig: stelle,
    naivWert: naiv,
    daten: { spitze, filter },
    fall: spitze === "oben" ? "standard" : "gedreht",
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
      if (answer === farbname(String(d["lampe"])))
        return "Das ist die Farbe der Lampe. Der Körper wirft aber nur die Anteile zurück, die in seinem Streifen gefüllt sind. Vergleiche die Felder.";
      if (answer === farbname(vereine(String(d["lampe"]), String(d["koerper"]))))
        return "Du hast die Anteile von Lampe und Körper zusammengelegt. Zurück kommt nur, was in beiden Streifen vorkommt.";
      return "Prüfe Feld für Feld: Welche Anteile sendet die Lampe, und welche davon wirft der Körper zurück?";
    case "kette":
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
        return "So steht es oft im Regenbogen. Hier zählt aber, wie das Prisma steht. Schau, wohin das Prisma die Strahlen ablenkt und welcher Strahl der gestrichelten Linie am nächsten bleibt.";
      return "Vergleiche, wie weit jeder Strahl von der gestrichelten Linie abweicht. Rot wird am wenigsten abgelenkt, Blau am meisten.";
    case "spektrumfilter":
      if (falsch)
        return "Du hast die Reihenfolge wie im Regenbogen genommen. Hier zählt, wie das Prisma steht: Ordne zuerst die Strahlen den Anteilen zu und prüfe dann, welchen Anteil der Filter nicht durchlässt.";
      return "Ordne zuerst die drei Strahlen den Anteilen zu: Rot wird am wenigsten abgelenkt, Blau am meisten. Lies dann am Filter ab, welcher Anteil fehlt.";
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

const angaben = (task: Task): string => {
  const d = task.daten;
  switch (task.art) {
    case "koerper":
      return `Die Lampe sendet ${mit(String(d["lampe"]))}. Der Körper wirft ${mit(String(d["koerper"]))} zurück.`;
    case "kette": {
      const fs = String(d["filter"]).split("+");
      return `Die Lampe sendet ${mit(String(d["lampe"]))}. Das Licht geht nacheinander durch ${fs.length} Filter. ${fs
        .map((f, i) => `Filter ${i + 1} lässt ${mit(f)} durch.`)
        .join(" ")} Danach trifft es einen weißen Schirm.`;
    }
    case "anteil":
      return `Die Lampe sendet ${mit(String(d["lampe"]))}. Der Gegenstand lässt ${mit(String(d["durch"]))} durch, wirft ${mit(String(d["zurueck"]))} zurück und sendet selbst ${mit(String(d["sendet"]))}. ${task.zusatz}`;
    case "prisma":
      return `Weißes Licht fällt waagerecht auf ein Prisma, dessen Spitze nach ${d["spitze"]} zeigt. Das Prisma lenkt die drei Anteile zur Basis hin ab, unterschiedlich stark. Auf dem Schirm liegen drei Flecken ${d["spitze"] === "oben" ? "unter" : "über"} der Linie, auf der das Licht ohne Prisma ankäme. ${task.zusatz}`;
    case "spektrumfilter":
      return `Weißes Licht fällt waagerecht auf ein Prisma, dessen Spitze nach ${d["spitze"]} zeigt. Zwischen Prisma und Schirm steht ein Filter, der ${mit(String(d["filter"]))} durchlässt. Der Schirm hat drei Stellen: oben, Mitte, unten.`;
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
    task: "Eine Lampe beleuchtet einen Gegenstand. Streifen mit drei Feldern (R, G, B) zeigen, was die Lampe sendet und was der Gegenstand durchlässt, zurückwirft und selbst sendet. Das Kind ordnet einem genannten Anteil den Vorgang zu: Transmission, Absorption, Emission oder Zurückwerfen.",
    mistake:
      "„Licht geht durch oder wird zurückgeworfen, verschluckt wird nichts, Gegenstände senden nicht“: es wählt Transmission für alles Durchsichtige und Zurückwerfen für alles andere.",
  },
  koerper: {
    task: "Eine Lampe mit farbigem Licht beleuchtet einen Körper, der bestimmte Anteile zurückwirft. Das Kind wählt die Farbe, die das Auge sieht.",
    mistake:
      "Der Körper hat seine Farbe immer, auch im farbigen Licht: es wählt die Farbe des Körpers im weißen Licht.",
  },
  kette: {
    task: "Weißes oder farbiges Licht geht durch zwei oder drei Filter auf einen weißen Schirm. Das Kind wählt die Farbe auf dem Schirm.",
    mistake: "„Filter färben das Licht“: es wählt die Farbe des letzten Filters, ohne die Filter davor zu beachten.",
  },
  prisma: {
    task: "Weißes Licht fällt auf ein Prisma, dessen Spitze nach oben oder unten zeigt. Das Kind nennt die Farbe am oberen oder unteren Rand des Farbbands oder die Stelle von Rot oder Blau.",
    mistake: "Es nimmt die Reihenfolge des Regenbogens („Rot oben“) und beachtet nicht, wie das Prisma steht.",
  },
  spektrumfilter: {
    task: "Weißes Licht geht durch ein Prisma und dann durch einen Filter, der zwei Anteile durchlässt. Das Kind nennt die Stelle des Schirms, an der es dunkel bleibt.",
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
