// Rechenkern der Lichtbox: Strahlen in der Ebene, Spiegelung, Brechung, dünne Linse, Schatten. Anzeige und Prüfung der
// Komponenten rechnen mit diesem Code. Rein und deterministisch, ohne Zufall und ohne Uhr. Längen in Rasterzeichen
// (1 = ein Kästchen der Lichtbox), Winkel in Grad, wenn nicht anders gesagt. y zeigt nach oben.

export interface V {
  x: number;
  y: number;
}
export const v = (x: number, y: number): V => ({ x, y });
export const plus = (a: V, b: V): V => v(a.x + b.x, a.y + b.y);
export const minus = (a: V, b: V): V => v(a.x - b.x, a.y - b.y);
export const mal = (a: V, k: number): V => v(a.x * k, a.y * k);
export const skalar = (a: V, b: V): number => a.x * b.x + a.y * b.y;
export const kreuz = (a: V, b: V): number => a.x * b.y - a.y * b.x;
export const laenge = (a: V): number => Math.hypot(a.x, a.y);
export const einheit = (a: V): V => mal(a, 1 / (laenge(a) || 1));
export const grad = (rad: number): number => (rad * 180) / Math.PI;
export const rad = (g: number): number => (g * Math.PI) / 180;
/** Der Einheitsvektor zu einem Winkel in Grad, gemessen von der x-Achse gegen den Uhrzeigersinn. */
export const richtung = (winkel: number): V => v(Math.cos(rad(winkel)), Math.sin(rad(winkel)));
/** Der Winkel eines Vektors in Grad, in (−180, 180]. */
export const winkelVon = (a: V): number => grad(Math.atan2(a.y, a.x));
/** Der kleinere Winkel zwischen zwei Richtungen in Grad, 0 bis 180. */
export const winkelZwischen = (a: V, b: V): number =>
  grad(Math.acos(Math.max(-1, Math.min(1, skalar(einheit(a), einheit(b))))));

// ---------------------------------------------------------------------------------------------------------------
// Hilfen für Aufgaben: Zahl mit Komma, Zufall aus dem Seed, Vergleich

/** Eine Zahl mit Dezimalkomma, auf `stellen` Stellen gerundet, ohne überflüssige Nullen. */
export function zahl(wert: number, stellen = 1): string {
  const f = 10 ** stellen;
  const gerundet = Math.round(wert * f) / f;
  return String(Object.is(gerundet, -0) ? 0 : gerundet).replace(".", ",");
}

/** Ein Zufallszahlengenerator aus einem Seed: gleicher Seed, gleiche Folge. */
export function zufall(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const wahl = <T>(next: () => number, liste: readonly T[]): T => liste[Math.floor(next() * liste.length)] as T;

/** Die Liste gemischt, deterministisch aus dem Generator. */
export function mische<T>(next: () => number, liste: readonly T[]): T[] {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

/** Ob zwei Zahlen innerhalb von `relativ` (Anteil) oder `absolut` beieinander liegen. */
export const nahe = (a: number, b: number, relativ = 0.05, absolut = 0.5): boolean =>
  Math.abs(a - b) <= Math.max(absolut, Math.abs(b) * relativ);

/** Eine Eingabe mit Komma oder Punkt als Zahl. */
export const lesen = (text: string): number => Number(text.trim().replace(",", "."));

// ---------------------------------------------------------------------------------------------------------------
// Gesetze

/** Brechzahlen der Stoffe (gerundet, für die Klassenstufe). */
export const STOFF = { luft: 1, wasser: 1.33, glas: 1.5, diamant: 2.42 } as const;
export type Stoff = keyof typeof STOFF;
export const STOFFNAME: Record<Stoff, string> = { luft: "Luft", wasser: "Wasser", glas: "Glas", diamant: "Diamant" };

/** Die Richtung nach der Spiegelung an einer Fläche mit dem Lot `lot` (Einheitsvektor). Einfalls- gleich Ausfallswinkel. */
export const spiegele = (d: V, lot: V): V => minus(d, mal(lot, 2 * skalar(d, lot)));

/**
 * Die Richtung nach der Brechung (Snellius) an einer Fläche mit dem Lot `lot` (Einheitsvektor, beliebige Seite).
 * Gibt `null` bei Totalreflexion. `n1` ist die Brechzahl auf der Seite, von der der Strahl kommt.
 */
export function brich(d: V, lot: V, n1: number, n2: number): V | null {
  const u = einheit(d);
  // das Lot zeigt gegen die Ausbreitung: Einfallswinkel gegen das Lot
  const n = skalar(u, lot) > 0 ? mal(lot, -1) : lot;
  const cosI = -skalar(u, n);
  const verhaeltnis = n1 / n2;
  const k = 1 - verhaeltnis * verhaeltnis * (1 - cosI * cosI);
  if (k < 0) return null;
  return plus(mal(u, verhaeltnis), mal(n, verhaeltnis * cosI - Math.sqrt(k)));
}

/** Der Brechungswinkel in Grad zum Einfallswinkel in Grad, oder `null` bei Totalreflexion. */
export function brechungswinkel(einfall: number, n1: number, n2: number): number | null {
  const s = (n1 / n2) * Math.sin(rad(einfall));
  return s > 1 ? null : grad(Math.asin(s));
}

/** Der Grenzwinkel der Totalreflexion in Grad beim Übergang von `n1` nach `n2` (nur für n1 > n2), sonst `null`. */
export const grenzwinkel = (n1: number, n2: number): number | null => (n1 > n2 ? grad(Math.asin(n2 / n1)) : null);

/** Die Bildweite b einer dünnen Sammellinse (f > 0) zu Gegenstandsweite g: 1/f = 1/g + 1/b. Negativ: virtuelles Bild. */
export const bildweite = (g: number, f: number): number => (g === f ? Infinity : (g * f) / (g - f));
/** Der Abbildungsmaßstab B/G = b/g (negativ: umgekehrtes Bild gibt hier positiv, virtuell aufrecht negativ). */
export const massstab = (g: number, f: number): number => Math.abs(bildweite(g, f)) / g;

// ---------------------------------------------------------------------------------------------------------------
// Strahlenverlauf

/** Ein Spiegel, eine Wand (undurchsichtig), ein Schirm oder eine Grenzfläche zwischen zwei Stoffen: eine Strecke a–b. */
export type Element =
  | { art: "spiegel"; a: V; b: V }
  | { art: "wand"; a: V; b: V }
  | { art: "schirm"; a: V; b: V }
  /** Links der Strecke a→b (in Richtung a nach b gesehen) liegt der Stoff `links`, rechts `rechts`. */
  | { art: "grenze"; a: V; b: V; links: number; rechts: number }
  /** Eine dünne Linse: Mitte, Richtung der Achse (Einheitsvektor), halbe Höhe, Brennweite (negativ: Zerstreuungslinse). */
  | { art: "linse"; mitte: V; achse: V; halb: number; f: number };

export interface Treffer {
  /** Index des Elements in der Liste. */
  element: number;
  punkt: V;
}
export interface Weg {
  /** Die Eckpunkte des Strahls, vom Start bis zum Ende. */
  punkte: V[];
  /** Wie der Weg endet. `frei`: nach `reichweite` ohne Hindernis. */
  ende: "frei" | "wand" | "schirm" | "zu-viele-schritte";
  /** Das Element, an dem der Strahl endete (Wand, Schirm). */
  trifft?: Treffer;
  /** Jedes Element, an dem der Strahl vorbeikam, mit Punkt, in der Reihenfolge. */
  beruehrt: Treffer[];
  /** Ob an einer Grenzfläche totalreflektiert wurde. */
  totalreflexion: boolean;
}

const EPS = 1e-9;

/** Der Schnitt des Strahls p + t·d (t > eps) mit der Strecke a–b: t, oder `null`. */
function schnitt(p: V, d: V, a: V, b: V): number | null {
  const e = minus(b, a);
  const nenner = kreuz(d, e);
  if (Math.abs(nenner) < EPS) return null;
  const ap = minus(a, p);
  const t = kreuz(ap, e) / nenner;
  const s = kreuz(ap, d) / nenner;
  if (t > 1e-7 && s >= -1e-9 && s <= 1 + 1e-9) return t;
  return null;
}

/** Der Schnitt des Strahls mit der Ebene der Linse (Linie durch die Mitte, senkrecht zur Achse): t und Höhe über der Mitte. */
function schnittLinse(p: V, d: V, l: Extract<Element, { art: "linse" }>): { t: number; hoehe: number } | null {
  const hoch = v(-l.achse.y, l.achse.x);
  const a = plus(l.mitte, mal(hoch, -l.halb));
  const b = plus(l.mitte, mal(hoch, l.halb));
  const t = schnitt(p, d, a, b);
  if (t === null) return null;
  const q = plus(p, mal(d, t));
  return { t, hoehe: skalar(minus(q, l.mitte), hoch) };
}

/**
 * Der Weg eines Strahls durch eine Anordnung. Spiegel werfen zurück, Wände und Schirme halten an, Grenzflächen brechen
 * oder spiegeln total, Linsen lenken ab. `start` und `d` bestimmen den Anfang, `reichweite` die Länge eines freien
 * Endstücks. Der Weg ist für gleiche Eingaben gleich.
 */
export function verfolge(start: V, d0: V, elemente: readonly Element[], reichweite = 40, schritte = 24): Weg {
  let p = start;
  let d = einheit(d0);
  const punkte: V[] = [p];
  const beruehrt: Treffer[] = [];
  let totalreflexion = false;
  for (let i = 0; i < schritte; i++) {
    let besterT = Infinity;
    let bester = -1;
    let hoeheLinse = 0;
    elemente.forEach((e, index) => {
      if (e.art === "linse") {
        const s = schnittLinse(p, d, e);
        if (s !== null && Math.abs(s.hoehe) <= e.halb && s.t < besterT) {
          besterT = s.t;
          bester = index;
          hoeheLinse = s.hoehe;
        }
        return;
      }
      const t = schnitt(p, d, e.a, e.b);
      if (t !== null && t < besterT) {
        besterT = t;
        bester = index;
      }
    });
    if (bester < 0) {
      punkte.push(plus(p, mal(d, reichweite)));
      return { punkte, ende: "frei", beruehrt, totalreflexion };
    }
    const e = elemente[bester] as Element;
    const q = plus(p, mal(d, besterT));
    punkte.push(q);
    const treffer = { element: bester, punkt: q };
    if (e.art === "wand" || e.art === "schirm") {
      return { punkte, ende: e.art, trifft: treffer, beruehrt, totalreflexion };
    }
    beruehrt.push(treffer);
    if (e.art === "spiegel") {
      const k = einheit(minus(e.b, e.a));
      d = spiegele(d, v(-k.y, k.x));
    } else if (e.art === "grenze") {
      const k = einheit(minus(e.b, e.a));
      const lot = v(-k.y, k.x); // zeigt auf die linke Seite
      const vonLinks = skalar(d, lot) < 0;
      const neu = brich(d, lot, vonLinks ? e.links : e.rechts, vonLinks ? e.rechts : e.links);
      if (neu === null) {
        totalreflexion = true;
        d = spiegele(d, lot);
      } else {
        d = einheit(neu);
      }
    } else {
      // dünne Linse: die Neigung gegen die Achse ändert sich um −Höhe/f (Quermaß so, dass die Neigung stimmt)
      const hoch = v(-e.achse.y, e.achse.x);
      const axial = skalar(d, e.achse);
      const neuQuer = skalar(d, hoch) - (hoeheLinse / e.f) * Math.abs(axial);
      d = einheit(plus(mal(e.achse, axial), mal(hoch, neuQuer)));
    }
    p = q;
  }
  return { punkte, ende: "zu-viele-schritte", beruehrt, totalreflexion };
}

/** Eine Wand mit Löchern: Strecken auf der senkrechten Linie x, von yUnten bis yOben, mit Lücken `[von, bis]`. */
export function blende(
  x: number,
  yUnten: number,
  yOben: number,
  luecken: readonly (readonly [number, number])[],
): Element[] {
  const sortiert = [...luecken].sort((a, b) => a[0] - b[0]);
  const teile: Element[] = [];
  let y = yUnten;
  for (const [von, bis] of sortiert) {
    if (von > y) teile.push({ art: "wand", a: v(x, y), b: v(x, von) });
    y = Math.max(y, bis);
  }
  if (y < yOben) teile.push({ art: "wand", a: v(x, y), b: v(x, yOben) });
  return teile;
}

// ---------------------------------------------------------------------------------------------------------------
// Schatten

/** Ob die Strecke p–q frei von Hindernissen ist (Hindernisse: Strecken). Berührung an den Enden zählt nicht. */
export function frei(p: V, q: V, hindernisse: readonly { a: V; b: V }[]): boolean {
  const d = minus(q, p);
  const l = laenge(d);
  if (l < EPS) return true;
  const u = mal(d, 1 / l);
  return hindernisse.every((h) => {
    const t = schnitt(p, u, h.a, h.b);
    return t === null || t >= l - 1e-7;
  });
}

/** Wie viele der Punktlampen `lampen` den Punkt `p` erreichen. */
export const erreichtVon = (p: V, lampen: readonly V[], hindernisse: readonly { a: V; b: V }[]): number =>
  lampen.filter((l) => frei(l, p, hindernisse)).length;

export type Helligkeit = "hell" | "halbschatten" | "kernschatten";
/** Hell: alle Lampen erreichen den Punkt. Halbschatten: einige. Kernschatten: keine. */
export function helligkeit(p: V, lampen: readonly V[], hindernisse: readonly { a: V; b: V }[]): Helligkeit {
  const n = erreichtVon(p, lampen, hindernisse);
  return n === lampen.length ? "hell" : n === 0 ? "kernschatten" : "halbschatten";
}

/** Das Stück einer ausgedehnten Lampe (Strecke a–b), das der Punkt sieht, als Anteil 0 bis 1 (in `n` Stichproben). */
export function sichtanteil(p: V, a: V, b: V, hindernisse: readonly { a: V; b: V }[], n = 24): number {
  let ja = 0;
  for (let i = 0; i < n; i++) {
    const q = plus(a, mal(minus(b, a), (i + 0.5) / n));
    if (frei(q, p, hindernisse)) ja++;
  }
  return ja / n;
}
