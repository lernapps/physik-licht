// Die Logik von LinsenAufgabe.vue: Aufgaben an der Linsenbox (Sammellinse und Auge). Rein und deterministisch: gleicher
// Seed, gleiche Aufgabe. Die Prüfung rechnet mit Linsen.ts und Licht.ts, wie die Anzeige. Die Zahlen einer Aufgabe stehen in
// der Zeichnung (Skala in Kästchen), nicht im Aufgabentext. Vor „Prüfen“ zeigt die Zeichnung weder Strahlen noch Bild.
//
// Runde 2: Jede Art hat eine feste Liste aller gültigen Aufgaben, mit `reihum` nach der Lösung (und dem Platz der
// richtigen Option) verteilt, und `nimm` wählt nach dem Seed. So kommt keine Antwort viel öfter vor als die anderen.
// Wo es nur zwei oder drei Antworten gäbe, fragt die Aufgabe nach zwei Teilen (zwei Strahlen, zwei Augen).
import { mische, zahl, zufall } from "./Licht.ts";
import { abbildung, augenBild, brillenBrennweite, hoeheVon, scharfeBrennweite, schirmBild } from "./Linsen.ts";
import type { Deck, Hilfsstrahl, Stell, Zeige } from "./Linsen.ts";

export type Art = "schirm" | "bild" | "strahl" | "abdecken" | "naeher" | "bildpunkt" | "brille" | "nah" | "bildhoehe";
export const ARTEN: Art[] = [
  "schirm",
  "bild",
  "strahl",
  "abdecken",
  "naeher",
  "bildpunkt",
  "brille",
  "nah",
  "bildhoehe",
];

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
  G?: number;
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
  einfall?: Hilfsstrahl[];
  erst?: boolean;
}

export interface Option {
  wert: string;
  text: string;
}
/** Ein Teil einer Antwort: je Strahl oder je Auge eine Auswahl. */
export interface Teil {
  name: string;
  optionen: Option[];
}

export interface Task {
  art: Art;
  /** wahl: eine Option; regler: eine Zahl am Regler; teile: je Teil eine Option, die Antwort ist „a,b“. */
  eingabe: "wahl" | "regler" | "teile";
  optionen: Option[];
  teile: Teil[];
  richtig: Answer;
  /** Die Zeichnungen vor „Prüfen“ (eine, bei zwei Augen zwei). */
  vorher: Anzeige[];
  /** Die Zeichnungen nach „Prüfen“, ohne die Antwort der Lernenden (die Anzeige setzt sie ein). */
  nachher: Anzeige[];
  /** Die Namen der Zeichnungen, wenn es mehrere sind. */
  titel: string[];
  einheit: string;
  daten: Record<string, number | string>;
  fall: string;
}

/** Nach „Prüfen“ gibt es keine Hilfen zum Stellen mehr. */
const ohneHilfe = ({ hilfe: _hilfe, ...rest }: Anzeige): Anzeige => rest;

// ---------------------------------------------------------------------------------------------------------------
// Feste Reihenfolge statt Zufallstreffer (wie SchattenAufgabe.ts)

/**
 * Eine feste Reihenfolge aller Aufgaben einer Liste: gemischt, dann reihum nach dem Schlüssel (meist die Lösung). So
 * bekommen die Seeds 1 bis 67 verschiedene Aufgaben, und kein Schlüssel kommt viel öfter vor als die anderen.
 */
function reihum<T>(liste: readonly T[], schluessel: (x: T) => string | number, salz: number): T[] {
  const gruppen = new Map<string, T[]>();
  for (const x of mische(zufall(salz), [...liste])) {
    const k = String(schluessel(x));
    gruppen.set(k, [...(gruppen.get(k) ?? []), x]);
  }
  const reihen = mische(zufall(salz + 1), [...gruppen.values()]);
  const aus: T[] = [];
  for (let i = 0; aus.length < liste.length; i++) for (const r of reihen) if (i < r.length) aus.push(r[i] as T);
  // in Fenstern von zwei Runden mischen: die Schlüssel bleiben gleich verteilt, folgen aber keinem Takt
  const fenster = 2 * reihen.length;
  const n = zufall(salz + 2);
  const gemischt: T[] = [];
  for (let i = 0; i < aus.length; i += fenster) gemischt.push(...mische(n, aus.slice(i, i + fenster)));
  return gemischt;
}
const nimm = <T>(liste: readonly T[], seed: number): T => liste[(seed - 1) % liste.length] as T;
/** Einmal rechnen, dann behalten. */
function einmal<T>(f: () => T): () => T {
  let wert: T | undefined;
  return () => (wert ??= f());
}
const halbe = (x: number): number[] => {
  const aus: number[] = [];
  for (let i = 0; i <= x * 2; i++) aus.push(i / 2);
  return aus;
};
const auf05 = (x: number): number => Math.round(x * 2) / 2;
const nah0 = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;

/** Die richtige Option an Platz `platz`, die anderen in fester Reihenfolge darum herum. */
function setze(richtig: Option, andere: readonly Option[], platz: number): Option[] {
  const aus = [...andere];
  aus.splice(platz, 0, richtig);
  return aus;
}

/** Die Brennweiten der Sammellinse in Kästchen. */
const FS = [1.5, 2, 2.5, 3, 3.5, 4];
/** Die Höhen des Pfeils in Kästchen. */
const HOEHEN = [1, 1.5, 2];
const GS = halbe(12).filter((g) => g >= 1);

const bildweiteVon = (f: number, g: number): number => abbildung(g, f).b;
const scharfBei = (g: number, f: number, G: number, s: number): boolean =>
  schirmBild({ g, f, s, deckLinse: "keine", deckGegenstand: "keine", G })?.scharf === true;

/** Linsen, bei denen ein Bild auf dem Schirm entsteht und die drei Hilfsstrahlen die Linse treffen. */
interface Lage {
  f: number;
  g: number;
  G: number;
  b: number;
}
const ABBILDUNGEN = einmal((): Lage[] => {
  const aus: Lage[] = [];
  for (const f of FS)
    for (const g of GS)
      for (const G of HOEHEN) {
        if (g <= f) continue;
        const b = bildweiteVon(f, g);
        // der Brennpunktstrahl trifft die Linse, das Bild passt in die Zeichnung
        if ((G * f) / (g - f) > 3.2 || b < 2 || b > 9 || (G * b) / g > 3.4) continue;
        aus.push({ f, g, G, b });
      }
  return aus;
});

// ---------------------------------------------------------------------------------------------------------------
// Schirm: den Schirm (Regler „Schirm“) dorthin stellen, wo das Bild scharf ist

interface SchirmFall extends Lage {
  s: number;
}
const SCHIRM = einmal(() => {
  const liste: SchirmFall[] = [];
  for (const f of [1, ...FS, 4.5])
    for (const g of GS)
      for (const G of HOEHEN) {
        if (g <= 1.45 * f || g === 2 * f) continue;
        const b = bildweiteVon(f, g);
        if (b < 2 || b > 9 || Math.abs(b - g) < 1 || Math.abs(b - f) < 1 || Math.abs(b - 2 * f) < 0.5) continue;
        if ((G * b) / g > 3.4 || (G * f) / (g - f) > 3.2) continue;
        const scharf = halbe(9).filter((s) => s >= 1 && scharfBei(g, f, G, s));
        if (scharf.length !== 1) continue;
        liste.push({ f, g, G, b, s: scharf[0] as number });
      }
  return reihum(liste, (c) => c.s, 31);
});

function schirm(seed: number): Task {
  const { f, g, G, b, s } = nimm(SCHIRM(), seed);
  const a: Anzeige = {
    art: "linse",
    g,
    f,
    G,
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
    teile: [],
    richtig: s,
    vorher: [a],
    nachher: [{ ...ohneHilfe(a), zeigen: ["zweif", "bild", "strahlen"] }],
    titel: [],
    einheit: "Kästchen",
    daten: { g, f, G, b: s, bGenau: b },
    fall: g > 2 * f ? "aussen" : "innen",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Bild: Größe und Lage des Bildes aus der Zone des Gegenstands (Tabelle der Seite)

const GROESSE = { gr: "größer als er", kl: "kleiner als er", gl: "genauso groß" } as const;
const LAGE = { kopf: "verkehrt herum", auf: "richtig herum" } as const;
const BILD_OPTIONEN: Option[] = [
  ...(Object.keys(GROESSE) as (keyof typeof GROESSE)[]).flatMap((gr) =>
    (Object.keys(LAGE) as (keyof typeof LAGE)[]).map((la) => ({
      wert: `${gr}-${la}`,
      text: `${GROESSE[gr]}, ${LAGE[la]}`,
    })),
  ),
  { wert: "kein", text: "kein Bild auf dem Schirm" },
];
const opt = (liste: readonly Option[], wert: string): Option => liste.find((o) => o.wert === wert) as Option;

type BildZone = "klein" | "gross" | "gleich" | "vor";
interface BildFall {
  f: number;
  g: number;
  G: number;
  zone: BildZone;
  richtig: string;
  optionen: Option[];
}
const BILD_RICHTIG: Record<BildZone, string> = { klein: "kl-kopf", gross: "gr-kopf", gleich: "gl-kopf", vor: "kein" };
// „richtig herum“ gehört immer dazu: die Fehlvorstellung von der Lupe
const BILD_AUFRECHT: Record<BildZone, string> = { klein: "kl-auf", gross: "gr-auf", gleich: "gl-auf", vor: "gr-auf" };

const BILD = einmal(() => {
  const liste: BildFall[] = [];
  const n = zufall(41);
  for (const f of FS)
    for (const g of GS)
      for (const G of HOEHEN) {
        if (nah0(g, f) || g < 1) continue;
        const zone: BildZone = g < f ? "vor" : g === 2 * f ? "gleich" : g > 2 * f ? "klein" : "gross";
        if (zone !== "vor") {
          const b = bildweiteVon(f, g);
          if (b > 9 || (G * f) / (g - f) > 3.2 || (G * b) / g > 3.4) continue;
        }
        const r = opt(BILD_OPTIONEN, BILD_RICHTIG[zone]);
        const auf = opt(BILD_OPTIONEN, BILD_AUFRECHT[zone]);
        const rest = mische(
          n,
          BILD_OPTIONEN.filter((o) => o !== r && o !== auf),
        );
        // drei Varianten der übrigen Optionen, jede richtige Stelle
        for (let v = 0; v < 3; v++) {
          const andere = mische(n, [auf, ...rest.filter((_, i) => i !== v).slice(0, 2)]);
          for (let platz = 0; platz < 4; platz++)
            liste.push({ f, g, G, zone, richtig: r.wert, optionen: setze(r, andere, platz) });
        }
      }
  return reihum(liste, (c) => `${c.richtig}-${c.optionen.findIndex((o) => o.wert === c.richtig)}`, 42);
});

function bild(seed: number): Task {
  const { f, g, G, zone, richtig, optionen } = nimm(BILD(), seed);
  const a: Anzeige = { art: "linse", g, f, G, zeigen: ["zweif"], erst: true };
  return {
    art: "bild",
    eingabe: "wahl",
    optionen,
    teile: [],
    richtig,
    vorher: [a],
    nachher: [{ ...a, schirm: g > f ? bildweiteVon(f, g) : 5, zeigen: ["zweif", "bild", "strahlen"] }],
    titel: [],
    einheit: "",
    daten: { g, f, G, zone },
    fall: zone,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Strahl: zwei Strahlen A und B von der Spitze; wie laufen sie hinter der Linse weiter?

const STRAHL_OPTIONEN: Option[] = [
  { wert: "parallel", text: "parallel zur Achse weiter" },
  { wert: "brennpunkt", text: "weiter durch den rechten F" },
  { wert: "gerade", text: "gerade weiter, ohne Knick" },
  { wert: "zweif", text: "weiter durch den rechten 2F" },
];
const STRAHL_RICHTIG: Record<Hilfsstrahl, string> = { parallel: "brennpunkt", brenn: "parallel", mitte: "gerade" };
const PAARE: readonly (readonly [Hilfsstrahl, Hilfsstrahl])[] = [
  ["parallel", "brenn"],
  ["brenn", "parallel"],
  ["mitte", "brenn"],
  ["brenn", "mitte"],
  ["parallel", "mitte"],
  ["mitte", "parallel"],
];
interface StrahlFall extends Lage {
  paar: readonly [Hilfsstrahl, Hilfsstrahl];
  k: number;
}
const STRAHL = einmal(() => {
  const liste: StrahlFall[] = [];
  let k = 0;
  for (const l of ABBILDUNGEN()) for (const paar of PAARE) liste.push({ ...l, paar, k: k++ });
  // der Brennpunktstrahl kennt man nur von dieser Seite: Paare mit ihm zählen doppelt
  return reihum(
    liste,
    (c) => (c.paar.includes("brenn") ? `${c.paar.join("-")}-${Math.floor(c.k / PAARE.length) % 2}` : c.paar.join("-")),
    51,
  );
});

function strahl(seed: number): Task {
  const { f, g, G, paar } = nimm(STRAHL(), seed);
  const a: Anzeige = { art: "linse", g, f, G, zeigen: ["zweif"], einfall: [...paar], erst: true };
  return {
    art: "strahl",
    eingabe: "teile",
    optionen: [],
    teile: [
      { name: "Strahl A", optionen: STRAHL_OPTIONEN },
      { name: "Strahl B", optionen: STRAHL_OPTIONEN },
    ],
    richtig: paar.map((p) => STRAHL_RICHTIG[p]).join(","),
    vorher: [a],
    nachher: [a],
    titel: [],
    einheit: "",
    daten: { g, f, G, einfall: paar.join(",") },
    fall: paar.join("-"),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Abdecken: Linse, Gegenstand oder beides halb abgedeckt; wie sieht das Bild auf dem Schirm aus?

const DECK_OPTIONEN: Option[] = [
  { wert: "dunkel", text: "ganz da, nur dunkler" },
  { wert: "hell", text: "ganz da, gleich hell" },
  { wert: "oben", text: "oben fehlt, gleich hell" },
  { wert: "unten", text: "unten fehlt, gleich hell" },
  { wert: "oben-dunkel", text: "oben fehlt, dunkler" },
  { wert: "unten-dunkel", text: "unten fehlt, dunkler" },
];
const kehr = (d: Deck): "oben" | "unten" => (d === "oben" ? "unten" : "oben");
/** Die richtige Antwort: die Linse halb abgedeckt macht das Bild dunkler; das Bild steht auf dem Kopf. */
function deckRichtig(deckLinse: Deck, deckGegenstand: Deck): string {
  const dunkel = deckLinse !== "keine";
  if (deckGegenstand === "keine") return "dunkel";
  return kehr(deckGegenstand) + (dunkel ? "-dunkel" : "");
}
/** Alltagsregel: der abgedeckte Teil fehlt an derselben Stelle, gleich hell. */
function deckAlltag(deckLinse: Deck, deckGegenstand: Deck): string {
  return deckGegenstand !== "keine" ? deckGegenstand : deckLinse;
}
interface DeckFall extends Lage {
  deckLinse: Deck;
  deckGegenstand: Deck;
  optionen: Option[];
  richtig: string;
}
const DECK_PAARE: readonly (readonly [Deck, Deck])[] = [
  ["oben", "keine"],
  ["unten", "keine"],
  ["keine", "oben"],
  ["keine", "unten"],
  ["oben", "oben"],
  ["unten", "oben"],
  ["oben", "unten"],
  ["unten", "unten"],
];
const DECK = einmal(() => {
  const liste: DeckFall[] = [];
  const n = zufall(61);
  for (const l of ABBILDUNGEN().filter((x) => x.G >= 1.5))
    for (const [deckLinse, deckGegenstand] of DECK_PAARE) {
      const richtig = opt(DECK_OPTIONEN, deckRichtig(deckLinse, deckGegenstand));
      const alltag = opt(DECK_OPTIONEN, deckAlltag(deckLinse, deckGegenstand));
      const rest = mische(
        n,
        DECK_OPTIONEN.filter((o) => o !== richtig && o !== alltag),
      ).slice(0, 2);
      const andere = mische(n, [alltag, ...rest]);
      for (let platz = 0; platz < 4; platz++)
        liste.push({
          ...l,
          deckLinse,
          deckGegenstand,
          richtig: richtig.wert,
          optionen: setze(richtig, andere, platz),
        });
    }
  // „ganz, nur dunkler“ und „… fehlt, dunkler“ je doppelt so oft wie „… fehlt, gleich hell“: die halbe Linse zählt
  return reihum(
    liste,
    (c) =>
      `${c.richtig}-${c.deckGegenstand === "keine" || c.deckLinse !== "keine" ? c.deckLinse : ""}-${c.optionen.findIndex((o) => o.wert === c.richtig)}`,
    62,
  );
});

function abdecken(seed: number): Task {
  const { f, g, G, b, deckLinse, deckGegenstand, optionen, richtig } = nimm(DECK(), seed);
  const a: Anzeige = {
    art: "linse",
    g,
    f,
    G,
    schirm: b,
    deckLinse,
    deckGegenstand,
    zeigen: ["zweif", "bild"],
    erst: true,
  };
  return {
    art: "abdecken",
    eingabe: "wahl",
    optionen,
    teile: [],
    richtig,
    vorher: [a],
    nachher: [{ ...a, zeigen: ["zweif", "bild", "strahlen"] }],
    titel: [],
    einheit: "",
    daten: { g, f, G, deckLinse, deckGegenstand },
    fall: deckLinse === "keine" ? "gegenstand" : deckGegenstand === "keine" ? "linse" : "beides",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Näher: der Gegenstand rückt an die gepunktete Stelle; wo steht der Schirm dann?

type Zone = "aussen" | "innen" | "zweif" | "vor";
const zoneVon = (g: number, f: number): Zone =>
  g < f ? "vor" : g === 2 * f ? "zweif" : g > 2 * f ? "aussen" : "innen";
const NAEHER_OPTIONEN: Option[] = [
  { wert: "zw", text: "zwischen F und 2F" },
  { wert: "zweif", text: "auf dem Punkt 2F" },
  { wert: "hinter", text: "weiter hinten als 2F" },
  { wert: "nirgends", text: "nirgends scharf" },
];
/** Wo der Schirm steht, wenn der Gegenstand in `zone` liegt (Tabelle der Seite). */
const NAEHER_RICHTIG: Record<Zone, string> = { aussen: "zw", zweif: "zweif", innen: "hinter", vor: "nirgends" };
interface NaeherFall {
  f: number;
  g1: number;
  g2: number;
  G: number;
  b1: number;
  zone: Zone;
  rueckt: "ran" | "weg";
  optionen: Option[];
  k: number;
}
const NAEHER = einmal(() => {
  const liste: NaeherFall[] = [];
  const n = zufall(71);
  let k = 0;
  for (const l of ABBILDUNGEN().filter((x) => x.G <= 1.5))
    for (const g2 of GS) {
      const { f, g: g1, G, b: b1 } = l;
      if (Math.abs(g1 - g2) < 1 || nah0(g2, f)) continue;
      const zone = zoneVon(g2, f);
      if (zone !== "vor") {
        const b2 = bildweiteVon(f, g2);
        if (b2 > 9 || Math.abs(b2 - b1) < 1 || (G * f) / (g2 - f) > 3.2 || (G * b2) / g2 > 3.4) continue;
      }
      const r = opt(NAEHER_OPTIONEN, NAEHER_RICHTIG[zone]);
      const andere = mische(
        n,
        NAEHER_OPTIONEN.filter((o) => o !== r),
      );
      for (let platz = 0; platz < 4; platz++)
        liste.push({
          f,
          g1,
          g2,
          G,
          b1,
          zone,
          rueckt: g2 < g1 ? "ran" : "weg",
          optionen: setze(r, andere, platz),
          k: k++,
        });
    }
  // jede Lösung gleich oft, und je Lösung (außer „nirgends“) gleich oft heran und weg
  return reihum(
    liste,
    (c) =>
      `${c.zone === "vor" ? `vor-${c.k % 2}` : `${c.zone}-${c.rueckt}`}-${c.optionen.findIndex((o) => o.wert === NAEHER_RICHTIG[c.zone])}`,
    72,
  );
});

function naeher(seed: number): Task {
  const { f, g1, g2, G, b1, zone, rueckt, optionen } = nimm(NAEHER(), seed);
  const a: Anzeige = { art: "linse", g: g1, f, G, schirm: b1, geist: g2, zeigen: ["zweif", "bild"] };
  const b2 = zone === "vor" ? b1 : bildweiteVon(f, g2);
  return {
    art: "naeher",
    eingabe: "wahl",
    optionen,
    teile: [],
    richtig: NAEHER_RICHTIG[zone],
    vorher: [a],
    nachher: [
      {
        ...a,
        g: g2,
        schirm: b2,
        geist: g1,
        ...(zone === "vor" ? {} : { schirmAlt: b1 }),
        zeigen: ["zweif", "bild", "strahlen"],
        erst: true,
      },
    ],
    titel: [],
    einheit: "",
    daten: { g1, g2, f, G, b1, b2, rueckt },
    fall: `${rueckt}-${zone}`,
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
const AUGEN_FAELLE = einmal(() => {
  const aus: AugenFall[] = [];
  for (const L of [5, 6, 7])
    for (const fe of [3, 4, 5, 6, 7, 8, 9])
      for (const g of [0, 6, 9, 12]) {
        if (g > 0 && g <= fe) continue;
        const b = g === 0 ? fe : bildweiteVon(fe, g);
        if (g > 0 && (b > 9 || (Math.abs(b - L) >= 0.01 && Math.abs(b - L) < 2))) continue;
        if (g === 0 && Math.abs(fe - L) >= 0.01 && Math.abs(fe - L) < 2) continue;
        aus.push({ L, fe, g, lage: Math.abs(b - L) < 0.01 ? "auf" : b < L ? "vor" : "hinter" });
      }
  return aus;
});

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

/** Alle Paare zweier verschiedener Augen, reihum nach der Antwort für beide. */
function augenPaare(faelle: readonly AugenFall[], salz: number): [AugenFall, AugenFall][] {
  const liste: [AugenFall, AugenFall][] = [];
  for (const a of faelle) for (const b of faelle) if (a !== b) liste.push([a, b]);
  return reihum(liste, ([a, b]) => `${a.lage},${b.lage}`, salz);
}
const BILDPUNKT = einmal(() => augenPaare(AUGEN_FAELLE(), 81));

const LAGE_OPTIONEN: Option[] = [
  { wert: "vor", text: "vor der Netzhaut" },
  { wert: "auf", text: "auf der Netzhaut" },
  { wert: "hinter", text: "hinter der Netzhaut" },
];

function bildpunkt(seed: number): Task {
  const paar = nimm(BILDPUNKT(), seed);
  const vorher = paar.map((c) => augenAnzeige(c));
  return {
    art: "bildpunkt",
    eingabe: "teile",
    optionen: [],
    teile: [
      { name: "Auge A", optionen: LAGE_OPTIONEN },
      { name: "Auge B", optionen: LAGE_OPTIONEN },
    ],
    richtig: paar.map((c) => c.lage).join(","),
    vorher,
    nachher: vorher.map((a) => ({ ...a, zeigen: ["f", "strahlen", "bildpunkt"] as Zeige[] })),
    titel: ["Auge A", "Auge B"],
    einheit: "",
    daten: {
      L1: paar[0].L,
      fe1: paar[0].fe,
      g1: paar[0].g,
      L2: paar[1].L,
      fe2: paar[1].fe,
      g2: paar[1].g,
    },
    fall: paar.map((c) => (c.g === 0 ? "fern" : "nah")).join(","),
  };
}

const BRILLE_OPTIONEN: Option[] = [
  { wert: "sammel", text: "eine Sammellinse" },
  { wert: "zerstreu", text: "eine Zerstreuungslinse" },
  { wert: "keine", text: "keine Brille" },
];
const BRILLE_RICHTIG = { vor: "zerstreu", hinter: "sammel", auf: "keine" } as const;
const BRILLE = einmal(() =>
  augenPaare(
    AUGEN_FAELLE().filter((c) => c.g === 0),
    91,
  ),
);

/** Die Brennweite der Brille, die zur Antwort gehört: dieselbe Stärke, mit dem Vorzeichen der Antwort. */
export function brilleZu(staerke: number, answer: string | undefined): number {
  if (answer !== "sammel" && answer !== "zerstreu") return 0;
  const f0 = Math.abs(staerke) || 12;
  return answer === "sammel" ? f0 : -f0;
}

function brille(seed: number): Task {
  const paar = nimm(BRILLE(), seed);
  const vorher = paar.map((c) => augenAnzeige(c));
  return {
    art: "brille",
    eingabe: "teile",
    optionen: [],
    teile: [
      { name: "Auge A", optionen: BRILLE_OPTIONEN },
      { name: "Auge B", optionen: BRILLE_OPTIONEN },
    ],
    richtig: paar.map((c) => BRILLE_RICHTIG[c.lage]).join(","),
    vorher,
    nachher: vorher.map((a) => ({ ...a, zeigen: ["f", "strahlen", "bildpunkt"] as Zeige[] })),
    titel: ["Auge A", "Auge B"],
    einheit: "",
    daten: {
      L1: paar[0].L,
      fe1: paar[0].fe,
      fb1: brillenBrennweite(paar[0].fe, paar[0].L),
      lage1: paar[0].lage,
      L2: paar[1].L,
      fe2: paar[1].fe,
      fb2: brillenBrennweite(paar[1].fe, paar[1].L),
      lage2: paar[1].lage,
    },
    fall: paar.map((c) => c.lage).join(","),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Nah: die Brennweite der Augenlinse für einen nahen Pfeil einstellen

const NAH_Y = 1.2;
const augeScharf = (L: number, fe: number, g: number): boolean =>
  augenBild({ L, fe, g, brille: 0, quelleY: NAH_Y }).scharf;
interface NahFall {
  L: number;
  g: number;
  fe: number;
}
const NAH = einmal(() => {
  const liste: NahFall[] = [];
  for (const L of [4, 4.5, 5, 5.5, 6, 6.5, 7])
    for (const g of GS.filter((x) => x >= 3)) {
      const scharf = halbe(9).filter((fe) => fe >= 1.5 && augeScharf(L, fe, g));
      if (scharf.length !== 1 || scharf[0] === L) continue;
      liste.push({ L, g, fe: scharf[0] as number });
    }
  return reihum(liste, (c) => c.fe, 101);
});

function nah(seed: number): Task {
  const { L, g, fe } = nimm(NAH(), seed);
  const a: Anzeige = {
    art: "auge",
    g,
    f: L,
    L,
    quelleY: NAH_Y,
    zeigen: ["f"],
    hilfe: ["parallel", "mitte"],
    stellbar: ["fe"],
    erst: true,
  };
  return {
    art: "nah",
    eingabe: "regler",
    optionen: [],
    teile: [],
    richtig: fe,
    vorher: [a],
    nachher: [{ ...ohneHilfe(a), zeigen: ["f", "strahlen", "bildpunkt"] }],
    titel: [],
    einheit: "Kästchen",
    daten: { L, g, fe, genau: scharfeBrennweite(g, L) },
    fall: "nah",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Bildhöhe: Wie hoch ist das Bild? Konstruktion mit Parallel- und Mittelpunktstrahl, B : G = b : g

interface HoeheFall extends Lage {
  B: number;
  optionen: number[];
}
/** Die Fehlvorstellungen: so groß wie der Gegenstand, Bild im Brennpunkt, Weiten vertauscht; dazu Bild bei 2F, Weiten ab F. */
function hoeheFehler(G: number, g: number, f: number, b: number): { wert: number; benannt: boolean }[] {
  const B = (G * b) / g;
  return [
    { wert: G, benannt: true },
    { wert: auf05((G * f) / g), benannt: true },
    { wert: auf05((G * g) / b), benannt: true },
    { wert: auf05((2 * G * f) / g), benannt: false },
    { wert: auf05((B * b) / g), benannt: false },
  ].filter((x) => x.wert >= 0.5 && x.wert <= 7);
}
const HOEHE = einmal(() => {
  const liste: HoeheFall[] = [];
  const schon = new Set<string>();
  for (const f of [1, ...FS])
    for (const g of GS)
      for (const G of [1, 1.5, 2, 2.5, 3]) {
        if (g <= 1.2 * f || g === 2 * f) continue;
        const b = bildweiteVon(f, g);
        const B = (G * b) / g;
        if (b > 9 || B > 3.5 || B < 0.5 || !nah0(B * 2, Math.round(B * 2))) continue;
        const pool = hoeheFehler(G, g, f, b);
        for (let i = 0; i < pool.length; i++)
          for (let j = i + 1; j < pool.length; j++)
            for (let k = j + 1; k < pool.length; k++) {
              const drei = [pool[i], pool[j], pool[k]] as { wert: number; benannt: boolean }[];
              // mindestens zwei der drei benannten Fehler, alle Höhen mindestens ein halbes Kästchen auseinander
              if (drei.filter((x) => x.benannt).length < 2) continue;
              const werte = [B, ...drei.map((x) => x.wert)];
              if (werte.some((x, m) => werte.some((y, n) => m < n && Math.abs(x - y) < 0.5))) continue;
              const optionen = werte.sort((x, y) => x - y);
              const schl = `${f}/${g}/${G}/${optionen.join("/")}`;
              if (schon.has(schl)) continue;
              schon.add(schl);
              liste.push({ f, g, G, b, B, optionen });
            }
      }
  // die richtige Höhe gleich oft an jeder Stelle der (nach Größe geordneten) Optionen
  return reihum(liste, (c) => c.optionen.indexOf(c.B), 111);
});

function bildhoehe(seed: number): Task {
  const { f, g, G, b, B, optionen } = nimm(HOEHE(), seed);
  const a: Anzeige = { art: "linse", g, f, G, zeigen: ["hoehe"], hilfe: ["parallel", "mitte"], erst: true };
  return {
    art: "bildhoehe",
    eingabe: "wahl",
    optionen: optionen.map((h) => ({ wert: String(h), text: `${zahl(h)} Kästchen` })),
    teile: [],
    richtig: String(B),
    vorher: [a],
    nachher: [{ ...ohneHilfe(a), zeigen: ["hoehe", "konstruktion"] }],
    titel: [],
    einheit: "",
    daten: { g, f, G, b, B },
    fall: g > 2 * f ? "kleiner" : "groesser",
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
    case "bildhoehe":
      return bildhoehe(seed);
    default:
      return schirm(seed);
  }
}

const teileVon = (a: Answer | undefined): string[] => (typeof a === "string" ? a.split(",") : []);

/**
 * Die Zeichnungen, wie sie gerade zu sehen sind: vor „Prüfen“ mit dem gestellten Regler, danach mit der Antwort der
 * Lernenden. Strahlen und Bild erscheinen nur nach einer richtigen Antwort; nach einer falschen bleibt die Zeichnung, wie
 * sie war (mit den Hilfen), damit der zweite Versuch noch etwas zu denken lässt.
 */
export function anzeigen(task: Task, answer: Answer | undefined, geprueft: boolean): Anzeige[] {
  const nach = geprueft && answer !== undefined && check(task, answer);
  const boxen = nach ? task.nachher : task.vorher;
  return boxen.map((a, i) => {
    if (task.art === "schirm" && typeof answer === "number") return { ...a, schirm: answer };
    if (task.art === "nah" && typeof answer === "number") return { ...a, f: answer };
    if (task.art === "brille" && nach)
      return { ...a, brille: brilleZu(Number(task.daten[`fb${i + 1}`]), teileVon(answer)[i]) };
    return a;
  });
}

/** Ob die Antwort richtig ist. Zahlen: nach der Schärfe des Bildes. */
export function check(task: Task, answer: Answer): boolean {
  if (typeof task.richtig === "string") return typeof answer === "string" && answer === task.richtig;
  if (typeof answer !== "number" || !Number.isFinite(answer)) return false;
  // dieselbe Rechnung wie die Anzeige: richtig ist, was auf dem Schirm oder der Netzhaut scharf wird
  const d = task.daten;
  if (task.art === "schirm") return scharfBei(Number(d["g"]), Number(d["f"]), Number(d["G"]), answer);
  return augeScharf(Number(d["L"]), answer, Number(d["g"]));
}

export const solution = (task: Task): Answer => task.richtig;

export function wrong(task: Task): Answer {
  if (typeof task.richtig === "number") return task.richtig > 5 ? task.richtig - 2 : task.richtig + 2;
  if (task.eingabe === "teile") {
    const r = teileVon(task.richtig);
    const erster = task.teile[0]?.optionen.find((o) => o.wert !== r[0])?.wert ?? "x";
    return [erster, ...r.slice(1)].join(",");
  }
  return (task.optionen.map((o) => o.wert).find((w) => w !== task.richtig) ?? "x") as Answer;
}

// ---------------------------------------------------------------------------------------------------------------
// Naive Löser: Antworten nach Alltagsregeln, ohne die Seite

/**
 * Alle naiven Löser einer Aufgabe. Der erste ist die Alltagsregel von `naiv`; die anderen sind weitere Abkürzungen ohne
 * den Gedanken der Seite. Jeder liegt einzeln meist falsch.
 */
export function naivAlle(task: Task): Answer[] {
  const d = task.daten;
  const n = (k: string) => Number(d[k]);
  switch (task.art) {
    case "schirm":
      // so weit hinten wie vorn; Schirm im Brennpunkt; Schirm bei 2F
      return [n("g"), n("f"), 2 * n("f")];
    case "bild":
      // Lupe: größer und richtig herum; Fotoapparat: immer kleiner und verkehrt; Spiegel: gleich groß, richtig herum
      return ["gr-auf", "kl-kopf", "gl-auf"];
    case "strahl": {
      // Lupe: nur der Parallelstrahl knickt zum F, jeder andere geht gerade weiter; alles geht gerade weiter
      const e = String(d["einfall"]).split(",");
      return [e.map((x) => (x === "parallel" ? "brennpunkt" : "gerade")).join(","), "gerade,gerade"];
    }
    case "abdecken": {
      const dl = d["deckLinse"] as Deck;
      const dg = d["deckGegenstand"] as Deck;
      const ort = deckAlltag(dl, dg);
      // halbe Linse, halbes Bild, gleich hell; nichts ändert sich; dunkler, aber ohne Umkehr des Bildes
      return [ort, "hell", dl === "keine" ? ort : dg === "keine" ? "dunkel" : `${dg}-dunkel`];
    }
    case "naeher":
      // Beamer-Erfahrung: näher heran heißt Schirm weiter weg, weiter weg heißt Schirm näher
      return [d["rueckt"] === "ran" ? "hinter" : "zw", "zweif"];
    case "bildpunkt":
      // das Auge sieht immer scharf; jedes Auge sieht unscharf, weil der Bildpunkt davor liegt
      return ["auf,auf", "vor,vor"];
    case "brille":
      // jede Brille ist eine Sammellinse (Lupe); Brillen vertauscht
      return [
        "sammel,sammel",
        [d["lage1"], d["lage2"]].map((l) => (l === "vor" ? "sammel" : l === "hinter" ? "zerstreu" : "keine")).join(","),
      ];
    case "nah":
      // die Augenlinse bleibt wie für die Ferne; die Brennweite so groß wie der Abstand des Pfeils
      return [n("L"), n("g")];
    default: {
      // so groß wie der Gegenstand; Bild im Brennpunkt; Weiten vertauscht; die größte Höhe
      const G = n("G");
      const g = n("g");
      const f = n("f");
      const b = n("b");
      return [
        String(G),
        String(auf05((G * f) / g)),
        String(auf05((G * g) / b)),
        task.optionen[task.optionen.length - 1]?.wert ?? "",
      ];
    }
  }
}

/** Die Antwort, die ein Mensch nach der wichtigsten Alltagsregel gibt, ohne die Seite. */
export const naiv = (task: Task): Answer => naivAlle(task)[0] as Answer;

/** Die Lage des Bildpunkts nach der Rechnung der Anzeige (für Tests: dieselbe Rechnung wie die Anzeige). */
export const lageDerAnzeige = (a: Anzeige, brille = 0): "vor" | "auf" | "hinter" =>
  augenBild({
    L: a.L ?? 6,
    fe: a.f,
    g: a.g <= 0 ? Infinity : a.g,
    brille,
    quelleY: a.quelleY ?? 0,
  }).lage;

// ---------------------------------------------------------------------------------------------------------------
// Rückmeldung: nennt den Fehler und den Gedanken der Seite, nie das Ergebnis

const STRAHL_ART: Record<Hilfsstrahl, string> = {
  parallel: "Er kommt parallel zur Achse. Lies im Abschnitt „Das Bild konstruieren“ nach, wohin so ein Strahl läuft.",
  mitte:
    "Er trifft die Linse genau in der Mitte. Lies im Abschnitt „Das Bild konstruieren“ nach, was dort mit ihm geschieht.",
  brenn:
    "Er geht vor der Linse durch den linken Brennpunkt F. Lies im Abschnitt „Das Bild konstruieren“ nach, wohin so ein Strahl läuft.",
};

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const d = task.daten;
  switch (task.art) {
    case "schirm":
      if (typeof answer === "number" && Math.abs(answer - Number(d["f"])) <= 0.25)
        return "In den Brennpunkt laufen nur Strahlen, die parallel zur Achse kommen. Dieser Gegenstand ist nicht weit weg. Suche, wo sich Parallel- und Mittelpunktstrahl hinter der Linse kreuzen.";
      if (typeof answer === "number" && Math.abs(answer - Number(d["g"])) <= 0.25)
        return "So weit hinten wie der Gegenstand vorn liegt das Bild nur, wenn der Gegenstand auf 2F steht. Setze den Parallelstrahl hinter der Linse fort und suche, wo er den Mittelpunktstrahl kreuzt.";
      return "Prüfe, ob sich Parallel- und Mittelpunktstrahl hinter der Linse wirklich an dieser Stelle kreuzen. Setze dazu den Parallelstrahl hinter der Linse fort: durch welchen Punkt der Achse läuft er?";
    case "bild":
      if (typeof answer === "string" && answer.endsWith("-auf"))
        return "Setze den Parallel- und den Mittelpunktstrahl von der Spitze hinter der Linse fort. Liegt ihr Kreuzungspunkt über oder unter der Achse?";
      return "Prüfe, wo der Gegenstand im Vergleich zu F und zu 2F steht. Die Tabelle „Wo der Gegenstand steht und wie das Bild aussieht“ sagt, wie das Bild dann aussieht.";
    case "strahl": {
      const e = String(d["einfall"]).split(",") as Hilfsstrahl[];
      const a = teileVon(answer);
      const r = teileVon(task.richtig);
      const falsch = [0, 1].filter((i) => a[i] !== r[i]);
      return falsch.map((i) => `Strahl ${i === 0 ? "A" : "B"}: ${STRAHL_ART[e[i] as Hilfsstrahl]}`).join(" ");
    }
    case "abdecken": {
      const a = String(answer);
      const linse = d["deckLinse"] !== "keine";
      const gegenstand = d["deckGegenstand"] !== "keine";
      const teile: string[] = [];
      if (linse && !a.endsWith("dunkel"))
        teile.push(
          "Ein Teil der Linse ist abgedeckt: Von jedem Punkt des Gegenstands kommen weniger Strahlen an. Lies im Abschnitt „Linse abdecken“ nach, was das für das Bild heißt.",
        );
      if (!linse && a.endsWith("dunkel"))
        teile.push("Die Linse ist ganz frei: Durch sie kommt so viel Licht wie vorher.");
      if (!gegenstand && a !== "dunkel" && a !== "hell")
        teile.push(
          "Der Gegenstand ist ganz frei. Jeder Punkt von ihm schickt Strahlen durch den offenen Teil der Linse.",
        );
      if (gegenstand && (a === "dunkel" || a === "hell"))
        teile.push("Ein Teil des Gegenstands ist abgedeckt: Von dort kommt gar kein Licht.");
      if (gegenstand && (a.startsWith("oben") || a.startsWith("unten")))
        teile.push(
          "Prüfe, wo der abgedeckte Teil im Bild liegt: Die Tabelle der Seite sagt, wie das Bild auf dem Schirm steht.",
        );
      return teile.join(" ");
    }
    case "naeher":
      return "Der Schirm wird neu eingestellt. Lies in der Zeichnung ab, wo der Gegenstand jetzt im Vergleich zu F und 2F steht, und suche in der Tabelle „Wo der Gegenstand steht und wie das Bild aussieht“, wo dann der Schirm steht.";
    case "bildpunkt": {
      const a = teileVon(answer);
      const r = teileVon(task.richtig);
      return [0, 1]
        .filter((i) => a[i] !== r[i])
        .map((i) => {
          const fern = Number(d[`g${i + 1}`]) === 0;
          return `Auge ${i === 0 ? "A" : "B"}: ${
            fern
              ? "Ein ferner Gegenstand schickt parallele Strahlen. Wo treffen sich parallele Strahlen hinter der Linse? Vergleiche diese Stelle mit der Netzhaut."
              : "Ein naher Gegenstand schickt auseinanderlaufende Strahlen. Ihr Bildpunkt liegt weiter hinten als der Brennpunkt F. Vergleiche mit der Netzhaut."
          }`;
        })
        .join(" ");
    }
    case "brille": {
      const a = teileVon(answer);
      const r = teileVon(task.richtig);
      return [0, 1]
        .filter((i) => a[i] !== r[i])
        .map(
          (i) =>
            `Auge ${i === 0 ? "A" : "B"}: Prüfe zuerst, wo der Bildpunkt ohne Brille liegt: Parallele Strahlen treffen sich im Brennpunkt F. Muss er nach vorn, nach hinten oder gar nicht rücken? Der Kasten „Merke“ sagt, welche Linse ihn wohin schiebt.`,
        )
        .join(" ");
    }
    case "nah":
      if (typeof answer === "number" && Math.abs(answer - Number(d["L"])) < 0.25)
        return "So ist die Augenlinse für ferne Gegenstände eingestellt. Der Pfeil ist nah: Seine Strahlen laufen auseinander, die Linse muss stärker brechen.";
      return "Das Bild der Spitze muss auf der Netzhaut liegen. Der Mittelpunktstrahl zeigt, wo. Der Parallelstrahl muss dorthin, und sein Weg hinter der Linse schneidet die Achse im Brennpunkt.";
    default: {
      const G = Number(d["G"]);
      const a = Number(answer);
      if (nah0(a, G))
        return "So groß wie der Gegenstand ist das Bild nur, wenn der Gegenstand auf 2F steht. Konstruiere den Bildpunkt mit Parallel- und Mittelpunktstrahl.";
      if (nah0(a, auf05((G * Number(d["f"])) / Number(d["g"]))))
        return "Das Bild liegt nicht im Brennpunkt: Dort treffen sich nur Strahlen, die parallel zur Achse kommen. Suche, wo sich Parallel- und Mittelpunktstrahl kreuzen.";
      if (nah0(a, auf05((G * Number(d["g"])) / Number(d["b"]))))
        return "Du hast die Weiten vertauscht. Das Bild verhält sich zum Gegenstand wie die Bildweite b zur Gegenstandsweite g.";
      return "Konstruiere den Bildpunkt: Setze den Parallelstrahl hinter der Linse durch den rechten F fort, bis er den Mittelpunktstrahl kreuzt. Zähle dort die Kästchen bis zur Achse, oder rechne mit B : G = b : g.";
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Für Tutor, Bildschirmleser und Lesende ohne JavaScript: die Angaben der Zeichnung, ohne die Lösung

const DECK_TEXT: Record<Deck, string> = { keine: "", oben: "obere Hälfte", unten: "untere Hälfte" };
const EINFALL_TEXT: Record<Hilfsstrahl, string> = {
  parallel: "kommt parallel zur Achse",
  mitte: "zielt auf die Mitte der Linse",
  brenn: "geht vor der Linse durch den linken F",
};
const auge = (d: Task["daten"], i: number): string =>
  `Auge ${i === 1 ? "A" : "B"}: Netzhaut ${zahl(Number(d[`L${i}`]))} Kästchen hinter der Linse, F ${zahl(Number(d[`fe${i}`]))} Kästchen hinter der Linse, ${
    Number(d[`g${i}`] ?? 0) > 0
      ? `Pfeil ${zahl(Number(d[`g${i}`]))} Kästchen vor der Linse`
      : "Gegenstand sehr weit weg"
  }.`;

const lang = (task: Task): string => {
  const d = task.daten;
  const n = (k: string) => zahl(Number(d[k]));
  const gf = `Gegenstand ${n("g")} Kästchen vor der Linse, ${n("G")} Kästchen hoch, Brennweite f = ${n("f")} Kästchen`;
  switch (task.art) {
    case "schirm":
      return `${gf}. Der Schirm steht zuerst 1 Kästchen hinter der Linse.`;
    case "bild":
      return `${gf}; F und 2F sind auf beiden Seiten markiert.`;
    case "strahl": {
      const e = String(d["einfall"]).split(",") as Hilfsstrahl[];
      return `${gf}. Strahl A ${EINFALL_TEXT[e[0] as Hilfsstrahl]}, Strahl B ${EINFALL_TEXT[e[1] as Hilfsstrahl]}.`;
    }
    case "abdecken": {
      const teile = [
        d["deckLinse"] !== "keine" ? `von der Linse die ${DECK_TEXT[d["deckLinse"] as Deck]}` : "",
        d["deckGegenstand"] !== "keine" ? `vom Gegenstand die ${DECK_TEXT[d["deckGegenstand"] as Deck]}` : "",
      ].filter(Boolean);
      return `${gf}. Abgedeckt ist ${teile.join(" und ")}. Der Schirm steht dort, wo das Bild scharf ist.`;
    }
    case "naeher":
      return `Gegenstand zuerst ${n("g1")} Kästchen vor der Linse, die gepunktete Stelle ${n("g2")} Kästchen vor der Linse, f = ${n("f")} Kästchen; F und 2F sind markiert.`;
    case "bildpunkt":
    case "brille":
      return `${auge(d, 1)} ${auge(d, 2)}`;
    case "nah":
      return `Netzhaut ${n("L")} Kästchen hinter der Linse, Pfeil ${n("g")} Kästchen vor der Linse. Die Brennweite steht zuerst auf ${n("L")} Kästchen.`;
    default:
      return `${gf}. F ist auf beiden Seiten der Linse markiert.`;
  }
};

export const show = (answer: Answer, task?: Task, _props?: Props, _lang?: string): string => {
  if (typeof answer === "number") return `${zahl(answer, 2)} ${task?.einheit ?? ""}`.trim();
  if (task?.eingabe === "teile")
    return teileVon(answer)
      .map((w, i) => {
        const t = task.teile[i];
        return `${t?.name ?? ""}: ${t?.optionen.find((o) => o.wert === w)?.text ?? w}`;
      })
      .join("; ");
  return task?.optionen.find((o) => o.wert === answer)?.text ?? answer;
};

export function describe(task: Task, props: Props, _lang: string): { task: string; solution: string } {
  const wahl =
    task.eingabe === "wahl"
      ? ` Zur Wahl: ${task.optionen.map((o) => o.text).join("; ")}.`
      : task.eingabe === "teile"
        ? ` Je ${task.teile.map((t) => t.name).join(" und ")} zur Wahl: ${task.teile[0]?.optionen.map((o) => o.text).join("; ")}.`
        : "";
  return { task: `${props.frage} ${lang(task)}${wahl}`, solution: show(task.richtig, task) };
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
    task: "Das Kind stellt den Schirm mit dem Regler „Schirm“ so, dass das Bild scharf wird (Skala in Kästchen).",
    mistake: "Den Schirm so weit hinter die Linse gestellt, wie der Gegenstand davor steht.",
  },
  bild: {
    task: "Das Kind wählt Größe und Lage des Bildes oder „kein Bild“.",
    mistake: "Das Bild ist größer und steht richtig herum (Lupe als Vorbild).",
  },
  strahl: {
    task: "Das Kind wählt für zwei Strahlen A und B von der Spitze, wie sie hinter der Linse weiterlaufen.",
    mistake: "Nur der Parallelstrahl knickt (Lupe); jeder andere Strahl geht gerade weiter.",
  },
  abdecken: {
    task: "Das Kind wählt, wie das Bild auf dem Schirm aussieht, wenn Linse, Gegenstand oder beides halb abgedeckt sind.",
    mistake: "Der abgedeckte Teil fehlt im Bild an derselben Stelle, und es wird nicht dunkler.",
  },
  naeher: {
    task: "Das Kind sagt, wo der Schirm steht, wenn der Gegenstand an die gepunktete Stelle rückt: zwischen F und 2F, auf 2F, dahinter oder nirgends.",
    mistake: "Beamer-Erfahrung: näher heran heißt Schirm weiter weg, ohne F und 2F zu prüfen.",
  },
  bildpunkt: {
    task: "Das Kind wählt für zwei Augen, ob der Bildpunkt vor, auf oder hinter der Netzhaut liegt.",
    mistake: "Das Auge sieht immer scharf: der Bildpunkt liegt auf der Netzhaut.",
  },
  brille: {
    task: "Das Kind wählt für zwei Augen die Brille für die Ferne: Sammellinse, Zerstreuungslinse oder keine.",
    mistake: "Jede Brille ist eine Sammellinse (wie die Lupe).",
  },
  nah: {
    task: "Das Kind stellt die Brennweite f der Augenlinse so, dass das Bild des nahen Pfeils auf der Netzhaut liegt.",
    mistake: "Die Augenlinse nicht angepasst: Brennweite so wie für ferne Gegenstände.",
  },
  bildhoehe: {
    task: "Das Kind wählt die Höhe des Bildes in Kästchen; Parallel- und Mittelpunktstrahl helfen beim Konstruieren.",
    mistake: "Das Bild ist so hoch wie der Gegenstand.",
  },
};

export const about = {
  task: Object.values(ABOUT)
    .map((a) => a.task)
    .join(" Oder: "),
  answer:
    "Eine Auswahl (bei zwei Strahlen oder zwei Augen je eine) oder ein Regler mit Knöpfen; danach „Prüfen“. Erst danach läuft das Licht in Echtzeit.",
  correct: "Richtig ist, was die Rechnung für die gezeigte Anordnung ergibt; beim Regler zählt, was scharf wird.",
  mistakes: ARTEN.map((art) => ABOUT[art].mistake),
};

/** Für Tests: die Höhe des Pfeils einer Anzeige. */
export const pfeilHoehe = (a: Anzeige): number => hoeheVon(a);
