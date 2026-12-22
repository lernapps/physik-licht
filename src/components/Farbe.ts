// Rechenkern der Farbbox (Kapitel 5): Licht als Menge der Anteile Rot, Grün und Blau, Filter, Körper und Prisma.
// Anzeige (Farbbox.vue) und Prüfung (FarbAufgabe.ts) rechnen mit diesem Code. Rein und deterministisch, ohne Zufall.
// Das ist ein Modell: echtes Licht hat nicht drei Anteile, sondern ein durchgehendes Band. Für diese Seiten reicht es.
import { minus, plus, v, verfolge } from "./Licht.ts";
import type { Element, V } from "./Licht.ts";

export type Anteil = "R" | "G" | "B";
export const ANTEILE: readonly Anteil[] = ["R", "G", "B"];
/** Licht ist die Zeichenfolge seiner Anteile in der Reihenfolge R, G, B: "RGB" ist weiß, "RG" gelb, "" kein Licht. */
export const WEISS = "RGB";

export const norm = (s: string): string => ANTEILE.filter((a) => s.includes(a)).join("");
export const schnitt = (a: string, b: string): string =>
  norm(
    norm(a)
      .split("")
      .filter((x) => b.includes(x))
      .join(""),
  );
export const vereine = (a: string, b: string): string => norm(a + b);
export const ohne = (a: string, b: string): string =>
  norm(
    norm(a)
      .split("")
      .filter((x) => !b.includes(x))
      .join(""),
  );

export const FARBNAME: Record<string, string> = {
  "": "dunkel",
  R: "rot",
  G: "grün",
  B: "blau",
  RG: "gelb",
  GB: "türkis",
  RB: "magenta",
  RGB: "weiß",
};
export const farbname = (l: string): string => FARBNAME[norm(l)] ?? "?";
/** Der Name in einer Zeile der Anzeige vor „Prüfen“: die Farbe, bei keinem Anteil „nichts“. */
export const zeilenName = (l: string): string => (norm(l) === "" ? "nichts" : farbname(l));
export const ANTEILNAME: Record<Anteil, string> = { R: "Rot", G: "Grün", B: "Blau" };
/** „Rot und Grün“, „Rot, Grün und Blau“, „kein Anteil“. */
export function anteileText(l: string): string {
  const n = norm(l)
    .split("")
    .map((a) => ANTEILNAME[a as Anteil]);
  if (n.length === 0) return "kein Anteil";
  if (n.length === 1) return n[0] as string;
  return `${n.slice(0, -1).join(", ")} und ${n[n.length - 1]}`;
}
/** Der Anteil mit Artikel für Sätze: „der rote Anteil“. */
export const anteilAdj = (a: Anteil): string => `${{ R: "rote", G: "grüne", B: "blaue" }[a]} Anteil`;

/** Alle sieben Lichtarten und die sechs Filter mit ihrem Durchlass, für Auswahlfelder und Aufgaben. */
export const LICHTER = ["RGB", "RG", "GB", "RB", "R", "G", "B"] as const;
export const FILTER = ["R", "G", "B", "RG", "GB", "RB"] as const;
export const KOERPER = ["R", "G", "B", "RG", "GB", "RB", "RGB", ""] as const;

/** Die Auswahlfelder der Farbbox. Der Wert „-“ steht für „aus“ oder „kein Körper“. */
export const LICHT_OPTIONEN = [...LICHTER, ""].map((l) => ({
  wert: l === "" ? "-" : l,
  text: l === "" ? "aus (kein Licht)" : `${farbname(l)} (${anteileText(l)})`,
}));
export const FILTER_OPTIONEN = ["RGB", ...FILTER].map((l) => ({
  wert: l,
  text: l === "RGB" ? "klar (lässt alles durch)" : `${farbname(l)} (lässt ${anteileText(l)} durch)`,
}));
export const KOERPER_OPTIONEN = [
  { wert: "-", text: "kein Körper" },
  ...KOERPER.filter((k) => k !== "").map((k) => ({ wert: k, text: `${farbname(k)} (wirft ${anteileText(k)} zurück)` })),
];

// ---------------------------------------------------------------------------------------------------------------
// Die Kette: Lampe, Filter, Körper, Auge oder Schirm

export interface Stufe {
  art: "filter" | "koerper";
  name: string;
  /** Was die Stufe durchlässt, was sie zurückwirft, was sie selbst sendet. */
  durch: string;
  zurueck: string;
  sendet: string;
  /** Was nach der Stufe weiterläuft. */
  weiter: "durch" | "zurueck";
  /** Die Anzeige nennt alle drei Eigenschaften, auch die leeren (ein Gegenstand ohne Farbe im Namen). */
  voll?: boolean;
}
export interface Schritt {
  stufe: Stufe;
  ein: string;
  durch: string;
  zurueck: string;
  verschluckt: string;
  sendet: string;
  aus: string;
}
export interface Kette {
  lampe: string;
  schritte: Schritt[];
  ende: string;
}

/** Jeder Anteil, der ankommt, wird durchgelassen, zurückgeworfen oder verschluckt (in dieser Reihenfolge der Prüfung). */
export function schritt(ein: string, s: Stufe): Schritt {
  const durch = schnitt(ein, s.durch);
  const zurueck = schnitt(ohne(ein, durch), s.zurueck);
  const verschluckt = ohne(ohne(ein, durch), zurueck);
  const aus = vereine(s.weiter === "durch" ? durch : zurueck, s.sendet);
  return { stufe: s, ein: norm(ein), durch, zurueck, verschluckt, sendet: norm(s.sendet), aus };
}

export function lauf(lampe: string, stufen: readonly Stufe[]): Kette {
  const schritte: Schritt[] = [];
  let licht = norm(lampe);
  for (const s of stufen) {
    const t = schritt(licht, s);
    schritte.push(t);
    licht = t.aus;
  }
  return { lampe: norm(lampe), schritte, ende: licht };
}

export interface KettenSzene {
  lampe: string;
  filter?: string[] | undefined;
  /** Was der Körper zurückwirft; fehlt der Körper, ist der Wert nicht gesetzt. */
  koerper?: string | undefined;
  koerperName?: string | undefined;
  /** Was der Körper durchlässt (Standard: nichts) und was er selbst sendet (Standard: nichts). */
  koerperDurch?: string | undefined;
  sendet?: string | undefined;
  /** Wer am Ende hinsieht: das Auge (sieht das Zurückgeworfene), der weiße Schirm (zeigt das Durchgelassene) oder keiner. */
  sicht?: "auge" | "schirm" | "keins";
}

export function stufenVon(s: KettenSzene): Stufe[] {
  const liste: Stufe[] = (s.filter ?? []).map((f, i, alle) => ({
    art: "filter",
    name: alle.length > 1 ? `Filter ${i + 1}` : "Filter",
    durch: norm(f),
    zurueck: "",
    sendet: "",
    weiter: "durch",
  }));
  if (s.koerper !== undefined) {
    liste.push({
      art: "koerper",
      name: s.koerperName ?? "Körper",
      durch: norm(s.koerperDurch ?? ""),
      zurueck: norm(s.koerper),
      sendet: norm(s.sendet ?? ""),
      weiter: (s.sicht ?? "auge") === "auge" ? "zurueck" : "durch",
      voll: s.sicht === "keins",
    });
  }
  return liste;
}
export const kette = (s: KettenSzene): Kette => lauf(s.lampe, stufenVon(s));

// ---------------------------------------------------------------------------------------------------------------
// Zeilen der Anzeige (Layout in der Rechnung, damit es testbar ist)

export const ZEILE = 17;
export interface Linie {
  text: string;
  licht: string;
  /** Die Linie zeigt ein Ergebnis (was verschluckt wird), das vor „Prüfen“ verdeckt ist. */
  ergebnis?: boolean;
}
export interface Zeile {
  typ: "lampe" | "filter" | "koerper" | "strahl" | "auge" | "schirm";
  y: number;
  h: number;
  titel: string;
  linien: Linie[];
  /** Das Licht, das die Zeile zeigt (Strahl, Auge, Schirm) oder bei einer Stufe das Licht, das sie verlässt. */
  licht: string;
  /** Ordnungszahl im Ablauf: die Zeilen der Folge, die in Echtzeit erscheinen. −1: steht von Anfang an da. */
  anim: number;
  /** Die Zeile zeigt ein Ergebnis, das vor „Prüfen“ verdeckt ist. */
  ergebnis: boolean;
  /** Bei Lampe und Stufen: was vor „Prüfen“ in einer Aufgabe mit Namen statt der Zeilen steht („Farbe: gelb“). */
  name?: Linie;
}

export function zeilen(
  k: Kette,
  sicht: "auge" | "schirm" | "keins",
  verschluckt: boolean,
): { zeilen: Zeile[]; hoehe: number } {
  const liste: Omit<Zeile, "y">[] = [];
  let anim = 0;
  const strahl = (licht: string) =>
    liste.push({
      typ: "strahl",
      h: 34,
      titel: "",
      linien: [{ text: "Licht", licht }],
      licht,
      anim: anim++,
      ergebnis: true,
    });
  liste.push({
    typ: "lampe",
    h: 8 + ZEILE * 2,
    titel: "Lampe",
    name: { text: "Farbe", licht: k.lampe },
    linien: [{ text: "sendet", licht: k.lampe }],
    licht: k.lampe,
    anim: -1,
    ergebnis: false,
  });
  strahl(k.lampe);
  k.schritte.forEach((t) => {
    const s = t.stufe;
    const linien: Linie[] = [];
    // „Farbe“: die Eigenschaft der Stufe (was sie durchlassen oder zurückwerfen kann), nicht was gerade geschieht;
    // was geschieht, zeigen „verschluckt“ und der Strahl danach
    if (s.art === "filter") linien.push({ text: "Farbe", licht: s.durch });
    else {
      linien.push({ text: s.sendet !== "" ? "wirft zurück" : "Farbe", licht: s.zurueck });
      if (s.durch !== "" || s.voll) linien.push({ text: "lässt durch", licht: s.durch });
      if (s.sendet !== "" || s.voll) linien.push({ text: "sendet selbst", licht: s.sendet });
    }
    if (verschluckt) linien.push({ text: "verschluckt", licht: t.verschluckt, ergebnis: true });
    liste.push({
      typ: s.art,
      h: 8 + ZEILE * (1 + linien.length),
      titel: s.name,
      name:
        s.sendet !== ""
          ? { text: "leuchtet selbst", licht: s.sendet }
          : { text: "Farbe", licht: s.art === "filter" ? s.durch : s.zurueck },
      linien,
      licht: t.aus,
      anim: -1,
      ergebnis: false,
    });
    strahl(t.aus);
  });
  if (sicht !== "keins") {
    liste.push({
      typ: sicht,
      h: 8 + ZEILE * 2,
      titel: sicht === "auge" ? "Auge" : "Weißer Schirm",
      linien: [{ text: sicht === "auge" ? "sieht" : "zeigt", licht: k.ende }],
      licht: k.ende,
      anim: anim++,
      ergebnis: true,
    });
  }
  let y = 4;
  const fertig = liste.map((z) => {
    const zeile = { ...z, y };
    y += z.h;
    return zeile;
  });
  return { zeilen: fertig, hoehe: y + 4 };
}

// ---------------------------------------------------------------------------------------------------------------
// Echtzeit: der Strahl läuft in `LAUFZEIT` ms von der Lampe zum Ende. Er wird langsam gezeichnet, damit man ihm folgen kann.

export const LAUFZEIT = 3000;
/** Wie weit der Ablauf nach `ms` Millisekunden ist, von 0 bis 1. Die Uhr kommt von außen (performance.now()). */
export const fortschrittBei = (ms: number): number => Math.max(0, Math.min(1, ms / LAUFZEIT));
/** Wie weit die Zeile mit der Ordnungszahl `k` von `n` Zeilen im Ablauf ist, von 0 bis 1. */
export const zeilenBruch = (p: number, k: number, n: number): number => Math.max(0, Math.min(1, p * n - k));

// ---------------------------------------------------------------------------------------------------------------
// Das Prisma: Brechzahl je Anteil, nur für Anzeige und Prüfung. Die Unterschiede sind stark vergrößert, sonst lägen die
// drei Flecken auf einem Handy übereinander (echtes Glas: etwa 1,51 / 1,52 / 1,53).

export const BRECHZAHL: Record<Anteil, number> = { R: 1.44, G: 1.52, B: 1.6 };
export const LAMPE_X = -30;
/** Die Länge der Schenkel des gleichschenkligen Prismas und sein Winkel an der Spitze in Grad. */
export const PRISMA_SEITE = 14;
export const PRISMA_WINKEL = 50;
export const FILTER_X = 22;
export const SCHIRM_X = 34;
export const LAMPE_Y = 14;
export type Spitze = "oben" | "unten";
export type Stelle = "oben" | "Mitte" | "unten";

export interface PrismaSzene {
  spitze: Spitze;
  lampeY: number;
  prisma: V[];
  /** Die Strahlen der drei Anteile von der Lampe bis zum Schirm, mit dem Treffpunkt auf dem Schirm. */
  wege: Record<Anteil, V[]>;
  treffer: Record<Anteil, V>;
  /** Wo die Anteile auf dem Schirm liegen, von oben gesehen. */
  stelle: Record<Anteil, Stelle>;
  /** Auf welchem Anteil die drei Stellen liegen, oben, Mitte, unten. */
  anteilAn: Record<Stelle, Anteil>;
}

/** Eine Anordnung mit Spitze oben: der Strahl wird zur Basis hin, also nach unten abgelenkt; bei Spitze unten gespiegelt. */
export function prismaSzene(spitze: Spitze): PrismaSzene {
  const halb = PRISMA_SEITE * Math.sin((PRISMA_WINKEL / 2) * (Math.PI / 180));
  const hoehe = PRISMA_SEITE * Math.cos((PRISMA_WINKEL / 2) * (Math.PI / 180));
  // der Strahl trifft die linke Fläche in halber Höhe
  const cy = LAMPE_Y - hoehe / 2;
  const A = v(-halb, cy);
  const B = v(halb, cy);
  const C = v(0, cy + hoehe);
  const kanten: Element[] = (
    [
      [A, B],
      [B, C],
      [C, A],
    ] as const
  ).map(([a, b]) => ({ art: "grenze", a, b, links: 0, rechts: 1 }));
  const spiegel = (p: V): V => (spitze === "oben" ? p : v(p.x, -p.y));
  const wege = {} as Record<Anteil, V[]>;
  const treffer = {} as Record<Anteil, V>;
  for (const a of ANTEILE) {
    const elemente: Element[] = [
      ...kanten.map((e) => ({ ...e, links: BRECHZAHL[a] }) as Element),
      { art: "schirm", a: v(SCHIRM_X, -40), b: v(SCHIRM_X, 40) },
    ];
    const w = verfolge(v(LAMPE_X, LAMPE_Y), v(1, 0), elemente, 60);
    wege[a] = w.punkte.map(spiegel);
    treffer[a] = spiegel(w.punkte[w.punkte.length - 1] as V);
  }
  const rang = [...ANTEILE].sort((x, y) => treffer[y].y - treffer[x].y);
  const stellen: Stelle[] = ["oben", "Mitte", "unten"];
  const stelle = {} as Record<Anteil, Stelle>;
  const anteilAn = {} as Record<Stelle, Anteil>;
  rang.forEach((a, i) => {
    stelle[a] = stellen[i] as Stelle;
    anteilAn[stellen[i] as Stelle] = a;
  });
  return {
    spitze,
    lampeY: spitze === "oben" ? LAMPE_Y : -LAMPE_Y,
    prisma: [A, B, C].map(spiegel),
    wege,
    treffer,
    stelle,
    anteilAn,
  };
}

/** Der Weg bis zur Wand bei x (der Filter hält Anteile auf), als Linienzug. */
export function kuerzeBeiX(punkte: readonly V[], x: number): V[] {
  const aus: V[] = [];
  for (let i = 0; i < punkte.length; i++) {
    const p = punkte[i] as V;
    if (p.x <= x) {
      aus.push(p);
      continue;
    }
    const q = punkte[i - 1] as V;
    const t = (x - q.x) / (p.x - q.x);
    aus.push(plus(q, v((p.x - q.x) * t, (p.y - q.y) * t)));
    break;
  }
  return aus;
}

/** Der Anfang eines Linienzugs bis zum Bruchteil `bruch` seiner Länge. */
export function teilweg(punkte: readonly V[], bruch: number): V[] {
  const laengen = punkte.slice(1).map((p, i) => Math.hypot(p.x - (punkte[i] as V).x, p.y - (punkte[i] as V).y));
  let rest = laengen.reduce((a, b) => a + b, 0) * Math.max(0, Math.min(1, bruch));
  const aus: V[] = [punkte[0] as V];
  for (let i = 0; i < laengen.length; i++) {
    const l = laengen[i] as number;
    const q = punkte[i] as V;
    const p = punkte[i + 1] as V;
    if (rest >= l - 1e-9) {
      aus.push(p);
      rest -= l;
      if (rest <= 1e-9) break;
    } else {
      const d = minus(p, q);
      aus.push(plus(q, v((d.x * rest) / (l || 1), (d.y * rest) / (l || 1))));
      break;
    }
  }
  return aus;
}

/**
 * Was am Schirm ankommt: Der Anteil kommt an, wenn die Lampe ihn sendet und der Filter ihn durchlässt (ohne Filter: alle).
 * Mit einer Karte am Schirm sind nur die Anteile hell, die die Karte zurückwirft.
 */
export function amSchirm(
  lampe: string,
  filter: string | undefined,
  karte: string | undefined,
): { an: string; hell: string } {
  const an = filter === undefined ? norm(lampe) : schnitt(lampe, filter);
  return { an, hell: karte === undefined ? an : schnitt(an, karte) };
}

/** Was die Prisma-Anzeige zeichnet: die Wege bis zum Filter oder Schirm, die Flecken auf dem Schirm und die Lage von Filter und Schirm. */
export interface PrismaAnsicht {
  strahlen: { a: Anteil; punkte: V[] }[];
  /** Je Anteil: hell (gefüllter Fleck), dunkel (leerer Fleck) oder `undefined` (nur eine Marke: noch verdeckt). */
  hell: Record<Anteil, boolean | undefined>;
  text: Record<Anteil, string>;
  plateMitte: number;
  schirmOben: number;
  schirmUnten: number;
}

export function prismaAnsicht(
  sz: PrismaSzene,
  lampe: string,
  filter: string | undefined,
  karte: string | undefined,
  verdeckt: boolean,
  /** Vor „Prüfen“ sind auch die Flecken auf Schirm oder Karte verdeckt (die Aufgabe nennt nur die Namen). */
  namen = false,
): PrismaAnsicht {
  const am = amSchirm(lampe, filter, karte);
  const strahlen = ANTEILE.filter((a) => lampe.includes(a)).map((a) => {
    const voll = sz.wege[a];
    const bis = filter === undefined ? voll : kuerzeBeiX(voll, FILTER_X);
    const geht = filter === undefined || filter.includes(a);
    return { a, punkte: verdeckt || !geht ? bis : voll };
  });
  const hell = {} as PrismaAnsicht["hell"];
  const text = {} as PrismaAnsicht["text"];
  for (const a of ANTEILE) {
    hell[a] = verdeckt && (filter !== undefined || namen) ? undefined : am.hell.includes(a);
    const zustand = hell[a] === undefined ? "" : hell[a] ? (karte === undefined ? "" : "hell") : "dunkel";
    text[a] = [verdeckt ? "" : a, zustand].filter(Boolean).join(" ");
  }
  const ys = ANTEILE.map((a) => kuerzeBeiX(sz.wege[a], FILTER_X).at(-1)?.y ?? 0);
  const ts = ANTEILE.map((a) => sz.treffer[a].y);
  return {
    strahlen,
    hell,
    text,
    plateMitte: (Math.min(...ys) + Math.max(...ys)) / 2,
    schirmOben: Math.max(...ts) + 4,
    schirmUnten: Math.min(...ts) - 4,
  };
}

/** Der Text der Anzeige für Bildschirmleser. */
export function beschreibeBox(
  art: "kette" | "prisma",
  name: string,
  lampe: string,
  spitze: Spitze,
  ende: { sicht: "auge" | "schirm" | "keins"; licht: string } | undefined,
  /** Vor „Prüfen“ in einer Aufgabe mit Namen: nur die Farbe der Lampe, nicht ihre Anteile. */
  nurNamen = false,
): string {
  const s = [name];
  if (art === "kette") {
    s.push(
      nurNamen
        ? `Die Lampe leuchtet ${zeilenName(lampe)}.`
        : `Die Lampe sendet ${lampe === "" ? "kein Licht" : `${anteileText(lampe)} (${farbname(lampe)})`}.`,
    );
    if (ende) {
      const wer = ende.sicht === "auge" ? "sieht das Auge" : ende.sicht === "schirm" ? "zeigt der Schirm" : "kommt an";
      s.push(`Am Ende ${wer}: ${farbname(ende.licht)}.`);
    }
  } else {
    s.push(`Das Prisma steht mit der Spitze nach ${spitze}. Die drei Strahlen treffen den Schirm in drei Flecken.`);
  }
  return s.join(" ");
}

/** Der Satz unter der Zeichnung, der die Zeichen erklärt. */
export const legende = (
  art: "kette" | "prisma",
  mitKarte: boolean,
  mitFilter = false,
  verdeckt = false,
  namen = false,
): string => {
  const felder =
    "Die Felder R, G und B stehen für Rot, Grün und Blau. Ein gefülltes Feld heißt: Der Anteil ist da. Die Muster in den Feldern helfen nur, die drei auseinanderzuhalten.";
  if (art === "kette")
    return verdeckt && namen
      ? `Vor „Prüfen“ stehen nur die Farben da. Danach zeigen Felder die Anteile. ${felder}`
      : `${felder} „?“: Das zeigt sich erst, wenn das Licht läuft.`;
  const strahlen = verdeckt
    ? "Die Namen R, G und B stehen erst nach „Prüfen“ an den Strahlen."
    : "Am Ende jedes Strahls steht sein Name: R (Rot), G (Grün) oder B (Blau).";
  const kreis = ` Der Kreis links ist die Lampe. Am Schirm heißt ein gefüllter Kreis: ${mitKarte ? "Der Fleck auf der Karte ist hell" : "Licht kommt an"}, ein leerer Kreis: ${mitKarte ? "Der Fleck bleibt dunkel." : "Hier kommt kein Licht an."}`;
  const filter =
    mitFilter && !(verdeckt && namen) ? " Am Filter zeigt ein gefülltes Feld: Dieser Anteil geht durch." : "";
  return `${strahlen} Gepunktet: der Weg ohne Prisma.${kreis}${filter}`;
};

/**
 * Was aus dem Malkasten folgt, wenn man Filterfarben wie Malfarben mischt: Gelb und Blau ergeben Grün.
 * Bei Licht ist das falsch (gelb lässt Rot und Grün durch, blau nur Blau: nichts kommt an). Dient als falsche Option.
 */
export const malkastenGruen = (filter: readonly string[]): boolean =>
  filter.some((f) => norm(f) === "RG") && filter.some((f) => norm(f) === "B");
