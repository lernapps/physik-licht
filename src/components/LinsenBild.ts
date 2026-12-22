// Die Linien, die Linsenbox.vue zeichnet: Strahlen aus Linsen.ts (`verfolge`), ohne Anzeige. Rein und deterministisch.
// Alle Strahlen sind durchgezogen (Legende des Leitfadens); mehrere Strahlen in einer Zeichnung tragen einen Namen am Ende.
// Gepunktet ist nur „ohne Netzhaut weiter“: der Weg, den das Licht ohne Netzhaut nähme.
import { v } from "./Licht.ts";
import type { V } from "./Licht.ts";
import {
  HALB,
  X_RECHTS,
  augenBild,
  augenStrahlen,
  bahnLaenge,
  bildSpitze,
  hilfsstrahl,
  hoeheVon,
  linie,
} from "./Linsen.ts";
import type { AugenAnordnung, Hilfsstrahl, LinsenAnordnung } from "./Linsen.ts";

export type Stil = "parallel" | "mitte" | "brenn" | "einfall" | "frei" | "augeEin";
export interface Linie {
  punkte: V[];
  stil: Stil;
  /** Läuft nach „Prüfen“ in Echtzeit; sonst steht die Linie von Anfang an da. */
  animiert: boolean;
  /** Der Name am Ende des Strahls, wenn mehrere Strahlen in der Zeichnung sind. */
  name?: string;
}

/** Die Namen der drei Hilfsstrahlen am Strahl: 1 Parallelstrahl, 2 Mittelpunktstrahl, 3 Brennpunktstrahl. */
export const HILFS_NAME: Record<Hilfsstrahl, string> = { parallel: "1", mitte: "2", brenn: "3" };
/** Die Namen der Strahlen einer Aufgabe mit zwei Strahlen. */
export const EINFALL_NAMEN = ["A", "B"] as const;

export interface LinsenOptionen {
  /** Die drei Hilfsstrahlen ganz, als Ergebnis. */
  strahlen: boolean;
  /** Hilfen zum Konstruieren: Parallel- und Mittelpunktstrahl ganz; wo sie sich kreuzen, liegt die Spitze des Bildes. */
  parallelHilfe: boolean;
  mitteHilfe: boolean;
  /** Strahlen A, B, die nur bis zur Linse gezeigt werden; nach „Prüfen“ ganz. */
  einfall?: readonly Hilfsstrahl[] | undefined;
  einfallVoll: boolean;
  /** Parallel- und Mittelpunktstrahl von der Spitze bis zum Bild der Spitze (ohne Schirm). */
  konstruktion?: boolean;
}

export function linsenLinien(a: LinsenAnordnung, o: LinsenOptionen): Linie[] {
  const aus: Linie[] = [];
  if (o.konstruktion && a.g > a.f) {
    const h = hoeheVon(a);
    const p = bildSpitze(a);
    aus.push({ punkte: [v(-a.g, h), v(0, h), p], stil: "parallel", animiert: true, name: HILFS_NAME.parallel });
    aus.push({ punkte: [v(-a.g, h), p], stil: "mitte", animiert: true, name: HILFS_NAME.mitte });
  } else if (o.strahlen) {
    for (const w of ["parallel", "mitte", "brenn"] as const)
      if (w !== "brenn" || trifftLinse(a))
        aus.push({ punkte: linie(hilfsstrahl(a, w)), stil: w, animiert: true, name: HILFS_NAME[w] });
  } else {
    if (o.parallelHilfe)
      aus.push({
        punkte: linie(hilfsstrahl(a, "parallel")),
        stil: "parallel",
        animiert: false,
        name: HILFS_NAME.parallel,
      });
    if (o.mitteHilfe)
      aus.push({ punkte: linie(hilfsstrahl(a, "mitte")), stil: "mitte", animiert: false, name: HILFS_NAME.mitte });
  }
  (o.einfall ?? []).forEach((e, i) => {
    const w = hilfsstrahl(a, e);
    aus.push({
      punkte: o.einfallVoll ? linie(w) : w.punkte.slice(0, 2),
      stil: "einfall",
      animiert: o.einfallVoll,
      name: EINFALL_NAMEN[i] ?? "",
    });
  });
  return aus;
}

/** Ob der Brennpunktstrahl von der Spitze die Linse trifft (sonst zeichnet die Box ihn nicht). */
export const trifftLinse = (a: LinsenAnordnung): boolean =>
  a.g > a.f + 1e-9 && (hoeheVon(a) * a.f) / (a.g - a.f) < HALB - 0.1;

export interface AugenOptionen {
  strahlen: boolean;
  bildpunkt: boolean;
  parallelHilfe: boolean;
  mitteHilfe: boolean;
}

/** Die Linien und die Stelle des Bildpunkts für das Auge. */
export function augenLinien(a: AugenAnordnung, o: AugenOptionen): { linien: Linie[]; punkt: V | null } {
  const aus: Linie[] = [];
  let punkt: V | null = null;
  const nahe = Number.isFinite(a.g);
  if (o.strahlen) {
    const mit = augenStrahlen(a, true);
    aus.push({ punkte: mit.oben.punkte, stil: "augeEin", animiert: true });
    aus.push({ punkte: mit.unten.punkte, stil: "augeEin", animiert: true });
    if (o.bildpunkt) {
      const bild = augenBild(a);
      if (bild.real && bild.b > a.L && bild.b <= X_RECHTS) {
        // der Weg ohne Netzhaut bis zum Schnittpunkt, gepunktet
        const frei = augenStrahlen(a, false);
        for (const w of [frei.oben, frei.unten]) {
          const [q, e] = w.punkte.slice(-2) as [V, V];
          aus.push({ punkte: [cutX(q, e, a.L), cutX(q, e, bild.b)], stil: "frei", animiert: false });
        }
      }
      if (bild.real && bild.b <= X_RECHTS) {
        const frei = augenStrahlen(a, false);
        const p1 = frei.oben.punkte.slice(-2) as [V, V];
        const t = (bild.b - p1[0].x) / (p1[1].x - p1[0].x);
        punkt = v(bild.b, p1[0].y + t * (p1[1].y - p1[0].y));
      }
    }
  }
  if (o.parallelHilfe && nahe)
    // bis zur Linse waagerecht, dann durch den Brennpunkt F der Augenlinse bis zur Netzhaut
    aus.push({
      punkte: [v(-a.g, a.quelleY), v(0, a.quelleY), v(a.L, a.quelleY * (1 - a.L / a.fe))],
      stil: "parallel",
      animiert: false,
      name: HILFS_NAME.parallel,
    });
  if (o.mitteHilfe && nahe) {
    const r = a.L / a.g;
    aus.push({
      punkte: [v(-a.g, a.quelleY), v(0, 0), v(a.L, -a.quelleY * r)],
      stil: "mitte",
      animiert: false,
      name: HILFS_NAME.mitte,
    });
  }
  return { linien: aus, punkt };
}

/** Von `q` auf der Linie nach `p` nur bis zur Stelle x. */
const cutX = (q: V, p: V, x: number): V => {
  const t = (x - q.x) / (p.x - q.x);
  return v(x, q.y + t * (p.y - q.y));
};

/**
 * Der Linienzug bis dahin, wo er den Rahmen der Zeichnung verlässt (x ≤ xmax, ylo ≤ y ≤ yhi). Dort steht der Name des
 * Strahls und die Pfeilspitze, sichtbar.
 */
export function imRahmen(punkte: readonly V[], xmax: number, ylo: number, yhi: number): V[] {
  const aus: V[] = punkte.slice(0, 1);
  for (let i = 1; i < punkte.length; i++) {
    const a = punkte[i - 1] as V;
    const b = punkte[i] as V;
    const drin = (p: V) => p.x <= xmax + 1e-9 && p.y >= ylo - 1e-9 && p.y <= yhi + 1e-9;
    if (drin(b)) {
      aus.push(b);
      continue;
    }
    // der größte Anteil t der Strecke, der noch drin liegt
    let t = 1;
    if (b.x > xmax) t = Math.min(t, (xmax - a.x) / (b.x - a.x));
    if (b.y > yhi) t = Math.min(t, (yhi - a.y) / (b.y - a.y));
    if (b.y < ylo) t = Math.min(t, (ylo - a.y) / (b.y - a.y));
    aus.push(v(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t));
    return aus;
  }
  return aus;
}

/** Die Länge des längsten Wegs, der in Echtzeit läuft. */
export const gesamtWeg = (linien: readonly Linie[]): number =>
  Math.max(0, ...linien.filter((l) => l.animiert).map((l) => bahnLaenge(l.punkte)));

/** Der Weg des Lichts von der Pfeilspitze (Höhe h) durch die Linsenmitte bis zum Schirm in `s`. */
export const wegBisSchirm = (g: number, s: number, h: number): number => Math.hypot(g, h) + Math.hypot(s, (h * s) / g);
