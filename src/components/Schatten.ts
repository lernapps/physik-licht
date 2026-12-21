// Rechenkern der Schattenbox (Kapitel „Licht breitet sich geradlinig aus“): Lochblenden, Weg des Lichts ins Auge,
// Schatten mit zwei Lampen, Streuung und Nebel. Anzeige (Schattenbox) und Prüfung (SchattenAufgabe) rechnen mit diesem
// Code und mit Licht.ts. Rein und deterministisch. Längen in cm (ein Kästchen der Bank), y zeigt nach oben.
import { blende, frei, helligkeit, kreuz, laenge, minus, plus, mal, spiegele, v, verfolge, einheit } from "./Licht.ts";
import type { Element, Helligkeit, V, Weg } from "./Licht.ts";

/** Höhe der Bank in cm: Blenden und Schirm reichen bis hierher. */
export const HOCH = 13;
/** Breite eines Lochs in einer Blende in cm. */
/** Das Loch einer Blende ist winzig (Modell): nur ein schmales Bündel kommt durch, wir zeichnen seine Mitte als Strahl. */
export const LOCH = 0.35;
/** Radius des Balls in cm. */
export const BALL = 1.3;
/** Dauer eines Ablaufs nach „Prüfen“ in ms: er läuft in Echtzeit. */
export const DAUER_MS = 2000;

export type Stell = "lampe" | "loch" | "lampe2" | "abstand" | "lichtAn" | "ballDa" | "rau" | "nebel" | "lineal";
export type Zeige = "namen" | "strahl" | "bereiche" | "grenzen" | "eigener" | "wohin" | "faecher" | "tropfen";
/** Wege des Lichts im Bild: Q Quelle, D Ding, A Auge; die Reihenfolge ist die Richtung der Pfeile. */
export type WegCode = "QDA" | "QA" | "AD" | "DA" | "QD" | "AQ";

export interface BoxProps {
  /** Was die Zeichnung zeigt, für Bildschirmleser und Lesende ohne JavaScript. */
  name: string;
  art: "blenden" | "sehen" | "schatten" | "streuung";
  /** Welche Regler es gibt. */
  stellbar?: Stell[] | undefined;
  /** Was zusätzlich zu sehen ist. */
  zeigen?: Zeige[] | undefined;
  /** Blenden: Lampe, bis zu drei Blenden mit Loch (0: keine), Schirm; Maße in cm. */
  lampeX?: number | undefined;
  lampeY?: number | undefined;
  blendeX?: number | undefined;
  lochY?: number | undefined;
  blende2X?: number | undefined;
  loch2Y?: number | undefined;
  blende3X?: number | undefined;
  loch3Y?: number | undefined;
  schirmX?: number | undefined;
  /** Höhen der Marken A, B, … am Schirm in cm (Blenden), Höhen der Punkte A, B, C am Schirm (Schatten). */
  marken?: number[] | undefined;
  /** Die Höhe der Marke, die Lernende gewählt haben (Blenden). */
  tipp?: number | undefined;
  /** Blenden: eine Marke „Ziel“ am Schirm in dieser Höhe (cm). */
  zielY?: number | undefined;
  /** Blenden: Bruchstelle. Die Strecke von `bruchVon` bis `bruchBis` (cm) fehlt in der Zeichnung; die Skala zählt richtig weiter. */
  bruchVon?: number | undefined;
  bruchBis?: number | undefined;
  /** Schatten: zweite Lampe (0: keine), Gegenstand von … bis … Höhe, Ort des Gegenstands. */
  lampe2Y?: number | undefined;
  gegenstandX?: number | undefined;
  gegenstandVon?: number | undefined;
  gegenstandBis?: number | undefined;
  /** Schatten: Werte am Ende des Ablaufs (0 oder fehlt: bleibt wie vorher). */
  nachLampeX?: number | undefined;
  nachLampe2Y?: number | undefined;
  nachSchirmX?: number | undefined;
  nachGegenstandX?: number | undefined;
  /** Sehen: welches Bild, Weg des Lichts, Namen von Quelle und Ding, Schalter. */
  bild?: "einstieg" | "weg" | "augen" | "flaeche" | "nebel" | undefined;
  weg?: WegCode | undefined;
  quelle?: string | undefined;
  ding?: string | undefined;
  spiegel?: boolean | undefined;
  lichtAn?: boolean | undefined;
  ballDa?: boolean | undefined;
  /** Sehen, Streuung: Ball, Pappen (Blenden aus Pappe: x, von, bis), Orte der Augen oder Marken A, B, … */
  ballX?: number | undefined;
  ballY?: number | undefined;
  pappeX?: number | undefined;
  pappeVon?: number | undefined;
  pappeBis?: number | undefined;
  pappe2X?: number | undefined;
  pappe2Von?: number | undefined;
  pappe2Bis?: number | undefined;
  punkteX?: number[] | undefined;
  punkteY?: number[] | undefined;
  /** Streuung: raue Fläche, Nebel, Ort des Lichtflecks. */
  rau?: boolean | undefined;
  nebel?: boolean | undefined;
  /** Welche Augen oder Marken sehen etwas: die Aufgabe zeigt es nach „Prüfen“ (Nummern ab 0). */
  sehen?: number[] | undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// Ablauf in Echtzeit

/** Wie weit ein Ablauf nach `ms` Millisekunden ist, 0 bis 1: ein Ablauf von 2 s dauert 2 s. */
export const fortschritt = (ms: number, dauer = DAUER_MS): number => Math.min(1, Math.max(0, ms / dauer));
/** Ein Wert zwischen Anfang und Ende nach `ms` Millisekunden. */
export const lageBei = (von: number, bis: number, ms: number, dauer = DAUER_MS): number =>
  von + (bis - von) * fortschritt(ms, dauer);

/** Der Linienzug, nach dem Bruchteil `t` seiner Länge abgeschnitten. */
export function kuerze(punkte: readonly V[], t: number): V[] {
  const gesamt = punkte.slice(1).reduce((s, p, i) => s + laenge(minus(p, punkte[i] as V)), 0);
  let rest = gesamt * Math.min(1, Math.max(0, t));
  const aus: V[] = [punkte[0] as V];
  for (let i = 1; i < punkte.length; i++) {
    const a = punkte[i - 1] as V;
    const b = punkte[i] as V;
    const l = laenge(minus(b, a));
    if (rest >= l - 1e-9) {
      aus.push(b);
      rest -= l;
    } else {
      if (rest > 1e-9) aus.push(plus(a, mal(minus(b, a), rest / l)));
      break;
    }
  }
  return aus;
}

// ---------------------------------------------------------------------------------------------------------------
// Blenden

export interface BlendeDaten {
  x: number;
  loch: number;
}
export interface BlendenSzene {
  lampe: V;
  blenden: BlendeDaten[];
  schirmX: number;
}

export function blendenSzene(p: BoxProps): BlendenSzene {
  const blenden: BlendeDaten[] = [{ x: p.blendeX ?? 10, loch: p.lochY ?? 5 }];
  if (p.blende2X) blenden.push({ x: p.blende2X, loch: p.loch2Y ?? 6 });
  if (p.blende3X) blenden.push({ x: p.blende3X, loch: p.loch3Y ?? 6 });
  blenden.sort((a, b) => a.x - b.x);
  return { lampe: v(p.lampeX ?? 2, p.lampeY ?? 7), blenden, schirmX: p.schirmX ?? 26 };
}

/** Die Wand einer Blende mit ihrem Loch. */
export const blendenWand = (b: BlendeDaten): Element[] =>
  blende(b.x, 0, HOCH, [[b.loch - LOCH / 2, b.loch + LOCH / 2]]);

export function blendenElemente(s: BlendenSzene): Element[] {
  return [...s.blenden.flatMap(blendenWand), { art: "schirm", a: v(s.schirmX, 0), b: v(s.schirmX, HOCH) }];
}

/** Der Strahl der Lampe durch das Loch der ersten Blende, mit allem, was ihm im Weg steht. */
export function lichtweg(s: BlendenSzene): Weg {
  const b = s.blenden[0] as BlendeDaten;
  return verfolge(s.lampe, v(b.x - s.lampe.x, b.loch - s.lampe.y), blendenElemente(s), 160);
}

/** Der Strahl der Lampe zu einem Punkt `ziel` (zum Beispiel an der Wand einer Blende). */
export const strahlZu = (s: BlendenSzene, ziel: V): Weg =>
  verfolge(s.lampe, minus(ziel, s.lampe), blendenElemente(s), 160);

/** Die Höhe des Flecks am Schirm in cm, oder `undefined`, wenn das Licht den Schirm nicht erreicht. */
export function fleckHoehe(s: BlendenSzene): number | undefined {
  const w = lichtweg(s);
  const ende = w.punkte[w.punkte.length - 1] as V;
  return w.ende === "schirm" ? Math.round(ende.y * 1e6) / 1e6 : undefined;
}

/** Die Höhe des Flecks nach der Regel „Licht geht geradeaus durch das Loch zum Schirm“ in cm, auch außerhalb der Bank. */
export function fleckGerade(lampe: V, blendeX: number, loch: number, schirmX: number): number {
  return lampe.y + ((loch - lampe.y) * (schirmX - lampe.x)) / (blendeX - lampe.x);
}

// ---------------------------------------------------------------------------------------------------------------
// Schatten mit einer oder zwei Lampen

export interface SchattenSzene {
  lampen: V[];
  gx: number;
  von: number;
  bis: number;
  sx: number;
}

export function schattenSzene(p: BoxProps): SchattenSzene {
  const lx = p.lampeX ?? 2;
  const lampen = [v(lx, p.lampeY ?? 8)];
  if (p.lampe2Y) lampen.push(v(lx, p.lampe2Y));
  return { lampen, gx: p.gegenstandX ?? 10, von: p.gegenstandVon ?? 5, bis: p.gegenstandBis ?? 8, sx: p.schirmX ?? 20 };
}

/** Die Szene nach einem Bruchteil `u` des Weges zu den „nach“-Werten der Props (0 bis 1). */
export function schattenSzeneBei(p: BoxProps, u: number): SchattenSzene {
  const mix = (a: number, b: number | undefined) => (b ? a + (b - a) * u : a);
  return schattenSzene({
    ...p,
    lampeX: mix(p.lampeX ?? 2, p.nachLampeX),
    lampe2Y: p.lampe2Y ? mix(p.lampe2Y, p.nachLampe2Y) : 0,
    schirmX: mix(p.schirmX ?? 20, p.nachSchirmX),
    gegenstandX: mix(p.gegenstandX ?? 10, p.nachGegenstandX),
  });
}

const hindernis = (s: SchattenSzene) => [{ a: v(s.gx, s.von), b: v(s.gx, s.bis) }];

/** Der Schatten einer Lampe am Schirm: von … bis … Höhe in cm. */
export function intervall(lampe: V, s: SchattenSzene): [number, number] {
  const k = (s.sx - lampe.x) / (s.gx - lampe.x);
  return [lampe.y + (s.von - lampe.y) * k, lampe.y + (s.bis - lampe.y) * k];
}

/** Hell, Halbschatten oder Kernschatten am Schirm in der Höhe `y`: die Rechnung aus Licht.ts. */
export const klasse = (s: SchattenSzene, y: number): Helligkeit => helligkeit(v(s.sx, y), s.lampen, hindernis(s));

export interface Bereiche {
  kern: [number, number] | null;
  halb: [number, number][];
}
/** Kernschatten (alle Lampen verdeckt) und Halbschatten (einige) am Schirm als Strecken in cm. */
export function bereiche(s: SchattenSzene): Bereiche {
  const iv = s.lampen.map((l) => intervall(l, s));
  const lo = Math.max(...iv.map((i) => i[0]));
  const hi = Math.min(...iv.map((i) => i[1]));
  const kern: [number, number] | null = hi - lo > 1e-9 ? [lo, hi] : null;
  const alle = iv.flatMap(([a, b]) => [a, b]).sort((a, b) => a - b);
  const halb: [number, number][] = [];
  // zwischen zwei Rändern liegt Halbschatten, wenn ein Teil der Lampen dort verdeckt ist
  for (let i = 0; i + 1 < alle.length; i++) {
    const a = alle[i] as number;
    const b = alle[i + 1] as number;
    if (b - a < 1e-9) continue;
    if (klasse(s, (a + b) / 2) === "halbschatten") halb.push([a, b]);
  }
  return { kern, halb };
}

/** Die Breite von Kern- und Halbschatten am Schirm in cm. */
export function breiten(s: SchattenSzene): { kern: number; halb: number } {
  const b = bereiche(s);
  return {
    kern: b.kern ? b.kern[1] - b.kern[0] : 0,
    halb: b.halb.reduce((summe, [a, c]) => summe + (c - a), 0),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Sehen: Lampe, Ball, Pappen, Augen

export interface AugenSzene {
  lampe: V;
  ball: V;
  /** Pappen, die kein Licht durchlassen. */
  pappen: { a: V; b: V }[];
  augen: V[];
}

export function augenSzene(p: BoxProps): AugenSzene {
  const pappen: { a: V; b: V }[] = [];
  if (p.pappeX) pappen.push({ a: v(p.pappeX, p.pappeVon ?? 0), b: v(p.pappeX, p.pappeBis ?? 6) });
  if (p.pappe2X) pappen.push({ a: v(p.pappe2X, p.pappe2Von ?? 0), b: v(p.pappe2X, p.pappe2Bis ?? 6) });
  const xs = p.punkteX ?? [];
  const ys = p.punkteY ?? [];
  return {
    lampe: v(p.lampeX ?? 3, p.lampeY ?? 9),
    ball: v(p.ballX ?? 14, p.ballY ?? BALL),
    pappen,
    augen: xs.map((x, i) => v(x, ys[i] ?? 0)),
  };
}

/** Ob der Ball Licht von der Lampe bekommt. */
export const ballHell = (s: AugenSzene): boolean => frei(s.lampe, s.ball, s.pappen);
/** Ob das Auge Nummer `i` den Ball sieht: der Ball muss Licht bekommen, und das Licht muss das Auge erreichen. */
export const siehtBall = (s: AugenSzene, i: number): boolean => ballHell(s) && frei(s.ball, s.augen[i] as V, s.pappen);

/** Der Punkt am Rand des Balls (Mittelpunkt `c`) in Richtung `zu`. */
export const ballRand = (c: V, zu: V): V => plus(c, mal(einheit(minus(zu, c)), BALL));

/** Was das Auge im Einstieg sieht. */
export function siehtText(lichtAn: boolean, ballDa: boolean): string {
  if (!lichtAn)
    return ballDa ? "Das Auge sieht nichts: Die Lampe ist aus, der Ball bekommt kein Licht." : "Das Auge sieht nichts.";
  return ballDa ? "Das Auge sieht die Lampe und den Ball." : "Das Auge sieht nur die Lampe.";
}

// ---------------------------------------------------------------------------------------------------------------
// Streuung: Lichtfleck auf einer Fläche und Lichtbündel im Nebel

export interface FlaecheSzene {
  lampe: V;
  fleck: V;
  rau: boolean;
  augen: V[];
}
export function flaecheSzene(p: BoxProps): FlaecheSzene {
  const xs = p.punkteX ?? [];
  const ys = p.punkteY ?? [];
  return {
    lampe: v(p.lampeX ?? 3, p.lampeY ?? 9),
    fleck: v(p.ballX ?? 14, 0),
    rau: p.rau ?? false,
    augen: xs.map((x, i) => v(x, ys[i] ?? 0)),
  };
}
/** Die Richtung des zurückgeworfenen Strahls an einer glatten Fläche. */
export const spiegelRichtung = (s: FlaecheSzene): V => spiegele(einheit(minus(s.fleck, s.lampe)), v(0, 1));
/** Der Abstand eines Punkts von einem Strahl (Start `a`, Richtung `d`), oder von `a`, wenn er hinter dem Start liegt. */
export function abstandStrahl(a: V, d: V, q: V): number {
  const t = (q.x - a.x) * d.x + (q.y - a.y) * d.y;
  return t <= 0 ? laenge(minus(q, a)) : Math.abs(kreuz(d, minus(q, a)));
}
/** Ob das Auge `i` den Lichtfleck sieht: an einer glatten Fläche nur auf dem zurückgeworfenen Strahl, an einer rauen von überall über der Fläche. */
export function siehtFleck(s: FlaecheSzene, i: number): boolean {
  const e = s.augen[i] as V;
  if (e.y <= 0) return false;
  return s.rau ? true : abstandStrahl(s.fleck, spiegelRichtung(s), e) <= 0.9;
}

export interface NebelSzene {
  lampe: V;
  /** Höhe der Mitte des Lichtbündels. */
  y: number;
  /** Die Wand am Ende und eine Pappe im Weg (0: keine). */
  wandX: number;
  pappeX: number;
  nebel: boolean;
  marken: V[];
}
/** Halbe Breite des Lichtbündels in cm. */
export const BUENDEL = 1;
export function nebelSzene(p: BoxProps): NebelSzene {
  const xs = p.punkteX ?? [];
  const ys = p.punkteY ?? [];
  return {
    lampe: v(p.lampeX ?? 3, p.lampeY ?? 5.5),
    y: p.lampeY ?? 5.5,
    wandX: p.schirmX ?? 26,
    pappeX: p.pappeX ?? 0,
    nebel: p.nebel ?? false,
    marken: xs.map((x, i) => v(x, ys[i] ?? 0)),
  };
}
/** Wo das Licht endet: an der Pappe, wenn eine im Weg steht, sonst an der Wand. */
export const buendelEnde = (s: NebelSzene): number => (s.pappeX > 0 ? s.pappeX : s.wandX);
/** Ob das Licht den Punkt erreicht: er liegt im Bündel, vor dem Ende. */
export const beleuchtet = (s: NebelSzene, m: V): boolean =>
  Math.abs(m.y - s.y) <= BUENDEL + 1e-9 && m.x > s.lampe.x && m.x <= buendelEnde(s) + 1e-9;
/** Ob man den Punkt von der Seite sieht: Licht muss ihn erreichen, und er muss auf einer Fläche liegen oder in Nebel. */
export function siehtMarke(s: NebelSzene, i: number): boolean {
  const m = s.marken[i] as V;
  const aufFlaeche = Math.abs(m.x - buendelEnde(s)) < 1e-9;
  return beleuchtet(s, m) && (aufFlaeche || s.nebel);
}

/** Buchstaben A, B, C, … für die Nummer. */
export const buchstabe = (i: number): string => String.fromCharCode(65 + i);
