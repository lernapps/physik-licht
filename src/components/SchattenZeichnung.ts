// Die Zeichnung der Schattenbox als Liste einfacher Formen in cm-Koordinaten (y nach oben). Schattenbox.vue setzt sie in
// SVG um. Rein: dieselben Props und derselbe Fortschritt `t` ergeben dieselbe Zeichnung.
import { einheit, laenge, minus, mal, plus, v, verfolge, zufall } from "./Licht.ts";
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
  fuellung: "leer" | "voll";
}
export interface Pfad {
  art: "pfad";
  punkte: V[];
  fuellung: "leer" | "voll" | "schraffur";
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
function auge(teile: Teil[], c: V, buch?: string, rechts = false): void {
  teile.push({ art: "ellipse", c, rx: 1.3, ry: 0.85, fuellung: "leer" });
  teile.push(kreis(c, 0.4, "voll"));
  if (buch) teile.push(rechts ? text(mitte(v(c.x + 2.1, c.y)), buch, "start") : text(v(c.x, c.y + 1.9), buch));
}

/** Gitter in cm mit Zahlen an der linken Seite und Skala der Bank. */
function raster(teile: Teil[], hoch: number, breite = 31): void {
  for (let y = 1; y <= hoch; y++) teile.push(linie(v(0, y), v(breite, y), "gitter"));
  for (let y = 2; y <= hoch; y += 2) teile.push(text(mitte(v(-0.6, y)), String(y), "end"));
  teile.push(...bank(breite));
}
function bank(breite = 31): Teil[] {
  const t: Teil[] = [linie(v(0, 0), v(breite, 0), "bank")];
  for (let x = 0; x <= 30; x++) t.push(linie(v(x, 0), v(x, x % 5 === 0 ? -0.7 : -0.35), "duenn"));
  for (let x = 0; x <= 30; x += 5) t.push(text(v(x, -1.75), String(x)));
  t.push(text(v(30.9, -1.75), "cm", "start"));
  return t;
}
/** Marken mit Buchstaben am Schirm: liegen zwei zu dicht, rücken die Buchstaben auseinander und eine dünne Linie führt zur Marke. */
function marken(teile: Teil[], x: number, hoehen: readonly number[], seite: 1 | -1): void {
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
    teile.push(text(mitte(v(x + seite * 2.0, m.y)), buchstabe(m.i), seite > 0 ? "start" : "end"));
  }
}
const zeigt = (p: BoxProps, k: Zeige) => (p.zeigen ?? []).includes(k);

// ---------------------------------------------------------------------------------------------------------------
// Blenden

function blenden(p: BoxProps, t: number): Zeichnung {
  const s = blendenSzene(p);
  const teile: Teil[] = [];
  raster(teile, 12);
  teile.push(linie(v(s.schirmX, 0), v(s.schirmX, HOCH - 0.2), "wand"));
  marken(teile, s.schirmX, p.marken ?? [], 1);
  s.blenden.forEach((b, i) => {
    for (const e of blendenWand(b)) if (e.art === "wand") teile.push(linie(e.a, e.b, "wand"));
    if (zeigt(p, "namen")) teile.push(text(v(b.x, HOCH + 0.15), s.blenden.length > 1 ? `Blende ${i + 1}` : "Blende"));
    else if (s.blenden.length > 1) teile.push(text(v(b.x, HOCH + 0.15), String(i + 1)));
  });
  lampe(teile, s.lampe, true);
  if (zeigt(p, "namen")) teile.push(text(v(s.lampe.x, s.lampe.y + 1.9), "Lampe"));
  const b0 = s.blenden[0] as { x: number; loch: number };
  if (zeigt(p, "strahl")) {
    // ein Lichtfächer: was die Blende trifft, bleibt hängen; nur der Strahl durchs Loch läuft weiter
    for (const y of [1, 3, 5, 7, 9, 11]) {
      if (Math.abs(y - b0.loch) < 1) continue;
      const w = strahlZu(s, v(b0.x, y));
      strahl(teile, w.punkte, t, "duenn");
    }
    const w = lichtweg(s);
    strahl(teile, w.punkte, t, "strahl", true);
    const ende = w.punkte[w.punkte.length - 1] as V;
    if (w.ende === "schirm" && t >= 0.999) {
      teile.push(kreis(ende, 0.5, "voll"));
      if (zeigt(p, "namen")) teile.push(text(mitte(v(s.schirmX + 1, ende.y)), "Fleck", "start"));
    }
  }
  if (zeigt(p, "eigener") && p.tipp !== undefined) {
    // der Weg, den die Lernenden angenommen haben: von der Lampe zum Loch und von dort zur gewählten Marke
    strahl(teile, [s.lampe, v(b0.x, b0.loch), v(s.schirmX, p.tipp)], t, "strich", true);
  }
  return { teile, hoch: HOCH, boden: 3 };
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
    fuellung: "voll",
  });
  s.lampen.forEach((l, i) => {
    lampe(teile, l, true);
    if (zeigt(p, "namen"))
      teile.push(
        s.lampen.length > 1 ? text(v(l.x + 1.1, l.y + 0.9), String(i + 1), "start") : text(v(l.x, l.y + 1.9), "Lampe"),
      );
  });
  if (zeigt(p, "grenzen")) {
    s.lampen.forEach((l, i) => {
      const [lo, hi] = intervall(l, s);
      for (const y of [lo, hi]) teile.push(linie(l, v(s.sx, y), i === 0 ? "strahl" : "strich"));
    });
  }
  if (zeigt(p, "bereiche")) {
    const b = bereiche(s);
    for (const [a, c] of b.halb)
      teile.push({
        art: "pfad",
        punkte: [v(s.sx, a), v(s.sx + 1, a), v(s.sx + 1, c), v(s.sx, c)],
        fuellung: "schraffur",
      });
    if (b.kern)
      teile.push({
        art: "pfad",
        punkte: [v(s.sx, b.kern[0]), v(s.sx + 1, b.kern[0]), v(s.sx + 1, b.kern[1]), v(s.sx, b.kern[1])],
        fuellung: "voll",
      });
  }
  marken(teile, s.sx + 1.1, p.marken ?? [], 1);
  if (zeigt(p, "namen")) teile.push(text(v(s.sx + 1.6, 12.2), "Schirm", "start"));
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
    teile.push(text(v(ball.x + 2.0, 0.4), "Ball", "start"));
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
    teile.push(text(v(d.x + 2.6, 0.4), p.ding ?? "Spiegel", "start"));
  } else {
    teile.push(kreis(d, BALL));
    teile.push(text(v(d.x + 2.0, 0.4), p.ding ?? "Ball", "start"));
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
  return { teile, hoch: 6, boden: 0.5 };
}

function sehenAugen(p: BoxProps, t: number): Zeichnung {
  const s = augenSzene(p);
  const teile: Teil[] = [linie(v(0, 0), v(31, 0), "bank")];
  lampe(teile, s.lampe, true);
  teile.push(text(v(s.lampe.x, s.lampe.y + 1.9), "Lampe"));
  teile.push(kreis(s.ball, BALL));
  teile.push(text(v(s.ball.x, s.ball.y + 2.2), "Ball"));
  s.pappen.forEach((q, i) => {
    teile.push(linie(q.a, q.b, "wand"));
    teile.push(text(v(q.a.x, q.b.y + 0.9), p.pappe2X ? `Pappe ${i + 1}` : "Pappe"));
  });
  s.augen.forEach((e, i) => auge(teile, e, buchstabe(i), true));
  if (zeigt(p, "strahl")) {
    if (ballHell(s)) {
      const r0 = ballRand(s.ball, s.lampe);
      strahl(teile, [plus(s.lampe, mal(einheit(minus(r0, s.lampe)), 0.9)), r0], t, "strahl", true);
      s.augen.forEach((e, i) => {
        if (!siehtBall(s, i)) return;
        const r1 = ballRand(s.ball, e);
        strahl(teile, [r1, minus(e, mal(einheit(minus(e, r1)), 1.5))], t, "strahl", true);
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
        strahl(
          teile,
          [
            plus(s.lampe, mal(einheit(w.punkte[1] ? minus(w.punkte[1], s.lampe) : richtung), 0.9)),
            ...w.punkte.slice(1),
          ],
          t,
          "strahl",
          true,
        );
        break;
      }
    }
  }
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
  teile.push(text(v(28.5, 0.9), s.rau ? "raue Fläche" : "glatte Fläche", "end"));
  lampe(teile, s.lampe, true);
  teile.push(text(v(s.lampe.x, s.lampe.y + 1.9), "Lampe"));
  zug(teile, [plus(s.lampe, mal(einheit(minus(s.fleck, s.lampe)), 0.9)), s.fleck], "strahl", true);
  if (s.rau) {
    for (let w = 15; w <= 165; w += 15) {
      const r = (w * Math.PI) / 180;
      zug(teile, [s.fleck, plus(s.fleck, mal(v(Math.cos(r), Math.sin(r)), 5.5))], "duenn", true);
    }
  } else {
    const d = spiegelRichtung(s);
    zug(
      teile,
      [s.fleck, plus(s.fleck, mal(d, 20))].map((q, i) => (i ? clipp(q, s.fleck) : q)),
      "strahl",
      true,
    );
  }
  s.augen.forEach((e, i) => auge(teile, e, buchstabe(i)));
  return { teile, hoch: 12, boden: 0.5 };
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
  teile.push(text(v(s.wandX - 0.6, 11.2), "Wand", "end"));
  if (s.pappeX > 0) {
    teile.push(linie(v(s.pappeX, s.y - 2.6), v(s.pappeX, s.y + 2.6), "wand"));
    teile.push(text(v(s.pappeX, s.y + 5.0), "Pappe"));
  }
  lampe(teile, s.lampe, true);
  teile.push(text(v(s.lampe.x, s.lampe.y - 2.4), "Lampe"));
  for (const y of [s.y - BUENDEL, s.y + BUENDEL]) zug(teile, [v(s.lampe.x + 0.9, y), v(ende, y)], "strahl", false);
  // Tröpfchen: überall im Nebel, hell gefüllt nur dort, wo Licht hinkommt
  if (s.nebel) {
    const z = zufall(11);
    for (let i = 0; i < 90; i++) {
      const x = 5 + z() * 21;
      const y = 0.8 + z() * 9.6;
      if (s.marken.some((m) => Math.hypot(m.x - x, m.y - y) < 0.9)) continue;
      const im = Math.abs(y - s.y) < BUENDEL - 0.2 && x < ende - 0.3;
      teile.push(kreis(v(x, y), im ? 0.16 : 0.12, im ? "voll" : "leer"));
    }
  }
  s.marken.forEach((m, i) => {
    teile.push(kreis(m, 0.42, "leer"));
    const amEnde = Math.abs(m.x - ende) < 1e-9;
    teile.push(
      amEnde
        ? text(v(m.x - 0.8, m.y + 1.2), buchstabe(i), "end")
        : text(v(m.x, m.y < s.y - 1.5 ? m.y - 1.8 : m.y + 2.6), buchstabe(i)),
    );
  });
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
