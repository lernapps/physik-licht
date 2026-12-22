// Die Zeichnung der Schattenbox als Liste einfacher Formen in cm-Koordinaten (y nach oben). Schattenbox.vue setzt sie in
// SVG um. Rein: dieselben Props und derselbe Fortschritt `t` ergeben dieselbe Zeichnung.
import { einheit, laenge, minus, mal, plus, v, verfolge, zahl, zufall } from "./Licht.ts";
import type { V } from "./Licht.ts";
import {
  BALL,
  BUENDEL,
  HOCH,
  augenSzene,
  ballHell,
  ballRand,
  blendenSzene,
  blendenWand,
  bereiche,
  buchstabe,
  buendelEnde,
  flaecheSzene,
  intervall,
  kuerze,
  lichtweg,
  nebelSzene,
  schattenSzeneBei,
  siehtBall,
  spiegelRichtung,
  strahlZu,
} from "./Schatten.ts";
import type { BoxProps, Zeige } from "./Schatten.ts";

export type Stil = "strahl" | "strich" | "duenn" | "hilfs" | "wand" | "gitter" | "bank" | "tick";
export interface Linie {
  art: "linie";
  a: V;
  b: V;
  stil: Stil;
}
export interface Ellipse {
  art: "ellipse";
  c: V;
  rx: number;
  ry: number;
  fuellung: "leer" | "voll" | "strich";
}
export interface Pfad {
  art: "pfad";
  punkte: V[];
  /** voll: dunkel (kein Licht); hell: hellgrau (Halbschatten); grau: Gegenstand; schraffur: Muster. */
  fuellung: "leer" | "voll" | "schraffur" | "hell" | "grau";
}
export interface Text {
  art: "text";
  p: V;
  text: string;
  anker: "start" | "middle" | "end";
}
export type Teil = Linie | Ellipse | Pfad | Text;
export interface Zeichnung {
  teile: Teil[];
  /** Höhe der Zeichnung über der Bank in cm und Platz darunter für die Skala. */
  hoch: number;
  boden: number;
}

/** Schriftgröße im SVG (viewBox-Breite 352): bei 360 px Seitenbreite sind das 11,3 px. */
export const SCHRIFT = 13.5;
const FS = SCHRIFT / 10;
/** Mittlere Breite eines Zeichens in cm (Schrift ohne Serifen). */
const ZEICHEN = 0.58 * FS;
/** Oben und unten ragt die Zeichnung um diesen Rand (cm) über die Maße hinaus. */
export const RAND_OBEN = 2.4;
export interface Rechteck {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
/** Das Rechteck, das ein Text in der Zeichnung einnimmt (cm). */
export function textRect(t: Text): Rechteck {
  const w = t.text.length * ZEICHEN;
  const x0 = t.anker === "start" ? t.p.x : t.anker === "end" ? t.p.x - w : t.p.x - w / 2;
  return { x0, x1: x0 + w, y0: t.p.y - 0.15 * FS, y1: t.p.y + 0.78 * FS };
}
const schneidet = (a: Rechteck, b: Rechteck, rand = 0.05): boolean =>
  a.x0 < b.x1 + rand && b.x0 < a.x1 + rand && a.y0 < b.y1 + rand && b.y0 < a.y1 + rand;
/** Ob die Strecke `a`–`b` das Rechteck trifft (Liang-Barsky). */
function streckeTrifft(a: V, b: V, r: Rechteck): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const grenzen: [number, number][] = [
    [-dx, a.x - r.x0],
    [dx, r.x1 - a.x],
    [-dy, a.y - r.y0],
    [dy, r.y1 - a.y],
  ];
  for (const [p, q] of grenzen) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const u = q / p;
      if (p < 0) {
        if (u > t1) return false;
        if (u > t0) t0 = u;
      } else {
        if (u < t0) return false;
        if (u < t1) t1 = u;
      }
    }
  }
  return t0 <= t1;
}
const STOERT = new Set<Stil>(["strahl", "strich", "wand", "duenn", "hilfs", "bank"]);
/** Wie sehr ein Text an dieser Stelle stört: andere Texte und Kreise zählen schwer, Linien leicht. */
function stoerung(teile: readonly Teil[], r: Rechteck, hoch: number, boden: number): number {
  let n = 0;
  if (r.x0 < -2.4 || r.x1 > 32.8 || r.y1 > hoch + RAND_OBEN || r.y0 < -boden) n += 50;
  for (const t of teile) {
    if (t.art === "text") {
      if (schneidet(r, textRect(t), 0.3)) n += 10;
    } else if (t.art === "ellipse") {
      if (schneidet(r, { x0: t.c.x - t.rx, x1: t.c.x + t.rx, y0: t.c.y - t.ry, y1: t.c.y + t.ry }, 0.02)) n += 10;
    } else if (t.art === "linie" && STOERT.has(t.stil) && streckeTrifft(t.a, t.b, r)) {
      n += t.stil === "duenn" ? 1 : 2;
    }
  }
  return n;
}
type Kand = [V, Text["anker"]];
/** Setzt den Text an die Stelle der Liste, an der er am wenigsten stört; `optional`: ohne freie Stelle weglassen. */
function setze(
  teile: Teil[],
  hoch: number,
  boden: number,
  t: string,
  kand: Kand[],
  optional = false,
  gegen: readonly Teil[] = teile,
): void {
  let beste: Kand | undefined;
  let kosten = Infinity;
  for (const k of kand) {
    const c = stoerung(gegen, textRect({ art: "text", p: k[0], text: t, anker: k[1] }), hoch, boden);
    if (c < kosten) {
      kosten = c;
      beste = k;
    }
    if (c === 0) break;
  }
  if (beste && !(optional && kosten >= 10)) teile.push({ art: "text", p: beste[0], text: t, anker: beste[1] });
}
/** Orte für den Namen einer Lampe: darüber, darunter, rechts, links. */
const lampenOrte = (c: V): Kand[] => [
  [v(c.x, c.y + 1.9), "middle"],
  [v(c.x, c.y - 2.9), "middle"],
  [mitte(v(c.x + 2.3, c.y)), "start"],
  [mitte(v(c.x - 2.3, c.y)), "end"],
];
/** Orte für den Buchstaben eines Auges oder einer Marke: rechts, darüber, darunter, links. */
const augenOrte = (c: V): Kand[] => [
  [mitte(v(c.x + 2.1, c.y)), "start"],
  [v(c.x, c.y + 1.9), "middle"],
  [v(c.x, c.y - 2.7), "middle"],
  [mitte(v(c.x - 2.1, c.y)), "end"],
];

const linie = (a: V, b: V, stil: Stil): Linie => ({ art: "linie", a, b, stil });
const text = (p: V, t: string, anker: Text["anker"] = "middle"): Text => ({ art: "text", p, text: t, anker });
const kreis = (c: V, r: number, fuellung: Ellipse["fuellung"] = "leer"): Ellipse => ({
  art: "ellipse",
  c,
  rx: r,
  ry: r,
  fuellung,
});
/** Die Grundlinie eines Textes liegt etwas unter der Mitte, damit er auf einer Höhe mittig sitzt. */
const mitte = (p: V): V => v(p.x, p.y - 0.43);

/** Ein Linienzug als Strecken, bei Bedarf mit Pfeilspitze am Ende. */
function zug(t: Teil[], punkte: V[], stil: Stil, pfeil = false): void {
  for (let i = 1; i < punkte.length; i++) t.push(linie(punkte[i - 1] as V, punkte[i] as V, stil));
  if (pfeil && punkte.length >= 2) t.push(pfeilspitze(punkte[punkte.length - 2] as V, punkte[punkte.length - 1] as V));
}
function pfeilspitze(a: V, b: V): Pfad {
  const u = einheit(minus(b, a));
  const n = v(-u.y, u.x);
  const rueck = plus(b, mal(u, -0.9));
  return { art: "pfad", punkte: [b, plus(rueck, mal(n, 0.38)), plus(rueck, mal(n, -0.38))], fuellung: "voll" };
}
/** Ein Strahl, der nach dem Bruchteil `t` seiner Länge aufhört; die Pfeilspitze erscheint, wenn er ganz da ist. */
function strahl(teile: Teil[], punkte: V[], t: number, stil: Stil = "strahl", pfeil = false): void {
  zug(teile, kuerze(punkte, t), stil, pfeil && t >= 0.999);
}

function lampe(teile: Teil[], c: V, an: boolean): void {
  teile.push(kreis(c, 0.7, an ? "voll" : "leer"));
  if (!an) return;
  for (let i = 0; i < 8; i++) {
    const r = v(Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4));
    teile.push(linie(plus(c, mal(r, 1.0)), plus(c, mal(r, 1.6)), "duenn"));
  }
}
function auge(teile: Teil[], c: V): void {
  teile.push({ art: "ellipse", c, rx: 1.3, ry: 0.85, fuellung: "leer" });
  teile.push(kreis(c, 0.4, "voll"));
}

/** Gitter in cm mit Zahlen an der linken Seite und Skala der Bank. */
function raster(teile: Teil[], hoch: number, breite = 31): void {
  for (let y = 1; y <= hoch; y++) teile.push(linie(v(0, y), v(breite, y), "gitter"));
  for (let y = 2; y <= hoch; y += 2) teile.push(text(mitte(v(-0.6, y)), String(y), "end"));
  teile.push(...bank(breite));
}
function bank(breite = 31): Teil[] {
  const t: Teil[] = [linie(v(0, 0), v(breite, 0), "bank")];
  const ende = Math.floor(breite - 1);
  for (let x = 0; x <= ende; x++) t.push(linie(v(x, 0), v(x, x % 5 === 0 ? -0.7 : -0.35), "duenn"));
  // die letzte Zahl fällt weg, wenn sie dem „cm“ zu nahe kommt
  for (let x = 0; x <= ende; x += 5) if (breite - x >= 2.5) t.push(text(v(x, -1.75), String(x)));
  t.push(text(v(breite - 0.1, -1.75), "cm", "start"));
  return t;
}

// ---------------------------------------------------------------------------------------------------------------
// Bruchstelle: ein Stück der Bank fehlt in der Zeichnung, links und rechts davon ist alles maßstäblich

/** So breit (cm) ist die Lücke der Bruchstelle in der Zeichnung. */
export const LUECKE = 2;
export interface Bruch {
  von: number;
  bis: number;
}
export const bruchVon = (p: BoxProps): Bruch | undefined =>
  p.bruchVon !== undefined && p.bruchBis !== undefined && p.bruchBis > p.bruchVon
    ? { von: p.bruchVon, bis: p.bruchBis }
    : undefined;
/** Wo ein Ort `x` (cm, wirklich) in der Zeichnung liegt; in der Lücke: `undefined`. */
export function bx(b: Bruch | undefined, x: number): number | undefined {
  if (!b || x <= b.von + 1e-9) return x;
  if (x >= b.bis - 1e-9) return x - (b.bis - b.von) + LUECKE;
  return undefined;
}
const zeigeV = (b: Bruch, p: V): V | undefined => {
  const x = bx(b, p.x);
  return x === undefined ? undefined : v(x, p.y);
};
/** Das Stück der Strecke a–b mit lo ≤ x ≤ hi, oder `undefined`. */
function stueck(a: V, b: V, lo: number, hi: number): [V, V] | undefined {
  const dx = b.x - a.x;
  if (Math.abs(dx) < 1e-12) return a.x >= lo - 1e-9 && a.x <= hi + 1e-9 ? [a, b] : undefined;
  let t0 = (lo - a.x) / dx;
  let t1 = (hi - a.x) / dx;
  if (t0 > t1) [t0, t1] = [t1, t0];
  t0 = Math.max(0, t0);
  t1 = Math.min(1, t1);
  if (t0 > t1 - 1e-9) return undefined;
  const at = (t: number): V => v(a.x + dx * t, a.y + (b.y - a.y) * t);
  return [at(t0), at(t1)];
}
/** Eine Linie in wirklichen Maßen als Stücke in der Zeichnung mit Bruchstelle. */
export function brichLinie(l: Linie, b: Bruch): Linie[] {
  const aus: Linie[] = [];
  for (const [lo, hi] of [
    [-Infinity, b.von],
    [b.bis, Infinity],
  ] as const) {
    const s = stueck(l.a, l.b, lo, hi);
    if (!s) continue;
    const a = zeigeV(b, s[0]);
    const e = zeigeV(b, s[1]);
    if (a && e && (Math.abs(a.x - e.x) > 1e-9 || Math.abs(a.y - e.y) > 1e-9 || l.a.x === l.b.x))
      aus.push({ ...l, a, b: e });
  }
  return aus;
}
/** Die Zeichnung in wirklichen Maßen mit Bruchstelle: was in der Lücke liegt, fällt weg; dazu das Zeichen ≈ auf der Bank. */
function brich(z: Zeichnung, b: Bruch): Zeichnung {
  const teile: Teil[] = [];
  for (const t of z.teile) {
    if (t.art === "linie") teile.push(...brichLinie(t, b));
    else if (t.art === "text") {
      const p = zeigeV(b, t.p);
      // Zahlen der Skala dicht an der Bruchstelle fallen weg, sonst stoßen sie an die Striche
      const anBank = t.p.y < -1;
      if (p && !(anBank && (Math.abs(t.p.x - b.von) < 1.6 || Math.abs(t.p.x - b.bis) < 1.6))) teile.push({ ...t, p });
    } else if (t.art === "ellipse") {
      const c = zeigeV(b, t.c);
      if (c) teile.push({ ...t, c });
    } else {
      const punkte = t.punkte.map((q) => zeigeV(b, q));
      if (punkte.every((q) => q !== undefined)) teile.push({ ...t, punkte: punkte as V[] });
    }
  }
  for (const dx of [0.6, 1.4]) teile.push(linie(v(b.von + dx - 0.35, -0.8), v(b.von + dx + 0.35, 0.8), "bank"));
  return { ...z, teile };
}
/** Marken mit Buchstaben am Schirm: liegen zwei zu dicht, rücken die Buchstaben auseinander und eine dünne Linie führt zur Marke. */
function marken(teile: Teil[], x: number, hoehen: readonly number[], seite: 1 | -1, mitHoehe = false): void {
  const lage = hoehen.map((h, i) => ({ h, i, y: h })).sort((a, b) => a.h - b.h);
  for (let k = 1; k < lage.length; k++) lage[k]!.y = Math.max(lage[k]!.y, lage[k - 1]!.y + 1.4);
  const ueber = (lage[lage.length - 1]?.y ?? 0) - 12.4;
  if (ueber > 0) {
    for (const m of lage) m.y -= ueber;
    for (let k = lage.length - 2; k >= 0; k--) lage[k]!.y = Math.min(lage[k]!.y, lage[k + 1]!.y - 1.4);
  }
  for (const m of lage) {
    teile.push(linie(v(x, m.h), v(x + seite * 0.9, m.h), "strahl"));
    if (Math.abs(m.y - m.h) > 0.05) teile.push(linie(v(x + seite * 0.9, m.h), v(x + seite * 1.6, m.y), "duenn"));
    const name = mitHoehe ? `${buchstabe(m.i)}: ${zahl(m.h)} cm` : buchstabe(m.i);
    teile.push(text(mitte(v(x + seite * 2.0, m.y)), name, seite > 0 ? "start" : "end"));
  }
}
const zeigt = (p: BoxProps, k: Zeige) => (p.zeigen ?? []).includes(k);

// ---------------------------------------------------------------------------------------------------------------
// Blenden

function blenden(p: BoxProps, t: number): Zeichnung {
  const s = blendenSzene(p);
  const teile: Teil[] = [];
  const b = bruchVon(p);
  raster(teile, 12, b ? s.schirmX + 4 : 31);
  teile.push(linie(v(s.schirmX, 0), v(s.schirmX, HOCH - 0.2), "wand"));
  marken(teile, s.schirmX, p.marken ?? [], 1, b !== undefined);
  if (p.zielY !== undefined) {
    teile.push(linie(v(s.schirmX, p.zielY), v(s.schirmX + 0.9, p.zielY), "strahl"));
    teile.push(text(mitte(v(s.schirmX + 1.3, p.zielY)), `Ziel ${zahl(p.zielY)} cm`, "start"));
  }
  s.blenden.forEach((b, i) => {
    for (const e of blendenWand(b)) if (e.art === "wand") teile.push(linie(e.a, e.b, "wand"));
    // mehrere Blenden tragen ihre Nummer (die Frage sagt „Blende 2“), eine einzelne heißt „Blende“
    if (s.blenden.length > 1) teile.push(text(v(b.x, HOCH + 0.4), String(i + 1)));
    else if (zeigt(p, "namen")) teile.push(text(v(b.x, HOCH + 0.4), "Blende"));
  });
  lampe(teile, s.lampe, true);
  const b0 = s.blenden[0] as { x: number; loch: number };
  // das Licht: ein Fächer, was die Blende trifft, bleibt hängen; nur der Strahl durchs Loch läuft weiter
  const licht = (u: number): Teil[] => {
    const aus: Teil[] = [];
    for (const y of [1, 3, 5, 7, 9, 11]) {
      if (Math.abs(y - b0.loch) < 1) continue;
      strahl(aus, strahlZu(s, v(b0.x, y)).punkte, u, "duenn");
    }
    const w = lichtweg(s);
    strahl(aus, w.punkte, u, "strahl", true);
    const ende = w.punkte[w.punkte.length - 1] as V;
    if (w.ende === "schirm" && u >= 0.999) aus.push(kreis(ende, 0.5, "voll"));
    return aus;
  };
  const w = lichtweg(s);
  const ende = w.punkte[w.punkte.length - 1] as V;
  if (zeigt(p, "strahl")) teile.push(...licht(t));
  if (zeigt(p, "eigener") && p.tipp !== undefined) {
    // der Weg, den die Lernenden angenommen haben: von der Lampe zum Loch und von dort zur gewählten Marke
    strahl(teile, [s.lampe, v(b0.x, b0.loch), v(s.schirmX, p.tipp)], t, "hilfs", true);
  }
  // mit Bruchstelle: erst umrechnen, dann beschriften, damit die Namen in der Zeichnung frei liegen
  const D = (x: number): number => (b ? (bx(b, x) ?? x) : x);
  let fertig: Teil[] = b ? brich({ teile, hoch: HOCH, boden: 3 }, b).teile : teile;
  if (b) {
    // mit Bruchstelle stehen die Orte von Lampe, Blenden und Schirm als Zahl unter der Bank; Skalenzahlen daneben fallen weg
    const orte = [s.lampe.x, ...s.blenden.map((bl) => bl.x), s.schirmX].map((x) => ({ x, z: D(x) }));
    fertig = fertig.filter(
      (t) => !(t.art === "text" && t.p.y < -1 && t.text !== "cm" && orte.some((o) => Math.abs(o.z - t.p.x) < 3.2)),
    );
    for (const o of orte) fertig.push(text(v(o.z, -1.75), String(o.x)));
  }
  const lichtZ = (): Teil[] => (b ? brich({ teile: licht(1), hoch: HOCH, boden: 3 }, b).teile : licht(1));
  if (zeigt(p, "namen")) {
    // die Namen suchen sich einen freien Platz, auch wenn das Licht erst später erscheint; die Höhen stehen an der
    // Zeichnung, am Loch und an der Lampe, damit niemand zwischen Gitterlinien schätzen muss
    const mitLicht = (): Teil[] => [...fertig, ...lichtZ()];
    const P = (name: string, kand: Kand[]) => setze(fertig, HOCH, 3, name, kand, false, mitLicht());
    for (const bl of s.blenden) {
      const x = D(bl.x);
      P(`${zahl(bl.loch)} cm`, [
        [mitte(v(x + 0.5, bl.loch)), "start"],
        [mitte(v(x - 0.5, bl.loch)), "end"],
        [mitte(v(x + 0.5, bl.loch + 1.2)), "start"],
        [mitte(v(x - 0.5, bl.loch + 1.2)), "end"],
        [mitte(v(x + 0.5, bl.loch - 1.2)), "start"],
        [mitte(v(x - 0.5, bl.loch - 1.2)), "end"],
      ]);
    }
    const l = s.lampe;
    const rund = [
      [v(l.x, l.y - 2.9), "middle"],
      [v(l.x, l.y + 1.9), "middle"],
      [mitte(v(l.x + 2.3, l.y)), "start"],
      [v(l.x + 1.4, l.y - 2.4), "start"],
      [v(l.x + 1.4, l.y + 1.6), "start"],
      [v(l.x + 1.4, l.y - 3.8), "start"],
      [v(l.x + 1.4, l.y + 3.0), "start"],
    ] as Kand[];
    P(`${zahl(l.y)} cm`, rund);
    P("Lampe", [rund[1] as Kand, rund[0] as Kand, ...rund.slice(2)]);
    const sx = D(s.schirmX);
    if (zeigt(p, "strahl") && w.ende === "schirm" && t >= 0.999)
      fertig.push(text(mitte(v(sx - 0.9, ende.y + 0.9)), "Fleck", "end"));
    P("Schirm", [
      [v(sx - 0.2, HOCH + 0.4), "start"],
      [v(sx, HOCH + 0.4), "middle"],
      [v(sx + 0.2, HOCH + 0.4), "end"],
    ]);
  }
  return { teile: fertig, hoch: HOCH, boden: 3 };
}

/** Die gepunktete Gerade des Lineals durch Lampe und Loch bis über den Schirm. */
export function lineal(p: BoxProps): Linie {
  const s = blendenSzene(p);
  const b = s.blenden[0] as { x: number; loch: number };
  const d = einheit(minus(v(b.x, b.loch), s.lampe));
  const l = (s.schirmX - s.lampe.x) / Math.max(d.x, 1e-6);
  return linie(s.lampe, plus(s.lampe, mal(d, l)), "hilfs");
}

// ---------------------------------------------------------------------------------------------------------------
// Schatten

function schatten(p: BoxProps, t: number): Zeichnung {
  const s = schattenSzeneBei(p, p.nachLampeX || p.nachLampe2Y || p.nachSchirmX || p.nachGegenstandX ? t : 0);
  const teile: Teil[] = [];
  raster(teile, 12);
  teile.push(linie(v(s.sx, 0), v(s.sx, HOCH - 0.2), "wand"));
  teile.push({
    art: "pfad",
    punkte: [v(s.gx - 0.3, s.von), v(s.gx + 0.3, s.von), v(s.gx + 0.3, s.bis), v(s.gx - 0.3, s.bis)],
    fuellung: "grau",
  });
  s.lampen.forEach((l) => lampe(teile, l, true));
  if (zeigt(p, "grenzen")) {
    // beide Lampen: durchgezogene Strahlen; welche Lampe, sagt die Nummer an der Lampe
    for (const l of s.lampen) for (const y of intervall(l, s)) teile.push(linie(l, v(s.sx, y), "strahl"));
  }
  if (zeigt(p, "wohin") && t < 0.001) {
    // gepunktet: wohin die Lampen oder der Schirm gleich rücken (ohne zu zeigen, was dann geschieht)
    s.lampen.forEach((l, i) => {
      const ziel = v(p.nachLampeX || l.x, i === 1 && p.nachLampe2Y ? p.nachLampe2Y : l.y);
      if (Math.abs(ziel.x - l.x) + Math.abs(ziel.y - l.y) < 0.01) return;
      teile.push(linie(l, ziel, "hilfs"));
      teile.push({ art: "ellipse", c: ziel, rx: 0.7, ry: 0.7, fuellung: "strich" });
      setze(teile, HOCH, 3, "danach", [
        [v(ziel.x + 1.0, ziel.y + 0.6), "start"],
        [v(ziel.x + 1.0, ziel.y - 1.6), "start"],
        [v(ziel.x, ziel.y + 1.2), "middle"],
        [v(ziel.x, ziel.y - 2.2), "middle"],
      ]);
    });
    if (p.nachSchirmX) {
      teile.push(linie(v(p.nachSchirmX, 0), v(p.nachSchirmX, HOCH - 0.2), "hilfs"));
      teile.push(text(v(p.nachSchirmX, HOCH + 0.5), "danach"));
      teile.push(linie(v(s.sx, 0.8), v(p.nachSchirmX, 0.8), "hilfs"));
    }
  }
  if (zeigt(p, "bereiche")) {
    const b = bereiche(s);
    for (const [a, c] of b.halb)
      teile.push({
        art: "pfad",
        punkte: [v(s.sx, a), v(s.sx + 1, a), v(s.sx + 1, c), v(s.sx, c)],
        fuellung: "hell",
      });
    if (b.kern)
      teile.push({
        art: "pfad",
        punkte: [v(s.sx, b.kern[0]), v(s.sx + 1, b.kern[0]), v(s.sx + 1, b.kern[1]), v(s.sx, b.kern[1])],
        fuellung: "voll",
      });
  }
  marken(teile, s.sx + 1.1, p.marken ?? [], 1);
  if (zeigt(p, "namen")) {
    const P = (name: string, kand: Kand[], optional = false) => setze(teile, HOCH, 3, name, kand, optional);
    s.lampen.forEach((l, i) =>
      s.lampen.length > 1
        ? P(String(i + 1), [
            [v(l.x + 1.2, l.y + 0.9), "start"],
            [v(l.x + 1.2, l.y - 1.9), "start"],
            [v(l.x - 1.4, l.y + 0.9), "end"],
          ])
        : P("Lampe", lampenOrte(l)),
    );
    P("Schirm", [
      [v(s.sx, HOCH + 0.5), "middle"],
      [v(s.sx + 1.6, 12.2), "start"],
    ]);
    P("Gegenstand", [
      [v(s.gx, HOCH + 0.5), "middle"],
      [mitte(v(s.gx + 0.8, s.bis + 0.8)), "start"],
      [mitte(v(s.gx - 0.8, s.bis + 0.8)), "end"],
    ]);
    if (zeigt(p, "bereiche")) {
      const b = bereiche(s);
      const mittig = (a: number, c: number): Kand[] => [[mitte(v(s.sx + 1.6, (a + c) / 2)), "start"]];
      if (b.kern) P(s.lampen.length > 1 ? "Kernschatten" : "Schatten", mittig(b.kern[0], b.kern[1]));
      for (const [a, c] of b.halb) P("Halbschatten", mittig(a, c), true);
    }
  }
  return { teile, hoch: HOCH, boden: 3 };
}

// ---------------------------------------------------------------------------------------------------------------
// Sehen

function sehenEinstieg(p: BoxProps): Zeichnung {
  const teile: Teil[] = bank(31).slice(0, 1);
  const an = p.lichtAn ?? true;
  const ballDa = p.ballDa ?? true;
  const lamp = v(3, 8.5);
  const ball = v(16, BALL);
  const eye = v(28, 8.5);
  lampe(teile, lamp, an);
  teile.push(text(v(lamp.x, lamp.y + 2.0), an ? "Lampe an" : "Lampe aus"));
  auge(teile, eye);
  teile.push(text(v(eye.x, eye.y - 2.2), "Auge"));
  if (ballDa) {
    teile.push(kreis(ball, BALL));
    teile.push(text(v(ball.x, -1.7), "Ball"));
  }
  if (an) {
    zug(teile, [plus(lamp, v(0.9, 0)), minus(eye, v(1.5, 0))], "strahl", true);
    if (ballDa) {
      // Licht von der Lampe trifft den Ball; der Ball wirft es in alle Richtungen zurück, ein Teil kommt ins Auge
      const p0 = ballRand(ball, v((lamp.x + eye.x) / 2, 8));
      for (const dy of [-1.2, 1.2]) {
        const q = ballRand(ball, v(lamp.x, lamp.y + dy * 3));
        zug(teile, [plus(lamp, mal(einheit(minus(q, lamp)), 0.9)), q], "duenn", true);
      }
      zug(teile, [plus(lamp, mal(einheit(minus(p0, lamp)), 0.9)), p0], "strahl", true);
      zug(teile, [p0, minus(eye, mal(einheit(minus(eye, p0)), 1.5))], "strahl", true);
      const n = einheit(minus(p0, ball));
      for (const grad of [-62, -32, 38]) {
        const r = (grad * Math.PI) / 180;
        const d = v(n.x * Math.cos(r) - n.y * Math.sin(r), n.x * Math.sin(r) + n.y * Math.cos(r));
        zug(teile, [p0, plus(p0, mal(d, 4))], "duenn", true);
      }
    }
  }
  return { teile, hoch: 11, boden: 2 };
}

/** Eine kleine Zeichnung: Weg des Lichts zwischen Quelle, Ding und Auge. */
function sehenWeg(p: BoxProps): Zeichnung {
  const code = p.weg ?? "QDA";
  const teile: Teil[] = [linie(v(0, 0), v(31, 0), "bank")];
  const q = v(4, 4.6);
  const d = v(16, p.spiegel ? 0.7 : BALL);
  const a = v(28, 4.6);
  lampe(teile, q, true);
  teile.push(text(v(q.x, q.y - 3.0), p.quelle ?? "Lampe"));
  if (p.spiegel) {
    teile.push(linie(v(d.x - 2.2, d.y), v(d.x + 2.2, d.y), "wand"));
    teile.push(text(v(d.x, -1.7), p.ding ?? "Spiegel"));
  } else {
    teile.push(kreis(d, BALL));
    teile.push(text(v(d.x, -1.7), p.ding ?? "Ball"));
  }
  auge(teile, a);
  teile.push(text(v(a.x, a.y - 2.2), "Auge"));
  const rand = (c: V, zu: V): V => (p.spiegel ? c : ballRand(c, zu));
  const ab = (von: V, zu: V, r0: number, r1: number): V[] => {
    const u = einheit(minus(zu, von));
    return [plus(von, mal(u, r0)), minus(zu, mal(u, r1))];
  };
  const qr = 0.9;
  const ar = 1.5;
  if (code === "QDA") {
    zug(teile, ab(q, rand(d, q), qr, 0), "strahl", true);
    zug(teile, ab(rand(d, a), a, 0, ar), "strahl", true);
  } else if (code === "QA") zug(teile, ab(q, a, qr, ar), "strahl", true);
  else if (code === "AD") zug(teile, ab(a, rand(d, a), ar, 0), "strahl", true);
  else if (code === "DA") zug(teile, ab(rand(d, a), a, 0, ar), "strahl", true);
  else if (code === "QD") zug(teile, ab(q, rand(d, q), qr, 0), "strahl", true);
  else zug(teile, ab(a, q, ar, qr), "strahl", true);
  return { teile, hoch: 6, boden: 2.4 };
}

function sehenAugen(p: BoxProps, t: number): Zeichnung {
  const s = augenSzene(p);
  const teile: Teil[] = [linie(v(0, 0), v(31, 0), "bank")];
  lampe(teile, s.lampe, true);
  teile.push(kreis(s.ball, BALL));
  s.pappen.forEach((q) => teile.push(linie(q.a, q.b, "wand")));
  s.augen.forEach((e) => auge(teile, e));
  // das Licht: nur nach „Prüfen“ zu sehen, die Namen weichen ihm trotzdem schon vorher aus
  const licht = (u: number): Teil[] => {
    const aus: Teil[] = [];
    if (ballHell(s)) {
      const r0 = ballRand(s.ball, s.lampe);
      strahl(aus, [plus(s.lampe, mal(einheit(minus(r0, s.lampe)), 0.9)), r0], u, "strahl", true);
      s.augen.forEach((e, i) => {
        if (!siehtBall(s, i)) return;
        const r1 = ballRand(s.ball, e);
        strahl(aus, [r1, minus(e, mal(einheit(minus(e, r1)), 1.5))], u, "strahl", true);
      });
    } else {
      // das Licht der Lampe endet an der Pappe
      for (const q of s.pappen) {
        const richtung = minus(v(q.a.x, (q.a.y + q.b.y) / 2), s.lampe);
        const w = verfolge(
          s.lampe,
          richtung,
          s.pappen.map((x) => ({ art: "wand" as const, a: x.a, b: x.b })),
          30,
        );
        const punkte = [
          plus(s.lampe, mal(einheit(w.punkte[1] ? minus(w.punkte[1], s.lampe) : richtung), 0.9)),
          ...w.punkte.slice(1),
        ];
        strahl(aus, punkte, u, "strahl", true);
        break;
      }
    }
    return aus;
  };
  if (zeigt(p, "strahl")) teile.push(...licht(t));
  const extra = licht(1);
  const P = (name: string, kand: Kand[]) => setze(teile, 13, 1.2, name, kand, false, [...teile, ...extra]);
  P("Lampe", lampenOrte(s.lampe));
  P("Ball", [
    [v(s.ball.x, s.ball.y + 2.2), "middle"],
    [v(s.ball.x, s.ball.y - 2.6), "middle"],
  ]);
  s.pappen.forEach((q, i) => {
    const name = p.pappe2X ? `Pappe ${i + 1}` : "Pappe";
    P(name, [
      [v(q.a.x, q.b.y + 0.9), "middle"],
      [v(q.a.x, q.a.y - 1.9), "middle"],
      [mitte(v(q.a.x + 0.8, (q.a.y + q.b.y) / 2)), "start"],
      [mitte(v(q.a.x - 0.8, (q.a.y + q.b.y) / 2)), "end"],
    ]);
  });
  // die Buchstaben der Augen, nachdem alles andere seinen Platz hat
  s.augen.forEach((e, i) => P(buchstabe(i), augenOrte(e)));
  return { teile, hoch: 13, boden: 1.2 };
}

// ---------------------------------------------------------------------------------------------------------------
// Streuung

function flaeche(p: BoxProps): Zeichnung {
  const s = flaecheSzene(p);
  const teile: Teil[] = [];
  // die Fläche: glatt gerade, rau gezackt
  if (s.rau) {
    const punkte: V[] = [];
    for (let x = 6; x <= 26; x += 0.8) punkte.push(v(x, Math.round(x / 0.8) % 2 === 0 ? 0 : 0.4));
    zug(teile, punkte, "wand");
  } else teile.push(linie(v(6, 0), v(26, 0), "wand"));
  teile.push(text(v(16, -1.7), s.rau ? "raue Fläche" : "glatte Fläche"));
  lampe(teile, s.lampe, true);
  zug(teile, [plus(s.lampe, mal(einheit(minus(s.fleck, s.lampe)), 0.9)), s.fleck], "strahl", true);
  const alle = zeigt(p, "faecher");
  if (s.rau) {
    // der Fächer der zurückgeworfenen Strahlen zeigt schon, wer den Fleck sieht: nur im Einstieg oder nach „Prüfen“
    if (alle)
      for (let w = 15; w <= 165; w += 15) {
        const r = (w * Math.PI) / 180;
        zug(teile, [s.fleck, plus(s.fleck, mal(v(Math.cos(r), Math.sin(r)), 5.5))], "duenn", true);
      }
  } else {
    const d = spiegelRichtung(s);
    // an der glatten Fläche geht ein Strahl in eine Richtung: erst ein Stück, nach „Prüfen“ ganz
    zug(
      teile,
      [s.fleck, plus(s.fleck, mal(d, alle ? 20 : 4.5))].map((q, i) => (i ? clipp(q, s.fleck) : q)),
      "strahl",
      true,
    );
  }
  s.augen.forEach((e) => auge(teile, e));
  const P = (name: string, kand: Kand[]) => setze(teile, 12, 2.4, name, kand);
  P("Lampe", lampenOrte(s.lampe));
  s.augen.forEach((e, i) => P(buchstabe(i), [augenOrte(e)[1] as Kand, augenOrte(e)[2] as Kand, ...augenOrte(e)]));
  return { teile, hoch: 12, boden: 2.4 };
}
/** Der Strahl endet am Rand der Zeichnung (x bis 31, y bis 11). */
function clipp(q: V, von: V): V {
  const d = minus(q, von);
  const tx = d.x > 0 ? (30.5 - von.x) / d.x : 1;
  const ty = d.y > 0 ? (11.8 - von.y) / d.y : 1;
  return plus(von, mal(d, Math.min(1, tx, ty)));
}

function nebel(p: BoxProps): Zeichnung {
  const s = nebelSzene(p);
  const ende = buendelEnde(s);
  const teile: Teil[] = [linie(v(0, 0), v(31, 0), "bank")];
  teile.push(linie(v(s.wandX, 0), v(s.wandX, 12), "wand"));
  if (s.pappeX > 0) teile.push(linie(v(s.pappeX, s.y - 2.6), v(s.pappeX, s.y + 2.6), "wand"));
  lampe(teile, s.lampe, true);
  for (const y of [s.y - BUENDEL, s.y + BUENDEL]) zug(teile, [v(s.lampe.x + 0.9, y), v(ende, y)], "strahl", false);
  s.marken.forEach((m) => teile.push(kreis(m, 0.42, "leer")));
  // die Namen und Buchstaben suchen sich zuerst einen freien Platz, die Tröpfchen weichen ihnen aus
  const P = (name: string, kand: Kand[]) => setze(teile, 12, 0.5, name, kand);
  P("Schirm", [
    [v(s.wandX - 0.6, 11.2), "end"],
    [v(s.wandX - 0.6, 9.9), "end"],
  ]);
  if (s.pappeX > 0)
    P("Pappe", [
      [v(s.pappeX, s.y + 3.8), "middle"],
      [v(s.pappeX, s.y - 4.9), "middle"],
    ]);
  P("Lampe", lampenOrte(s.lampe));
  s.marken.forEach((m, i) =>
    P(buchstabe(i), [
      [v(m.x, m.y + 1.9), "middle"],
      [v(m.x, m.y - 2.7), "middle"],
      [mitte(v(m.x - 1.4, m.y)), "end"],
      [mitte(v(m.x + 1.4, m.y)), "start"],
    ]),
  );
  // Tröpfchen: überall im Nebel; im Einstieg füllt sich, wo Licht hinkommt
  if (s.nebel) {
    const sperren = teile.filter((t): t is Text => t.art === "text").map(textRect);
    const z = zufall(11);
    for (let i = 0; i < 90; i++) {
      const x = 5 + z() * 21;
      const y = 0.8 + z() * 9.6;
      const kasten = { x0: x - 0.3, x1: x + 0.3, y0: y - 0.3, y1: y + 0.3 };
      if (s.marken.some((m) => Math.hypot(m.x - x, m.y - y) < 1.0) || sperren.some((r) => schneidet(r, kasten, 0.2)))
        continue;
      const im = zeigt(p, "tropfen") && Math.abs(y - s.y) < BUENDEL - 0.2 && x < ende - 0.3;
      teile.push(kreis(v(x, y), im ? 0.16 : 0.13, im ? "voll" : "leer"));
    }
  }
  return { teile, hoch: 12, boden: 0.5 };
}

// ---------------------------------------------------------------------------------------------------------------

/** Die Zeichnung zu den Props und dem Fortschritt `t` (0 bis 1) eines Ablaufs. */
export function zeichne(p: BoxProps, t: number): Zeichnung {
  switch (p.art) {
    case "blenden":
      return blenden(p, t);
    case "schatten":
      return schatten(p, t);
    case "sehen":
      return p.bild === "weg" ? sehenWeg(p) : p.bild === "augen" ? sehenAugen(p, t) : sehenEinstieg(p);
    default:
      return p.bild === "nebel" ? nebel(p) : flaeche(p);
  }
}

/** Die Länge des Wegs eines Linienzugs, für Tests. */
export const zugLaenge = (punkte: V[]): number =>
  punkte.slice(1).reduce((s, q, i) => s + laenge(minus(q, punkte[i] as V)), 0);
