// Rechenkern der Mondbahn: Stellung des Monds auf der Bahn, Phase von der Erde aus, Finsternisse mit der geneigten Bahn.
// Anzeige und Prüfung der Komponenten rechnen mit diesem Code. Rein und deterministisch, ohne Zufall und ohne Uhr.
//
// Der Winkel `w` ist die Stellung des Monds auf der Bahn in Grad, von oben auf die Bahn gesehen (Draufsicht, Nordpol oben).
// 0° ist Neumond (der Mond steht zwischen Erde und Sonne), 90° erstes Viertel, 180° Vollmond, 270° letztes Viertel.
// Der Mond läuft gegen den Uhrzeigersinn um die Erde. Die Sonne steht in der Zeichnung links.
import { grad, rad } from "./Licht.ts";

/** Ein Umlauf des Monds, von Neumond bis Neumond, in Tagen (gerundet). */
export const UMLAUF_TAGE = 29.5;
/** Die Zahl der Marken auf der Bahn und der Winkel zwischen zwei Marken. */
export const MARKEN = 8;
export const SCHRITT = 360 / MARKEN;
/** Die Tage, die der Mond von einer Marke zur nächsten braucht. */
export const TAGE_PRO_MARKE = UMLAUF_TAGE / MARKEN;
/** Die Neigung der Mondbahn gegen die Erdbahnebene in Grad (gerundet). */
export const NEIGUNG = 5;
/** Bis zu diesem Winkel um die Linie Sonne–Erde herum trifft der Schatten die Erde oder der Mond den Erdschatten (gerundet). */
export const GRENZE = 1.5;
/**
 * Um so viel Grad dreht sich die Linie, an der die geneigte Bahn die Erdbahnebene schneidet (die Knotenlinie), von der Sonne
 * aus gesehen in einem Monat weiter: Die Bahn behält ihre Lage im Raum, die Erde läuft um die Sonne (346,6 Tage von Knoten
 * zu Knoten).
 */
export const KNOTEN_PRO_MONAT = (360 * UMLAUF_TAGE) / 346.62;

/** Der Winkel in [0, 360). */
export const norm = (w: number): number => ((w % 360) + 360) % 360;
/** Der Winkel der Marke `i` (0 bis 7; größere Zahlen laufen weiter im Kreis). */
export const markenWinkel = (i: number): number => norm(i * SCHRITT);
/** Die nächste Marke zu einem Winkel (0 bis 7). */
export const markeVon = (w: number): number => Math.round(norm(w) / SCHRITT) % MARKEN;
/** Ob der Winkel genau auf einer Marke liegt. */
export const aufMarke = (w: number): boolean =>
  Math.abs(norm(w) - markeVon(w) * SCHRITT) < 1e-6 || Math.abs(norm(w) - 360) < 1e-6;

// ---------------------------------------------------------------------------------------------------------------
// Phasen

/** Der Anteil der Mondscheibe, der von der Erde aus hell ist: 0 (Neumond) bis 1 (Vollmond). */
export const anteil = (w: number): number => (1 - Math.cos(rad(w))) / 2;
/** Ob der Mond zunehmend ist (von Neumond bis Vollmond), von der Nordhalbkugel aus gesehen mit heller rechter Seite. */
export const zunehmend = (w: number): boolean => norm(w) > 1e-9 && norm(w) < 180 - 1e-9;
export type Seite = "neu" | "rechts" | "voll" | "links";
/** Welche Seite der Scheibe von der Nordhalbkugel aus hell ist. */
export function hellSeite(w: number): Seite {
  const n = norm(w);
  if (n < 1e-9 || n > 360 - 1e-9) return "neu";
  if (Math.abs(n - 180) < 1e-9) return "voll";
  return n < 180 ? "rechts" : "links";
}

/** Die Namen der acht Phasen an den Marken 0 bis 7. */
export const PHASENNAMEN = [
  "Neumond",
  "zunehmende Sichel",
  "zunehmender Halbmond",
  "zunehmender Dreiviertelmond",
  "Vollmond",
  "abnehmender Dreiviertelmond",
  "abnehmender Halbmond",
  "abnehmende Sichel",
] as const;
/** Der Name der Phase; zwischen zwei Marken der Name der nächsten Marke. */
export const phasenName = (w: number): string => PHASENNAMEN[markeVon(w)] as string;

/** Der Weg des hellen Teils einer Mondscheibe mit Mittelpunkt (0, 0) und Radius `r` (SVG). Leer bei Neumond. */
export function hellPfad(w: number, r: number): string {
  const n = norm(w);
  if (anteil(n) < 1e-9) return "";
  if (anteil(n) > 1 - 1e-9) return `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;
  const links = n > 180;
  const e = links ? 360 - n : n; // abnehmend ist das Spiegelbild von zunehmend
  const t = r * Math.cos(rad(e)); // wie weit die Grenze von hell und dunkel nach rechts liegt
  const rand = links ? 0 : 1;
  const innen =
    Math.abs(t) < 1e-9 ? `L0 ${-r}` : `A${Math.abs(t)} ${r} 0 0 ${(t > 0 ? 0 : 1) ^ (links ? 1 : 0)} 0 ${-r}`;
  return `M0 ${-r}A${r} ${r} 0 0 ${rand} 0 ${r}${innen}Z`;
}

/** Der Ort des Monds in der Draufsicht: Erde im Mittelpunkt (0, 0), Sonne links, y nach unten (wie in SVG). */
export const bahnPunkt = (w: number, radius: number): { x: number; y: number } => ({
  x: -radius * Math.cos(rad(w)),
  y: radius * Math.sin(rad(w)),
});

/** Die Tage seit Neumond bei einer Stellung. */
export const tageSeit = (w: number): number => (norm(w) / 360) * UMLAUF_TAGE;
/** Die Stellung nach `tage` Tagen. */
export const nachTagen = (w: number, tage: number): number => norm(w + (tage / UMLAUF_TAGE) * 360);
/** Die ganze Zahl der Marken, die der Mond in `tage` Tagen weiterläuft. */
export const markenNach = (tage: number): number => Math.round(tage / TAGE_PRO_MARKE);

/**
 * Die Stellung bei Echtzeit: Die Vorführung läuft in `MS_PRO_MARKE` Millisekunden von einer Marke zur nächsten (eine
 * Marke je Sekunde), von `von` bis `bis` (Grad, `bis` ≥ `von`), und bleibt dann stehen.
 */
export const MS_PRO_MARKE = 1000;
export const lageBei = (ms: number, von: number, bis: number): number =>
  Math.min(bis, von + (Math.max(0, ms) / MS_PRO_MARKE) * SCHRITT);
/** Wie lange die Vorführung von `von` bis `bis` dauert, in ms. */
export const dauerVon = (von: number, bis: number): number => ((bis - von) / SCHRITT) * MS_PRO_MARKE;

// ---------------------------------------------------------------------------------------------------------------
// Finsternisse mit der geneigten Bahn

/**
 * Der Winkel der Knotenlinie zur Richtung der Sonne in Grad, `monate` Monate nach einem Neumond, der genau am Knoten liegt,
 * wenn der Mond bei `w` steht.
 */
export const knotenWinkel = (monate: number, w: number): number => KNOTEN_PRO_MONAT * (monate + norm(w) / 360);

/** Wie hoch der Mond über der Erdbahnebene steht, als Winkel in Grad von der Erde aus (negativ: darunter). */
export const hoeheGrad = (w: number, monate: number): number =>
  grad(Math.asin(Math.sin(rad(NEIGUNG)) * Math.sin(rad(w - knotenWinkel(monate, w)))));

export type Finsternis = "sonne" | "mond" | "keine";
/**
 * Ob bei dieser Stellung eine Finsternis entsteht: Der Mond liegt höchstens `GRENZE` Grad neben der Linie Sonne–Erde
 * (Sonnenfinsternis) oder neben ihrer Verlängerung hinter der Erde (Mondfinsternis).
 */
export function finsternis(w: number, monate: number): Finsternis {
  const b = rad(hoeheGrad(w, monate));
  const c = Math.cos(b) * Math.cos(rad(w));
  const g = Math.cos(rad(GRENZE));
  if (c >= g) return "sonne";
  if (-c >= g) return "mond";
  return "keine";
}

// ---------------------------------------------------------------------------------------------------------------
// Wo auf der Erde: Kern- und Halbschatten des Monds, Nachtseite

/** Radien in Bildpunkten der Erdscheibe (Erde = 70): der Halbschatten ist maßstabsgetreu etwa halb so breit wie die Erde, der Kernschatten viel zu groß gezeichnet. */
export const ERDE_R = 70;
export const KERN_R = 6;
export const HALB_R = 36;
export type Schatten = "kern" | "halb" | "keiner";
/** In welchem Schatten ein Punkt der Erdscheibe liegt, wenn der Mondschatten bei (sx, sy) liegt. */
export function mondSchatten(x: number, y: number, sx: number, sy: number): Schatten {
  const d = Math.hypot(x - sx, y - sy);
  return d <= KERN_R ? "kern" : d <= HALB_R ? "halb" : "keiner";
}
/** Ob ein Ort an der Erdoberfläche, dessen Lot unter dem Winkel `lot` (Grad, 0 = rechts, gegen den Uhrzeigersinn) steht, den Mond hinter der Erde sieht: Er liegt auf der Nachtseite. */
export const siehtVollmond = (lot: number): boolean => Math.cos(rad(lot)) > 0;
