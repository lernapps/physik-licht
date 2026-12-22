// Rechnung der Linsenbox: Sammellinse mit Gegenstand und Schirm, Auge mit Netzhaut und Brille. Anzeige (Linsenbox.vue) und
// Prüfung (LinsenAufgabe.ts) rechnen mit diesem Code, rein und deterministisch. Längen in Kästchen, y zeigt nach oben,
// die Linse steht bei x = 0, das Licht kommt von links. Die Strahlen kommen aus `verfolge` in Licht.ts; die Formel
// 1/f = 1/g + 1/b steht nur für die Bildweite in `bildweite` (Licht.ts).
import { bildweite, kreuz, laenge, minus, plus, mal, v, verfolge } from "./Licht.ts";
import type { Element, V, Weg } from "./Licht.ts";

export type Deck = "keine" | "oben" | "unten";
/** Was die Linsenbox zeigt und was Lernende stellen dürfen (Props von Linsenbox.vue). */
export type Zeige = "zweif" | "bild" | "strahlen" | "f" | "bildpunkt" | "konstruktion" | "hoehe";
export type Stell = "g" | "f" | "schirm" | "deck" | "deckG" | "fe" | "gAuge" | "brille";

/** Halbe Höhe der Sammellinse und Höhe des Gegenstandpfeils in Kästchen. */
export const HALB = 3.5;
export const GEGENSTAND = 1.5;
/** So schnell läuft das Licht in der Anzeige: Kästchen je Sekunde (Zeitlupe, in Echtzeit gezeigt). */
export const LICHT_TEMPO = 4;
/** Ränder der Anzeige in Kästchen von der Linse aus. */
export const X_LINKS = -12.5;
export const X_RECHTS = 9.5;
/** Bis zu diesem Unschärferadius (Kästchen) gilt das Bild als scharf: was das Auge nicht mehr von scharf unterscheidet. */
export const SCHARF = 0.2;

// ---------------------------------------------------------------------------------------------------------------
// Echtzeit: wie weit das Licht nach `ms` Millisekunden gekommen ist

/** Der Weg, den die Lichtfront nach `ms` Millisekunden zurückgelegt hat, höchstens `gesamt`. Unendlich: alles. */
export function lageBei(ms: number, gesamt: number): { weg: number; fertig: boolean } {
  const weg = (ms / 1000) * LICHT_TEMPO;
  return { weg: Math.min(gesamt, weg), fertig: weg >= gesamt };
}

export const bahnLaenge = (punkte: readonly V[]): number =>
  punkte.slice(1).reduce((s, p, i) => s + laenge(minus(p, punkte[i] as V)), 0);

/** Der Linienzug bis zum Weg `weg` (Länge entlang der Linie). */
export function kuerze(punkte: readonly V[], weg: number): V[] {
  const aus: V[] = punkte.slice(0, 1);
  let rest = weg;
  for (let i = 1; i < punkte.length; i++) {
    const a = punkte[i - 1] as V;
    const b = punkte[i] as V;
    const l = laenge(minus(b, a));
    if (l >= rest) {
      aus.push(plus(a, mal(minus(b, a), l === 0 ? 0 : rest / l)));
      return aus;
    }
    aus.push(b);
    rest -= l;
  }
  return aus;
}

/** Der Linienzug, am rechten Rand `xmax` abgeschnitten. */
export function schneideAb(punkte: readonly V[], xmax: number): V[] {
  const aus: V[] = punkte.slice(0, 1);
  for (let i = 1; i < punkte.length; i++) {
    const a = punkte[i - 1] as V;
    const b = punkte[i] as V;
    if (b.x <= xmax) {
      aus.push(b);
      continue;
    }
    if (a.x < xmax) aus.push(plus(a, mal(minus(b, a), (xmax - a.x) / (b.x - a.x))));
    return aus;
  }
  return aus;
}

/** Der Strahl als Linienzug in der Anzeige: bis zum rechten Rand abgeschnitten. */
export const linie = (w: Weg, xmax = X_RECHTS): V[] => schneideAb(w.punkte, xmax);

// ---------------------------------------------------------------------------------------------------------------
// Sammellinse

export interface LinsenAnordnung {
  /** Gegenstandsweite und Brennweite in Kästchen. */
  g: number;
  f: number;
  /** Ort des Schirms rechts von der Linse; `null`: kein Schirm. */
  s: number | null;
  /** Welche Hälfte der Linse abgedeckt ist, welche Hälfte des Pfeils. */
  deckLinse: Deck;
  deckGegenstand: Deck;
  /** Höhe des Gegenstandspfeils in Kästchen (ohne Angabe: GEGENSTAND). */
  G?: number;
}

/** Die Höhe des Pfeils einer Anordnung. */
export const hoeheVon = (a: { G?: number | undefined }): number => a.G ?? GEGENSTAND;

export interface Abbildung {
  /** Ob ein reelles Bild entsteht (g > f). */
  real: boolean;
  /** Bildweite in Kästchen (bei g ≤ f nicht auf einem Schirm). */
  b: number;
  /** Bildgröße geteilt durch Gegenstandsgröße. */
  massstab: number;
}

export function abbildung(g: number, f: number): Abbildung {
  const real = g > f + 1e-9;
  const b = bildweite(g, f);
  return { real, b, massstab: Math.abs(b) / g };
}

/** Die Elemente der Linsenbank: die Linse, die abgedeckte Hälfte als Wand, auf Wunsch der Schirm. */
export function linsenElemente(a: LinsenAnordnung, schirm: boolean, mitDeck = true): Element[] {
  const e: Element[] = [{ art: "linse", mitte: v(0, 0), achse: v(1, 0), halb: HALB, f: a.f }];
  if (mitDeck && a.deckLinse === "oben") e.push({ art: "wand", a: v(-0.06, 0), b: v(-0.06, HALB) });
  if (mitDeck && a.deckLinse === "unten") e.push({ art: "wand", a: v(-0.06, -HALB), b: v(-0.06, 0) });
  if (schirm && a.s !== null) e.push({ art: "schirm", a: v(a.s, -60), b: v(a.s, 60) });
  return e;
}

export type Hilfsstrahl = "parallel" | "mitte" | "brenn";

/** Der Weg eines Hilfsstrahls von der Pfeilspitze: Parallelstrahl, Mittelpunktstrahl, Brennpunktstrahl. */
export function hilfsstrahl(a: LinsenAnordnung, welcher: Hilfsstrahl): Weg {
  const h = hoeheVon(a);
  const spitze = v(-a.g, h);
  const richtungen: Record<Hilfsstrahl, V> = {
    parallel: v(1, 0),
    mitte: v(a.g, -h),
    // durch den linken Brennpunkt: zu ihm hin (g > f) oder von ihm weg (g < f)
    brenn: a.g > a.f ? v(a.g - a.f, -h) : v(a.f - a.g, h),
  };
  return verfolge(spitze, richtungen[welcher], linsenElemente(a, false), 30);
}

/** Der Weg eines Strahls vom Punkt (−g, y) durch den Linsenpunkt (0, yLinse) bis zum Schirm (ohne Deckel). */
function randStrahl(a: LinsenAnordnung, y: number, yLinse: number): number | null {
  const ziel = Math.max(-HALB + 1e-6, Math.min(HALB - 1e-6, yLinse));
  const w = verfolge(v(-a.g, y), v(a.g, ziel - y), linsenElemente(a, true, false), 30);
  return w.ende === "schirm" ? (w.punkte[w.punkte.length - 1] as V).y : null;
}

/** Die Öffnung der Linse: von `lo` bis `hi` in Kästchen über der Achse. */
export const oeffnung = (a: LinsenAnordnung): { lo: number; hi: number } => ({
  lo: a.deckLinse === "unten" ? 0 : -HALB,
  hi: a.deckLinse === "oben" ? 0 : HALB,
});

/** Wie hell das Bild ist: der offene Teil der Linse als Anteil (1: ganze Linse). */
export const helligkeitLinse = (a: LinsenAnordnung): number => {
  const o = oeffnung(a);
  return (o.hi - o.lo) / (2 * HALB);
};

/** Der sichtbare Teil des Pfeils von y0 bis y1 (Höhe über der Achse). */
export const sichtbarerPfeil = (a: LinsenAnordnung): [number, number] => {
  const h = hoeheVon(a);
  return a.deckGegenstand === "oben" ? [0, h / 2] : a.deckGegenstand === "unten" ? [h / 2, h] : [0, h];
};

/** Wo das Bild der Pfeilspitze liegt (nur für g > f): Bildweite und Höhe (unter der Achse negativ). */
export function bildSpitze(a: LinsenAnordnung): V {
  const b = abbildung(a.g, a.f).b;
  return v(b, (-hoeheVon(a) * b) / a.g);
}

export interface SchirmBild {
  /** Die Höhen des scharfen Bildes für Anfang und Ende des sichtbaren Pfeils (Mittelpunktstrahl), y nach oben. */
  kern: [number, number];
  /** Der Unschärferadius des Bildpunkts in Kästchen: so weit läuft das Licht eines Punkts auseinander. */
  r: number;
  scharf: boolean;
  /** Die Höhen, zwischen denen auf dem Schirm Licht liegt. */
  unten: number;
  oben: number;
  hell: number;
}

/** Was auf dem Schirm liegt, mit Schirm bei `a.s`. Ohne Schirm: `null`. */
export function schirmBild(a: LinsenAnordnung): SchirmBild | null {
  if (a.s === null) return null;
  const [y0, y1] = sichtbarerPfeil(a);
  const o = oeffnung(a);
  const hoehen: number[] = [];
  let halbe = 0;
  for (const y of [y0, y1]) {
    const hi = randStrahl(a, y, o.hi);
    const lo = randStrahl(a, y, o.lo);
    if (hi === null || lo === null) continue;
    hoehen.push(hi, lo);
    halbe = Math.max(halbe, Math.abs(hi - lo) / 2);
  }
  const kern = (y: number) => (-y * a.s!) / a.g;
  return {
    kern: [kern(y0), kern(y1)],
    r: halbe,
    scharf: halbe < SCHARF,
    unten: Math.min(...hoehen, kern(y0), kern(y1)),
    oben: Math.max(...hoehen, kern(y0), kern(y1)),
    hell: helligkeitLinse(a),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Auge

export const BRILLE_X = -1.5;
export const AUGE_HALB = 2;
export const BRILLE_HALB = 3.2;
export const FERN_X = -13;
/** Die halbe Breite des Lichtbündels an der Linse. */
export const BUENDEL = 1.4;

export interface AugenAnordnung {
  /** Länge des Auges: Abstand Linse – Netzhaut. */
  L: number;
  /** Brennweite der Augenlinse. */
  fe: number;
  /** Gegenstandsweite; `Infinity`: sehr weit weg (parallele Strahlen). */
  g: number;
  /** Brennweite der Brille (negativ: Zerstreuungslinse); 0: keine Brille. */
  brille: number;
  /** Höhe des Gegenstandspunkts über der Achse (0: auf der Achse; nur bei endlichem g). */
  quelleY: number;
}

export function augenElemente(a: AugenAnordnung, netzhaut: boolean): Element[] {
  const e: Element[] = [{ art: "linse", mitte: v(0, 0), achse: v(1, 0), halb: AUGE_HALB, f: a.fe }];
  if (a.brille !== 0) e.push({ art: "linse", mitte: v(BRILLE_X, 0), achse: v(1, 0), halb: BRILLE_HALB, f: a.brille });
  if (netzhaut) e.push({ art: "schirm", a: v(a.L, -60), b: v(a.L, 60) });
  return e;
}

/** Die zwei Randstrahlen des Lichtbündels, das ins Auge fällt: oben und unten durch die Augenlinse. */
export function augenStrahlen(a: AugenAnordnung, netzhaut: boolean): { oben: Weg; unten: Weg } {
  const el = augenElemente(a, netzhaut);
  const strahl = (hoehe: number): Weg =>
    Number.isFinite(a.g)
      ? verfolge(v(-a.g, a.quelleY), v(a.g, hoehe - a.quelleY), el, 30)
      : verfolge(v(FERN_X, hoehe), v(1, 0), el, 30);
  return { oben: strahl(BUENDEL), unten: strahl(-BUENDEL) };
}

export interface AugenBild {
  /** Wo sich die Strahlen schneiden, in Kästchen hinter der Augenlinse; `Infinity`, wenn sie sich nicht schneiden. */
  b: number;
  /** Ob sich die Strahlen wirklich schneiden (sonst laufen sie auseinander). */
  real: boolean;
  lage: "vor" | "auf" | "hinter";
  /** Halbe Länge des Lichtflecks auf der Netzhaut in Kästchen. */
  r: number;
  scharf: boolean;
  /** Höhe des Lichtflecks auf der Netzhaut (Mitte). */
  yNetzhaut: number;
}

export const augenLage = (b: number, L: number): "vor" | "auf" | "hinter" =>
  b < L - 0.3 ? "vor" : b > L + 0.3 ? "hinter" : "auf";

export function augenBild(a: AugenAnordnung): AugenBild {
  const frei = augenStrahlen(a, false);
  const letzte = (w: Weg) => {
    const p = w.punkte;
    return { q: p[p.length - 2] as V, d: minus(p[p.length - 1] as V, p[p.length - 2] as V) };
  };
  const s1 = letzte(frei.oben);
  const s2 = letzte(frei.unten);
  const nenner = kreuz(s1.d, s2.d);
  let b = Infinity;
  let real = false;
  if (Math.abs(nenner) > 1e-9) {
    const t = kreuz(minus(s2.q, s1.q), s2.d) / nenner;
    b = s1.q.x + t * s1.d.x;
    real = t > 0;
  }
  const mit = augenStrahlen(a, true);
  const ho = mit.oben.ende === "schirm" ? (mit.oben.punkte[mit.oben.punkte.length - 1] as V).y : 0;
  const hu = mit.unten.ende === "schirm" ? (mit.unten.punkte[mit.unten.punkte.length - 1] as V).y : 0;
  const r = Math.abs(ho - hu) / 2;
  return {
    b: real ? b : Infinity,
    real,
    lage: real ? augenLage(b, a.L) : "hinter",
    r,
    scharf: r < SCHARF,
    yNetzhaut: (ho + hu) / 2,
  };
}

/**
 * Die Brennweite einer Brille im Abstand `d` vor der Augenlinse, bei der ferne Gegenstände scharf auf der Netzhaut liegen.
 * 0, wenn das Auge schon scharf sieht. Negativ: Zerstreuungslinse.
 */
export function brillenBrennweite(fe: number, L: number, d = -BRILLE_X): number {
  if (Math.abs(L - fe) < 1e-9) return 0;
  return d - (fe * L) / (L - fe);
}

/** Die Brennweite der Augenlinse, bei der ein Gegenstand in `g` Kästchen Abstand scharf auf der Netzhaut liegt. */
export const scharfeBrennweite = (g: number, L: number): number => (g * L) / (g + L);

/** Die Anzeigewerte des Auges ohne Brille, wenn `fern` (g ≤ 0 in den Props) gilt. */
export const ferne = (g: number): number => (g <= 0 ? Infinity : g);
