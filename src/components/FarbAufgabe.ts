// Die Logik von FarbAufgabe.vue: Aufgaben an der Farbbox (Kapitel 5). Rein und deterministisch: gleicher Seed, gleiche
// Aufgabe. Die Prüfung rechnet mit Farbe.ts, wie die Anzeige.
// Runde 2: Vor „Prüfen“ nennt die Zeichnung Lampe, Filter, Körper und Karte nur mit ihrer Farbe („gelb“, „türkis“); die
// Felder R, G, B erscheinen erst danach. Wer antworten will, braucht die Tabelle „Farben aus Anteilen“ und die Regeln der
// Seite. Beim Prisma stehen die Namen der Strahlen erst nach „Prüfen“ da: Welcher Strahl welcher ist, folgt aus der Ablenkung.
import { mische, zufall } from "./Licht.ts";
import {
  ANTEILE,
  FILTER,
  KOERPER,
  LICHTER,
  WEISS,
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
  sendet?: string;
  sicht: "auge" | "schirm";
  spitze: Spitze;
}

export interface Task {
  art: Art;
  szene: Szene;
  /** Vor „Prüfen“ zeigt die Zeichnung nur die Farben (Namen), nicht die Felder. */
  namen: boolean;
  /** Ein Satz unter der Frage, der das Gefragte nennt. */
  zusatz: string;
  optionen: { wert: string; text: string }[];
  richtig: Answer;
  /** Die Antwort nach der wichtigsten Alltagsregel ohne die Seite. */
  naivWert: Answer;
  /** Weitere Antworten ohne die Seite (Alltagsregeln, Abkürzungen); `naivAlle` gibt alle zusammen. */
  naivMehr: Answer[];
  daten: Record<string, string | number>;
  fall: string;
  /** Nicht mehr gesetzt: Die Zeichnung zeigt immer die gefragte Lage des Prismas. */
  spitzeNach?: Spitze;
}

const gross = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Die Plätze der richtigen Option über die Seeds: jeder der vier Plätze gleich oft, ohne festen Takt. */
const PLATZ = [2, 0, 3, 1, 1, 3, 0, 2, 3, 1, 2, 0];
/** Setzt die richtige Option an den Platz, den der Seed vorgibt; die anderen bleiben in ihrer gemischten Reihenfolge. */
function platziere<T extends { wert: string }>(seed: number, richtig: string, optionen: readonly T[]): T[] {
  const r = optionen.find((o) => o.wert === richtig) as T;
  const rest = optionen.filter((o) => o.wert !== richtig);
  rest.splice(PLATZ[(Math.max(1, seed) - 1) % PLATZ.length] as number, 0, r);
  return rest;
}
const farbOptionen = (werte: string[]) => werte.map((w) => ({ wert: w, text: gross(w) }));

// ---------------------------------------------------------------------------------------------------------------
// Feste Reihenfolge statt Zufallstreffer (wie in SchattenAufgabe.ts)

/**
 * Eine feste Reihenfolge aller Fälle einer Liste: gemischt, dann reihum nach einem Schlüssel (meist der Lösung). So
 * bekommen die Seeds verschiedene Aufgaben, und kein Schlüssel kommt viel öfter vor als die anderen.
 */
function reihum<T>(liste: readonly T[], schluessel: (x: T) => string, salz: number): T[] {
  const gruppen = new Map<string, T[]>();
  for (const x of mische(zufall(salz), [...liste])) {
    const k = schluessel(x);
    gruppen.set(k, [...(gruppen.get(k) ?? []), x]);
  }
  const reihen = mische(zufall(salz + 1), [...gruppen.values()]);
  const aus: T[] = [];
  for (let i = 0; aus.length < liste.length; i++) for (const r of reihen) if (i < r.length) aus.push(r[i] as T);
  const fenster = 2 * reihen.length;
  const n = zufall(salz + 2);
  const gemischt: T[] = [];
  for (let i = 0; i < aus.length; i += fenster) gemischt.push(...mische(n, aus.slice(i, i + fenster)));
  return gemischt;
}
const nimm = <T>(liste: readonly T[], seed: number): T => liste[(Math.max(1, seed) - 1) % liste.length] as T;

/**
 * Fälle nach einem Takt: `folge` nennt für jede Nummer die Klasse (im Kreis), jede Klasse gibt ihre Fälle in der festen
 * Reihenfolge von `reihum` der Reihe nach her. So bestimmt der Takt die Anteile der Klassen.
 */
function takt<T>(seed: number, folge: string, faelle: Record<string, readonly T[]>): [string, T] {
  const i = Math.max(0, seed - 1);
  const pos = i % folge.length;
  const klasse = folge[pos] as string;
  const proRunde = folge.split("").filter((c) => c === klasse).length;
  const davor = folge
    .slice(0, pos)
    .split("")
    .filter((c) => c === klasse).length;
  const n = Math.floor(i / folge.length) * proRunde + davor;
  const liste = faelle[klasse] as readonly T[];
  return [klasse, liste[n % liste.length] as T];
}

/**
 * 67 verschiedene Fälle in fester Reihenfolge: Jeder Fall trägt Merkmale (seine Lösung, „Alltagsregel X trifft“). Gewählt
 * wird immer der Fall, dessen häufigstes Merkmal bisher am seltensten vorkam. So bleibt jede Lösung und jeder Treffer einer
 * Alltagsregel selten, und kein Fall kommt doppelt vor. Gibt die Liste weniger her, endet die Auswahl früher.
 */
function auswahl<T>(liste: readonly T[], merkmale: (x: T) => string[], salz: number, n = 67): T[] {
  const rest = mische(zufall(salz), [...liste]);
  const zahl = new Map<string, number>();
  const aus: T[] = [];
  while (aus.length < n && rest.length > 0) {
    // kein Merkmal öfter als bei 28 % der bisher gewählten Aufgaben (plus eine): so bleibt auch jeder Anfang der Liste
    // ausgewogen, und die Seeds hinter dem Ende der Liste (sie fangen vorn wieder an) ändern daran nichts
    const grenze = 0.28 * (aus.length + 1) + 1;
    let best = -1;
    let bestWert = Infinity;
    rest.forEach((x, i) => {
      const w = Math.max(0, ...merkmale(x).map((m) => zahl.get(m) ?? 0));
      if (w < bestWert && w + 1 <= grenze) {
        bestWert = w;
        best = i;
      }
    });
    if (best < 0) break;
    const x = rest.splice(best, 1)[0] as T;
    for (const m of merkmale(x)) zahl.set(m, (zahl.get(m) ?? 0) + 1);
    aus.push(x);
  }
  return aus;
}
/** Die Merkmale eines Falls: seine Lösung und jede Alltagsregel, die ihn trifft. */
const merkmaleVon = (richtig: string, naive: readonly string[]): string[] => [
  `=${richtig}`,
  ...naive.flatMap((n, i) => (n === richtig ? [`n${i}`] : [])),
];

/** Lazy berechnete Listen, damit das Laden des Moduls nichts rechnet. */
const einmal = <T>(f: () => T): (() => T) => {
  let w: T | undefined;
  return () => (w ??= f());
};

// ---------------------------------------------------------------------------------------------------------------
// Prisma: Lagen und Stellen

const STELLEN: Stelle[] = ["oben", "Mitte", "unten"];
const andere = (s: Spitze): Spitze => (s === "oben" ? "unten" : "oben");
/**
 * Die Lagen des Prismas: U Spitze unten, P Spitze oben. Die Zeichnung zeigt immer die Lage, nach der die Aufgabe fragt
 * (Laientest Runde 2: ein gedrehtes Prisma, das erst nach „Prüfen“ gedreht erscheint, führte beim Ablesen in die Irre).
 */
const LAGEN: Record<string, { vorher: Spitze; nachher: Spitze }> = {
  U: { vorher: "unten", nachher: "unten" },
  P: { vorher: "oben", nachher: "oben" },
};
/** 20 Aufgaben: 16 mit der Spitze unten, 4 mit der Spitze oben (dort stimmt die Regenbogen-Reihenfolge). */
const LAGE_FOLGE = "UUUPUUUUPUUUUPUUUUPU";
const dreh = (_spitze: Spitze): string => "";
/** Die Stellen, an denen die Anteile `l` auf dem Schirm liegen, bei dieser Lage des Prismas, von oben nach unten. */
const stellenVon = (spitze: Spitze, l: string): Stelle[] => {
  const sz = prismaSzene(spitze);
  return STELLEN.filter((s) => norm(l).includes(sz.anteilAn[s]));
};
const stellenWert = (s: readonly Stelle[]): string => (s.length === 0 ? "keine" : s.join("+"));
const STELLEN_TEXT: Record<string, string> = {
  keine: "keine Stelle",
  oben: "nur oben",
  Mitte: "nur Mitte",
  unten: "nur unten",
  "oben+Mitte": "oben und Mitte",
  "Mitte+unten": "Mitte und unten",
  "oben+unten": "oben und unten",
  "oben+Mitte+unten": "alle drei Stellen",
};
/** Asymmetrisch: die Antwort ändert sich, wenn das Prisma gedreht wird. Nur solche Fälle trennen Regel und Regenbogen. */
const ASYM = ["oben", "unten", "oben+Mitte", "Mitte+unten"];
/** Vier Optionen aus Stellen-Antworten: die richtige, die genannten Fehler, dann Auffüller; gemischt. */
function stellenwahl(next: () => number, richtig: string, fehler: string[]): { wert: string; text: string }[] {
  const liste = [...new Set([richtig, ...fehler])].filter((w) => w in STELLEN_TEXT);
  for (const w of mische(next, [...ASYM, "Mitte", "oben+unten", "keine"])) {
    if (liste.length >= 4) break;
    if (!liste.includes(w)) liste.push(w);
  }
  return mische(next, liste.slice(0, 4)).map((w) => ({ wert: w, text: STELLEN_TEXT[w] as string }));
}

/** Vier Farbnamen: die richtige, die genannten Fehler und, wenn nötig, Auffüller; an wechselnden Plätzen. */
function farbwahl(next: () => number, richtig: string, fehler: string[]): { wert: string; text: string }[] {
  const liste = [...new Set([richtig, ...fehler])];
  for (const l of mische(next, ["", "R", "G", "B", "RG", "GB", "RB", "RGB"])) {
    if (liste.length >= 4) break;
    if (!liste.includes(farbname(l))) liste.push(farbname(l));
  }
  return farbOptionen(mische(next, liste.slice(0, 4)));
}

const szene = (teil: Partial<Szene> & Pick<Szene, "art" | "name">): Szene => ({
  lampe: WEISS,
  filter: [],
  sicht: "auge",
  spitze: "oben",
  ...teil,
});

// ---------------------------------------------------------------------------------------------------------------
// Vorgang zuordnen: Was geschieht mit zwei Anteilen am Filter, am Körper oder am Leuchtschild?

type Vorgang = "Transmission" | "Absorption" | "Reflexion" | "Emission";
type Ding = "F" | "K" | "S";
interface VorgangFall {
  ding: Ding;
  lampe: string;
  x: string;
  paar: [Anteil, Anteil];
  loesung: [Vorgang, Vorgang];
}
const EIGENER: Record<Ding, Vorgang> = { F: "Transmission", K: "Reflexion", S: "Emission" };
const DING_NAME: Record<Ding, string> = { F: "Filter", K: "Körper", S: "Leuchtschild" };
const PAARE: [Anteil, Anteil][] = [
  ["R", "G"],
  ["R", "B"],
  ["G", "B"],
];

function vorgang(ding: Ding, lampe: string, x: string, a: Anteil): Vorgang | undefined {
  const ein = lampe.includes(a);
  if (ding === "S") {
    if (x.includes(a) && !ein) return "Emission";
    if (ein && !x.includes(a)) return "Absorption";
    return undefined;
  }
  if (!ein) return undefined;
  return x.includes(a) ? EIGENER[ding] : "Absorption";
}
const vorgangWert = (v: readonly [Vorgang, Vorgang]): string => v.join("|");

/**
 * Ohne die Tabelle: Wer „gelb“ für eine eigene Farbe hält, findet darin weder Rot noch Grün; türkis und magenta kennt man
 * aus dem Malkasten als Grün und Blau, Rot und Blau. So antwortet man nach Wortgefühl, Anteil für Anteil.
 */
const LAIE: Record<string, string> = { R: "R", G: "G", B: "B", RG: "", GB: "GB", RB: "RB", RGB: "RGB" };
function laienVorgang(f: VorgangFall): string {
  const x = LAIE[norm(f.x)] ?? "";
  return vorgangWert(f.paar.map((a) => (x.includes(a) ? EIGENER[f.ding] : "Absorption")) as [Vorgang, Vorgang]);
}

const VORGANG_FAELLE = einmal(() => {
  const liste: VorgangFall[] = [];
  const dinge: [Ding, readonly string[], readonly string[]][] = [
    ["F", LICHTER, FILTER],
    ["K", LICHTER, KOERPER.filter((k) => k !== "")],
    ["S", ["", ...LICHTER], FILTER],
  ];
  for (const [ding, lampen, xs] of dinge)
    for (const lampe of lampen)
      for (const x of xs)
        for (const paar of PAARE) {
          const v1 = vorgang(ding, lampe, x, paar[0]);
          const v2 = vorgang(ding, lampe, x, paar[1]);
          if (v1 && v2) liste.push({ ding, lampe, x, paar, loesung: [v1, v2] });
        }
  // Merkmale: die Lösung und die Alltagsantworten (alles wie das Ding; Farbe nach Wortgefühl ohne die Tabelle)
  return auswahl(
    liste,
    (f) => merkmaleVon(vorgangWert(f.loesung), [vorgangWert([EIGENER[f.ding], EIGENER[f.ding]]), laienVorgang(f)]),
    31,
  );
});

function anteil(seed: number): Task {
  const next = zufall(seed);
  const f = nimm(VORGANG_FAELLE(), seed);
  const eigen = EIGENER[f.ding];
  const richtig = vorgangWert(f.loesung);
  const kombis: [Vorgang, Vorgang][] = [
    [eigen, eigen],
    [eigen, "Absorption"],
    ["Absorption", eigen],
    ["Absorption", "Absorption"],
  ];
  const [a1, a2] = f.paar;
  const name = { R: "Rot", G: "Grün", B: "Blau" };
  const optionen = mische(next, kombis).map((k) => ({
    wert: vorgangWert(k),
    text: `${name[a1]}: ${k[0]}, ${name[a2]}: ${k[1]}`,
  }));
  const s =
    f.ding === "F"
      ? szene({
          art: "kette",
          name: "Eine Lampe leuchtet durch einen Filter auf einen weißen Schirm.",
          lampe: f.lampe,
          filter: [f.x],
          sicht: "schirm",
        })
      : f.ding === "K"
        ? szene({
            art: "kette",
            name: "Eine Lampe beleuchtet einen Körper, das Auge sieht ihn an.",
            lampe: f.lampe,
            koerper: f.x,
          })
        : szene({
            art: "kette",
            name: "Eine Lampe beleuchtet ein Leuchtschild, das selbst Licht sendet. Das Auge sieht es an.",
            lampe: f.lampe,
            koerper: "",
            koerperName: "Leuchtschild",
            sendet: f.x,
          });
  return {
    art: "anteil",
    szene: s,
    namen: true,
    zusatz:
      f.ding === "S"
        ? `Ein Anteil kann von der Lampe kommen oder vom Leuchtschild selbst. Welcher Vorgang gehört am Leuchtschild zum Anteil ${name[a1]}, welcher zum Anteil ${name[a2]}?`
        : `Was geschieht am ${DING_NAME[f.ding]} mit dem Anteil ${name[a1]} und mit dem Anteil ${name[a2]}?`,
    optionen,
    richtig,
    naivWert: vorgangWert([eigen, eigen]),
    naivMehr: [laienVorgang(f)],
    daten: { ding: f.ding, lampe: f.lampe, x: f.x, paar: f.paar.join("") },
    fall: richtig,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Körper im Licht: eine farbige Lampe oder ein weißer Scheinwerfer mit Filter beleuchtet einen Körper

interface KoerperFall {
  lampe: string;
  filter: string | undefined;
  k: string;
}
const lichtVon = (f: KoerperFall): string => (f.filter === undefined ? f.lampe : schnitt(f.lampe, f.filter));
interface KoerperWerte {
  richtig: string;
  naiv: string[];
}
function koerperWerte(f: KoerperFall): KoerperWerte {
  const c = lichtVon(f);
  return { richtig: farbname(schnitt(c, f.k)), naiv: [farbname(f.k), farbname(c), farbname(vereine(c, f.k))] };
}
const KOERPER_FAELLE = einmal(() => {
  const lichter: [string, string | undefined][] = [
    ...LICHTER.map((l) => [l, undefined] as [string, undefined]),
    ...FILTER.map((x) => [WEISS, x] as [string, string]),
  ];
  const alle: KoerperFall[] = lichter.flatMap(([lampe, filter]) =>
    KOERPER.filter((k) => k !== "").map((k) => ({ lampe, filter, k })),
  );
  return auswahl(
    alle,
    (f) => {
      const w = koerperWerte(f);
      return merkmaleVon(w.richtig, w.naiv);
    },
    41,
  );
});

function koerper(seed: number): Task {
  const next = zufall(seed);
  const f = nimm(KOERPER_FAELLE(), seed);
  const c = lichtVon(f);
  const richtig = farbname(schnitt(c, f.k));
  const naiv = farbname(f.k);
  const lichtFarbe = farbname(c);
  const summe = farbname(vereine(c, f.k));
  const malkasten = c === "B" && norm(f.k) === "RG" ? ["grün"] : [];
  return {
    art: "koerper",
    szene: szene({
      art: "kette",
      name:
        f.filter === undefined
          ? "Eine Lampe beleuchtet einen Körper, das Auge sieht ihn an."
          : "Ein Scheinwerfer, eine weiße Lampe mit Filter, beleuchtet einen Körper. Das Auge sieht ihn an.",
      lampe: f.lampe,
      filter: f.filter === undefined ? [] : [f.filter],
      koerper: f.k,
    }),
    namen: true,
    zusatz: "",
    optionen: farbwahl(next, richtig, [...malkasten, naiv, lichtFarbe, summe, "dunkel"]),
    richtig,
    naivWert: naiv,
    naivMehr: [lichtFarbe, summe],
    daten: { lampe: f.lampe, filter: f.filter ?? "", koerper: f.k, licht: c },
    fall: richtig === "dunkel" ? "dunkel" : "licht",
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
const ersterFilter = ([, f]: KettenFall): string => norm(f[0] as string);
const mischung = ([, f]: KettenFall): string => f.reduce((a, x) => vereine(a, x), "");
/** Mischen wie im Malkasten (Farbnamen paarweise), soweit es dort eine Farbe dieser Seite ergibt. */
const MAL: Record<string, string> = {
  "gelb+blau": "grün",
  "gelb+türkis": "grün",
  "gelb+magenta": "rot",
  "türkis+magenta": "blau",
  "rot+blau": "magenta",
  "blau+grün": "türkis",
  "grün+gelb": "grün",
  "grün+türkis": "grün",
  "blau+türkis": "blau",
};
const malMisch = (a: string, b: string): string | undefined => (a === b ? a : (MAL[`${a}+${b}`] ?? MAL[`${b}+${a}`]));
/** Die Filterfarben der Reihe nach im Malkasten gemischt; `undefined`, wo der Malkasten keine Farbe dieser Seite gibt. */
const malkasten = ([, f]: KettenFall): string | undefined =>
  f
    .slice(1)
    .reduce<string | undefined>(
      (m, x) => (m === undefined ? undefined : malMisch(m, farbname(x))),
      farbname(f[0] as string),
    );
const kettenNaiv = (c: KettenFall): string[] => [
  farbname(letzterFilter(c)),
  farbname(mischung(c)),
  farbname(ersterFilter(c)),
  malkasten(c) ?? "–",
];
const KETTEN_FAELLE = einmal(() =>
  auswahl(
    [...ketten([WEISS], [2, 3]), ...ketten(["RG", "GB", "RB"], [2])],
    (c) => merkmaleVon(farbname(ende(c)), kettenNaiv(c)),
    51,
  ),
);

function filterkette(seed: number): Task {
  const next = zufall(seed);
  const fall = nimm(KETTEN_FAELLE(), seed);
  const [lampe, filter] = fall;
  const richtig = farbname(ende(fall));
  const letzter = farbname(letzterFilter(fall));
  const erster = farbname(ersterFilter(fall));
  const misch = farbname(mischung(fall));
  const mal = malkasten(fall);
  const fehler = [...(mal !== undefined ? [mal] : []), letzter, misch, erster, "dunkel"];
  return {
    art: "kette",
    szene: szene({
      art: "kette",
      name: "Eine Lampe leuchtet durch mehrere Filter auf einen weißen Schirm.",
      lampe,
      filter: [...filter],
      sicht: "schirm",
    }),
    namen: true,
    zusatz: "",
    optionen: farbwahl(next, richtig, fehler),
    richtig,
    naivWert: letzter,
    naivMehr: [misch, erster, mal ?? "–"],
    daten: { lampe, filter: filter.join("+") },
    fall: ende(fall) === "" ? "dunkel" : "licht",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Prisma: Welche Farbe liegt oben, welche unten?

const NAME: Record<Anteil, string> = { R: "Rot", G: "Grün", B: "Blau" };
const PRISMA_LAMPEN = ["RGB", "RG", "GB", "RB"];
/** Die Antwort: die Anteile der Lampe von oben nach unten, z. B. „B-G-R“. */
const reihe = (spitze: Spitze, lampe: string): string =>
  stellenVon(spitze, lampe)
    .map((s) => prismaSzene(spitze).anteilAn[s])
    .join("-");
const reiheText = (w: string): string => {
  const t = w.split("-") as Anteil[];
  const orte = t.length === 3 ? ["oben", "Mitte", "unten"] : ["oben", "unten"];
  return t.map((a, i) => `${orte[i]} ${NAME[a]}`).join(", ");
};
const PRISMA_FAELLE = einmal(() => {
  const k: Record<string, string[]> = {};
  for (const lage of Object.keys(LAGEN)) k[lage] = reihum(PRISMA_LAMPEN, (l) => l, 60 + lage.charCodeAt(0));
  return k;
});

function prismaOptionen(next: () => number, lampe: string, richtig: string, fehler: string[]) {
  const t = lampe.split("") as Anteil[];
  let alle: string[];
  if (t.length === 3) {
    alle = ["R-G-B", "B-G-R", "G-R-B", "R-B-G", "B-R-G", "G-B-R"];
  } else {
    // zwei Anteile: die beiden Reihenfolgen, dazu Reihenfolgen mit dem Anteil, den die Lampe nicht hat
    const paare = ANTEILE.flatMap((a) => ANTEILE.filter((b) => b !== a).map((b) => `${a}-${b}`));
    alle = paare;
  }
  const liste = [...new Set([richtig, ...fehler])].filter((w) => alle.includes(w));
  for (const w of mische(next, alle)) {
    if (liste.length >= 4) break;
    if (!liste.includes(w)) liste.push(w);
  }
  return mische(next, liste.slice(0, 4)).map((w) => ({ wert: w, text: reiheText(w) }));
}

function prisma(seed: number): Task {
  const next = zufall(seed);
  const [lage, lampe] = takt(seed, LAGE_FOLGE, PRISMA_FAELLE());
  const { vorher, nachher } = LAGEN[lage] as { vorher: Spitze; nachher: Spitze };
  const richtig = reihe(nachher, lampe);
  const regenbogen = reihe("oben", lampe);
  const gezeigt = reihe(andere(nachher), lampe);
  const fehlerDrei = lampe.length === 2 ? [`${lampe[0]}-${ohne(WEISS, lampe)}`] : [];
  return {
    art: "prisma",
    szene: szene({
      art: "prisma",
      name: "Licht fällt waagerecht auf ein Prisma und danach auf einen Schirm.",
      lampe,
      spitze: vorher,
      sicht: "schirm",
    }),
    namen: true,
    zusatz: `${vorher !== nachher ? `${dreh(nachher)}Welche Farben liegen dann` : "Welche Farben liegen"} von oben nach unten auf dem Schirm?`,
    optionen: prismaOptionen(next, lampe, richtig, [regenbogen, gezeigt, reihe(andere(nachher), lampe), ...fehlerDrei]),
    richtig,
    naivWert: regenbogen,
    naivMehr: [],
    daten: { spitze: vorher, nachher, lampe, lage },
    fall: nachher === "oben" ? "standard" : "gedreht",
    ...(vorher !== nachher && { spitzeNach: nachher }),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Filter vor dem Schirm im Spektrum: Welche Stellen bleiben hell?

interface StellenFall {
  lage: string;
  lampe: string;
  x: string;
}
const SPEKTRUM_LAMPEN = ["RGB", "RG", "GB", "RB", "R", "G", "B"];
/** Die Lösung und die Antworten ohne die Seite: Regenbogen-Reihenfolge, Lage wie gezeichnet, die Lampe nicht beachtet. */
function filterWerte(f: StellenFall): { richtig: string; naiv: string[]; ohneLampe: string; gezeigt: string } {
  const { vorher, nachher } = LAGEN[f.lage] as { vorher: Spitze; nachher: Spitze };
  const an = schnitt(f.lampe, f.x);
  return {
    richtig: stellenWert(stellenVon(nachher, an)),
    naiv: [stellenWert(stellenVon("oben", an))],
    gezeigt: stellenWert(stellenVon(vorher, an)),
    ohneLampe: stellenWert(stellenVon(nachher, f.x)),
  };
}
const FILTER_FAELLE = einmal(() =>
  auswahl(
    Object.keys(LAGEN).flatMap((lage) => SPEKTRUM_LAMPEN.flatMap((lampe) => FILTER.map((x) => ({ lage, lampe, x })))),
    (f) => {
      const w = filterWerte(f);
      return merkmaleVon(w.richtig, w.naiv);
    },
    71,
  ),
);

function spektrumfilter(seed: number): Task {
  const next = zufall(seed);
  const f = nimm(FILTER_FAELLE(), seed);
  const lage = f.lage;
  const { vorher, nachher } = LAGEN[lage] as { vorher: Spitze; nachher: Spitze };
  const w = filterWerte(f);
  const { richtig, ohneLampe } = w;
  const [regenbogen] = w.naiv as [string];
  const gezeigt = stellenWert(stellenVon(andere(nachher), schnitt(f.lampe, f.x)));
  return {
    art: "spektrumfilter",
    szene: szene({
      art: "prisma",
      name: "Licht fällt auf ein Prisma, dann durch einen Filter auf einen Schirm.",
      lampe: f.lampe,
      filter: [f.x],
      spitze: vorher,
      sicht: "schirm",
    }),
    namen: true,
    zusatz: `${vorher !== nachher ? dreh(nachher) : ""}An welchen Stellen des Schirms kommt Licht an?`,
    optionen: stellenwahl(next, richtig, [regenbogen, ohneLampe, gezeigt]),
    richtig,
    naivWert: regenbogen,
    naivMehr: [],
    daten: { spitze: vorher, nachher, lampe: f.lampe, filter: f.x, lage, ohneLampe },
    fall: nachher === "oben" ? "standard" : "gedreht",
    ...(vorher !== nachher && { spitzeNach: nachher }),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Karte im Spektrum: rückwärts (helle Flecken → Farbe der Karte) und vorwärts (Lampe und Karte → helle Flecken)

const KARTEN = ["R", "G", "B", "RG", "GB", "RB"];
interface KartenFall {
  form: "R" | "V";
  spitze: Spitze;
  lampe: string;
  k: string;
}
/** R: rückwärts, die Flecken sind zu sehen, gefragt ist die Farbe der Karte; V: vorwärts, gefragt sind die hellen Flecken. */
function kartenWerte(f: KartenFall): { richtig: string; naiv: string[] } {
  if (f.form === "R") {
    const hell = stellenVon(f.spitze, f.k);
    return {
      richtig: farbname(f.k),
      naiv: [farbname(hell.map((st) => prismaSzene("oben").anteilAn[st]).join("")), farbname(ohne(WEISS, f.k))],
    };
  }
  const an = schnitt(f.lampe, f.k);
  return { richtig: stellenWert(stellenVon(f.spitze, an)), naiv: [stellenWert(stellenVon("oben", an))] };
}
const KARTEN_FAELLE = einmal(() => {
  const spitzen: Spitze[] = ["oben", "unten"];
  const rueck: KartenFall[] = spitzen.flatMap((spitze) =>
    KARTEN.map((k) => ({ form: "R" as const, spitze, lampe: WEISS, k })),
  );
  const vor: KartenFall[] = spitzen.flatMap((spitze) =>
    SPEKTRUM_LAMPEN.flatMap((lampe) => KARTEN.map((k) => ({ form: "V" as const, spitze, lampe, k }))),
  );
  return auswahl(
    [...rueck, ...vor],
    (f) => {
      const w = kartenWerte(f);
      return merkmaleVon(w.richtig, w.naiv);
    },
    81,
  );
});

function spektrumkoerper(seed: number): Task {
  const next = zufall(seed);
  const f = nimm(KARTEN_FAELLE(), seed);
  const w = kartenWerte(f);
  const basis = {
    art: "spektrumkoerper" as const,
    daten: { spitze: f.spitze, lampe: f.lampe, karte: f.k, form: f.form },
    fall: f.spitze === "oben" ? "standard" : "gedreht",
    szene: szene({
      art: "prisma",
      name: "Das Farbband eines Prismas fällt auf eine Karte.",
      lampe: f.lampe,
      koerper: f.k,
      koerperName: "Karte",
      spitze: f.spitze,
      sicht: "schirm",
    }),
    richtig: w.richtig,
    naivWert: w.naiv[0] as string,
    naivMehr: w.naiv.slice(1),
  };
  if (f.form === "R")
    return {
      ...basis,
      namen: false,
      zusatz: "Die Lampe sendet weißes Licht. Welche Farbe hat die Karte im weißen Licht?",
      optionen: farbwahl(next, w.richtig, [...w.naiv, "weiß"]),
    };
  const an = schnitt(f.lampe, f.k);
  return {
    ...basis,
    namen: true,
    zusatz: "Welche Flecken auf der Karte sind hell?",
    optionen: stellenwahl(next, w.richtig, [
      ...w.naiv,
      stellenWert(stellenVon(f.spitze, f.k)),
      stellenWert(stellenVon(andere(f.spitze), an)),
    ]),
  };
}

// ---------------------------------------------------------------------------------------------------------------

/** Die Aufgabe zu einer Nummer. */
export function generate(seed: number, props?: Props): Task {
  const t = roh(seed, props);
  return { ...t, optionen: platziere(seed, t.richtig, t.optionen) };
}

function roh(seed: number, props?: Props): Task {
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

/** Die Antwort nach der wichtigsten Alltagsregel ohne die Seite. */
export const naiv = (task: Task): Answer => task.naivWert;
/** Alle naiven Löser einer Aufgabe: die Alltagsregel von `naiv` und weitere Abkürzungen ohne die Seite. */
export const naivAlle = (task: Task): Answer[] => [task.naivWert, ...task.naivMehr];

const TABELLE = "Zerlege jede Farbe mit der Tabelle „Farben aus Anteilen“ in ihre Anteile.";

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const d = task.daten;
  const falsch = answer === task.naivWert;
  switch (task.art) {
    case "koerper":
      if (answer === "grün" && d["koerper"] === "RG" && d["licht"] === "B")
        return "Gelb und Blau ergeben Grün: So mischt man Malfarben. Hier geht es um Licht. Welche Anteile kommen beim Körper an, und welche davon wirft er zurück?";
      if (falsch)
        return `Das ist die Farbe des Körpers im weißen Licht. Hier ist das Licht nicht weiß. Der Körper kann nur zurückwerfen, was im Licht steckt. ${TABELLE}`;
      if (answer === farbname(vereine(String(d["licht"]), String(d["koerper"]))))
        return "Du hast die Anteile von Licht und Körper zusammengelegt. Zurück kommt nur, was im Licht steckt und was der Körper zurückwirft.";
      return `Ein Körper wirft nur Anteile zurück, die bei ihm ankommen und die er zurückwirft (Kasten „Merke“). ${TABELLE}`;
    case "kette":
      if (answer === "grün" && malkastenGruen(String(d["filter"]).split("+")))
        return "Gelb und Blau ergeben Grün: So mischt man Malfarben. Ein Filter mischt nichts, er nimmt nur Anteile weg. Streiche der Reihe nach, was jeder Filter nicht durchlässt.";
      if (falsch)
        return `Das ist die Farbe des letzten Filters. Ein Filter färbt das Licht nicht: Er lässt nur durch, was bei ihm ankommt. ${TABELLE} Streiche dann Filter für Filter.`;
      return `Folge dem Licht Filter für Filter. Was ein Filter nicht durchlässt, ist für die nächsten verloren. ${TABELLE}`;
    case "anteil": {
      const ding = d["ding"] as Ding;
      if (falsch)
        return ding === "F"
          ? `Ein Filter lässt nicht alles durch. Transmission gibt es nur für die Anteile seiner Farbe, den Rest verschluckt er (Absorption). ${TABELLE}`
          : ding === "K"
            ? `Ein Körper wirft nicht alles zurück. Reflexion gibt es nur für die Anteile seiner Farbe, den Rest verschluckt er (Absorption). ${TABELLE}`
            : `Emission heißt: Das Leuchtschild sendet den Anteil selbst. Ein Anteil, der schon von der Lampe kommt und nicht zur Farbe des Schilds gehört, wird verschluckt. ${TABELLE}`;
      return ding === "S"
        ? `Prüfe jeden Anteil einzeln: Sendet ihn die Lampe? Gehört er zur Farbe des Leuchtschilds? ${TABELLE}`
        : `Prüfe jeden Anteil einzeln: Gehört er zur Farbe des ${DING_NAME[ding]}s? Nur dann geht er ${ding === "F" ? "durch" : "zurück"}. ${TABELLE}`;
    }
    case "prisma":
      if (falsch)
        return "So liegen die Farben im Regenbogen. Beim Prisma zählt die Ablenkung: Es lenkt zur Basis hin ab, Rot am wenigsten. Wo liegt die Basis, wenn die Spitze nach unten zeigt?";
      if (answer === reihe(andere(d["nachher"] as Spitze), String(d["lampe"])))
        return "Die Reihenfolge stimmt, aber sie steht auf dem Kopf. Wo liegt die Basis des Prismas? Zu ihr hin lenkt es ab, Rot am wenigsten, Blau am stärksten.";
      return `Das Prisma zerlegt nur, was im Licht steckt, und lenkt zur Basis hin ab: Blau am stärksten, Rot am wenigsten. ${TABELLE}`;
    case "spektrumfilter":
      if (falsch)
        return "Du hast die Reihenfolge wie im Regenbogen genommen. Ordne zuerst die Stellen den Anteilen zu: Das Prisma lenkt zur Basis hin ab, Rot am wenigsten.";
      if (answer === d["ohneLampe"])
        return `Der Filter lässt nur durch, was bei ihm ankommt. Was sendet die Lampe? ${TABELLE}`;
      return `Licht kommt nur an, wo ein Anteil ist, den die Lampe sendet und der Filter durchlässt. ${TABELLE} Ordne dann die Anteile den Stellen zu.`;
    default:
      if (falsch)
        return "Du hast die Flecken wie im Regenbogen den Anteilen zugeordnet. Hier zählt, wie das Prisma steht. Ordne zuerst jeden Fleck einem Anteil zu: Das Prisma lenkt zur Basis hin ab, jeden Anteil verschieden stark (Kasten „Merke“).";
      if (d["form"] === "R")
        return answer === farbname(ohne(WEISS, String(d["karte"])))
          ? "Das ist die Farbe der dunklen Flecken. Die Karte sieht so aus wie das, was sie zurückwirft, also wie die hellen Flecken."
          : "Ordne jeden Fleck einem Anteil zu und nimm die Anteile der hellen Flecken. Lies die Farbe dann in der Tabelle „Farben aus Anteilen“ ab.";
      return `Ein Fleck ist nur hell, wenn sein Anteil im Licht steckt und die Karte ihn zurückwirft. ${TABELLE} Ordne dann die Anteile den Flecken zu.`;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Texte ohne JavaScript, für Bildschirmleser und für den Tutor: genau das, was die Zeichnung vor „Prüfen“ zeigt

const LICHT_NAME: Record<string, string> = {
  "": "kein Licht",
  R: "rotes Licht",
  G: "grünes Licht",
  B: "blaues Licht",
  RG: "gelbes Licht",
  GB: "türkises Licht",
  RB: "magentafarbenes Licht",
  RGB: "weißes Licht",
};
const licht = (l: string): string => LICHT_NAME[norm(l)] ?? "Licht";
const farbe = (l: string): string => (norm(l) === "" ? "nichts" : farbname(l));

const angaben = (task: Task): string => {
  const d = task.daten;
  const sz = task.szene;
  switch (task.art) {
    case "koerper":
      return `${
        d["filter"] === ""
          ? `Die Lampe sendet ${licht(String(d["lampe"]))}.`
          : `Ein Scheinwerfer: Die Lampe sendet weißes Licht, der Filter davor ist ${farbname(String(d["filter"]))}.`
      } Der Körper ist ${farbname(String(d["koerper"]))}.`;
    case "kette": {
      const fs = String(d["filter"]).split("+");
      return `Die Lampe sendet ${licht(String(d["lampe"]))}. Das Licht geht nacheinander durch ${fs.length} Filter: ${fs
        .map((f, i) => `Filter ${i + 1} ist ${farbname(f)}`)
        .join(", ")}. Danach trifft es einen weißen Schirm.`;
    }
    case "anteil": {
      const ding = d["ding"] as Ding;
      const was =
        ding === "F"
          ? `Der Filter ist ${farbname(String(d["x"]))}. Dahinter steht ein weißer Schirm.`
          : ding === "K"
            ? `Der Körper ist ${farbname(String(d["x"]))}.`
            : `Das Leuchtschild wirft nichts zurück und leuchtet selbst ${farbname(String(d["x"]))}.`;
      return `Die Lampe sendet ${licht(String(d["lampe"]))}. ${was} ${task.zusatz}`;
    }
    case "prisma":
      return `Die Lampe sendet ${licht(sz.lampe)}. Es fällt waagerecht auf ein Prisma, dessen Spitze nach ${d["spitze"]} zeigt. Die Strahlen tragen noch keine Namen. ${task.zusatz}`;
    case "spektrumfilter":
      return `Die Lampe sendet ${licht(sz.lampe)}. Es fällt waagerecht auf ein Prisma, dessen Spitze nach ${d["spitze"]} zeigt. Zwischen Prisma und Schirm steht ein Filter, er ist ${farbe(String(d["filter"]))}. Der Schirm hat drei Stellen: oben, Mitte, unten. ${task.zusatz}`;
    default: {
      if (d["form"] === "R") {
        const sz2 = prismaSzene(d["spitze"] as Spitze);
        const wort: Record<Stelle, string> = { oben: "der obere", Mitte: "der mittlere", unten: "der untere" };
        const flecken = STELLEN.map(
          (st) => `${wort[st]} ${String(d["karte"]).includes(sz2.anteilAn[st]) ? "hell" : "dunkel"}`,
        );
        return `Weißes Licht fällt waagerecht auf ein Prisma, dessen Spitze nach ${d["spitze"]} zeigt. Das Farbband fällt auf eine Karte. Von den drei Flecken sind ${flecken.join(", ")}.`;
      }
      return `Die Lampe sendet ${licht(String(d["lampe"]))}. Es fällt waagerecht auf ein Prisma, dessen Spitze nach ${d["spitze"]} zeigt. Das Farbband fällt auf eine Karte, sie ist ${farbname(String(d["karte"]))}. Die Karte hat drei Flecken: oben, Mitte, unten.`;
    }
  }
};

export function show(answer: Answer, task?: Task, _props?: Props, _lang?: string): string {
  return task?.optionen.find((o) => o.wert === answer)?.text ?? answer;
}

export function describe(task: Task, props: Props, _lang: string): { task: string; solution: string } {
  return { task: `${props.frage} ${angaben(task)}`, solution: show(task.richtig, task) };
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
    task: "Eine Lampe beleuchtet einen Filter, einen Körper oder ein Leuchtschild; vor „Prüfen“ stehen nur ihre Farben da. Das Kind ordnet zwei Anteilen je einen Vorgang zu (Transmission, Reflexion, Emission oder Absorption).",
    mistake:
      "„Ein Filter lässt alles durch, ein Körper wirft alles zurück, ein Leuchtschild sendet alles“: es wählt für beide Anteile den Vorgang, der zum Ding passt, und denkt nicht an Absorption.",
  },
  koerper: {
    task: "Eine farbige Lampe oder ein Scheinwerfer mit Filter beleuchtet einen Körper; vor „Prüfen“ stehen nur die Farben da. Das Kind wählt die Farbe, die das Auge sieht.",
    mistake:
      "Der Körper hat seine Farbe immer: es wählt die Farbe des Körpers im weißen Licht. Oder es mischt wie im Malkasten (Gelb und Blau ergeben Grün).",
  },
  kette: {
    task: "Licht geht durch zwei oder drei Filter auf einen weißen Schirm; vor „Prüfen“ stehen nur die Farben da. Das Kind wählt die Farbe auf dem Schirm.",
    mistake:
      "„Filter färben das Licht“: es wählt die Farbe des letzten Filters. Oder es mischt wie im Malkasten (Gelb und Blau ergeben Grün).",
  },
  prisma: {
    task: "Farbiges oder weißes Licht fällt auf ein Prisma, meist mit der Spitze unten; die Strahlen tragen erst nach „Prüfen“ Namen. Das Kind wählt die Reihenfolge der Farben auf dem Schirm.",
    mistake: "Es nimmt die Reihenfolge des Regenbogens („Rot oben“) und beachtet nicht, wie das Prisma steht.",
  },
  spektrumfilter: {
    task: "Licht geht durch ein Prisma und einen Filter; vor „Prüfen“ stehen nur die Farben von Lampe und Filter da. Das Kind nennt die Stellen des Schirms, an denen Licht ankommt.",
    mistake: "Es nimmt die Reihenfolge des Regenbogens („Rot oben“) und beachtet nicht, wie das Prisma steht.",
  },
  spektrumkoerper: {
    task: "Das Farbband eines Prismas fällt auf eine Karte. Das Kind wählt die Farbe der Karte aus den hellen Flecken oder sagt aus den Farben von Lampe und Karte voraus, welche Flecken hell sind.",
    mistake: "Es ordnet die Flecken wie im Regenbogen den Anteilen zu und beachtet nicht, wie das Prisma steht.",
  },
};

export const about = {
  task: Object.values(ABOUT)
    .map((a) => a.task)
    .join(" Oder: "),
  answer:
    "Eine Auswahl aus vier Antworten; danach „Prüfen“. Die Zeichnung zeigt nach „Prüfen“ die Felder R, G, B und den Weg des Lichts in Echtzeit.",
  correct:
    "Richtig ist, was die Rechnung aus Farbe.ts für die gezeigte Anordnung ergibt: Licht, Filter, Körper und Prisma werden Anteil für Anteil verfolgt.",
  mistakes: ARTEN.map((a) => ABOUT[a].mistake),
};
