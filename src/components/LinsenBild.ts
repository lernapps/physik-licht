// Die Linien, die Linsenbox.vue zeichnet: Strahlen aus Linsen.ts (`verfolge`), ohne Anzeige. Rein und deterministisch.
import { v } from "./Licht.ts";
import type { V } from "./Licht.ts";
import {
  GEGENSTAND,
  X_RECHTS,
  augenBild,
  augenStrahlen,
  bahnLaenge,
  hilfsstrahl,
  linie,
  linsenElemente,
  oeffnung,
} from "./Linsen.ts";
import type { AugenAnordnung, Hilfsstrahl, LinsenAnordnung } from "./Linsen.ts";
import { verfolge } from "./Licht.ts";

export type Stil = "parallel" | "mitte" | "brenn" | "rand" | "einfall" | "frei" | "augeEin";
export interface Linie {
  punkte: V[];
  stil: Stil;
  /** Läuft nach „Prüfen“ in Echtzeit; sonst steht die Linie von Anfang an da. */
  animiert: boolean;
}

export interface LinsenOptionen {
  /** Die drei Hilfsstrahlen ganz, als Ergebnis. */
  strahlen: boolean;
  /** Die Strahlen von der Spitze durch den Rand der Linse bis zum Schirm. */
  rand: boolean;
  /** Hilfen zum Stellen: der Parallelstrahl bis zur Linse, der Mittelpunktstrahl ganz. */
  parallelHilfe: boolean;
  mitteHilfe: boolean;
  /** Ein Strahl, der nur bis zur Linse gezeigt wird; nach „Prüfen“ ganz. */
  einfall?: Hilfsstrahl | undefined;
  einfallVoll: boolean;
}

export function linsenLinien(a: LinsenAnordnung, o: LinsenOptionen): Linie[] {
  const aus: Linie[] = [];
  if (o.strahlen)
    for (const w of ["parallel", "mitte", "brenn"] as const)
      aus.push({ punkte: linie(hilfsstrahl(a, w)), stil: w, animiert: true });
  else {
    if (o.parallelHilfe)
      aus.push({ punkte: hilfsstrahl(a, "parallel").punkte.slice(0, 2), stil: "parallel", animiert: false });
    if (o.mitteHilfe) aus.push({ punkte: linie(hilfsstrahl(a, "mitte")), stil: "mitte", animiert: false });
  }
  if (o.einfall) {
    const w = hilfsstrahl(a, o.einfall);
    aus.push({ punkte: o.einfallVoll ? linie(w) : w.punkte.slice(0, 2), stil: "einfall", animiert: o.einfallVoll });
  }
  if (o.rand && a.s !== null) {
    const ope = oeffnung(a);
    for (const y of [ope.hi, ope.lo]) {
      const ziel = Math.max(-3.4, Math.min(3.4, y));
      const w = verfolge(v(-a.g, GEGENSTAND), v(a.g, ziel - GEGENSTAND), linsenElemente(a, true, false), 30);
      aus.push({ punkte: linie(w), stil: "rand", animiert: true });
    }
  }
  return aus;
}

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
        // der Weg hinter der Netzhaut bis zum Schnittpunkt, gestrichelt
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
    aus.push({ punkte: [v(-a.g, a.quelleY), v(0, a.quelleY)], stil: "parallel", animiert: false });
  if (o.mitteHilfe && nahe) {
    const r = a.L / a.g;
    aus.push({ punkte: [v(-a.g, a.quelleY), v(0, 0), v(a.L, -a.quelleY * r)], stil: "mitte", animiert: false });
  }
  return { linien: aus, punkt };
}

/** Von `q` auf der Linie nach `p` nur bis zur Stelle x. */
const cutX = (q: V, p: V, x: number): V => {
  const t = (x - q.x) / (p.x - q.x);
  return v(x, q.y + t * (p.y - q.y));
};

/** Die Länge des längsten Wegs, der in Echtzeit läuft. */
export const gesamtWeg = (linien: readonly Linie[]): number =>
  Math.max(0, ...linien.filter((l) => l.animiert).map((l) => bahnLaenge(l.punkte)));

/** Der Weg des Lichts von der Pfeilspitze durch die Linsenmitte bis zum Schirm in `s`. */
export const wegBisSchirm = (g: number, s: number): number =>
  Math.hypot(g, GEGENSTAND) + Math.hypot(s, (GEGENSTAND * s) / g);
